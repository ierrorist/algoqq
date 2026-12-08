import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Box,
  CheckCircle2,
  Lightbulb,
  Play,
  RotateCcw,
  RotateCw,
  Sparkles,
  Star,
  Trash2,
  Undo2,
} from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import { soundFx } from '../../services/soundFx';
import { attemptParaboxMove, type ParaboxState } from './Level3LoopFactory';

interface Level7Props {
  incrementAttempt: () => void;
  completeLevel: (params: {
    efficiencyRatio: number;
    perfectBonusEarned: boolean;
    bonusCompleted: boolean;
    solutionProof: Record<string, unknown> & { verified: true };
  }) => Promise<void>;
  resetSignal: number;
}

export const LEVEL7_HINTS = [
  'Act 1 (Compute It): Press Right on dark tiles, Up on Amber, and Down on Violet until you reach the Green tile.',
  'Act 2 (Parabox Core): Push the upper crate right into the Amber Box, step inside and place it on the inner goal, exit, push the lower crate right onto the outer goal, then stand on the circle goal.',
  'Act 3 (Loop Automaton): Set F1 to [FWD, FWD, LIGHT, FWD, FWD, LIGHT, RIGHT] and MAIN to [F1, F1, F1, F1] to ignite all 8 Prism Nodes!',
];

// ACT 1: Compute It Overdrive
type Dir = 'up' | 'down' | 'left' | 'right';
const ACT1_STEPS: Dir[] = ['right', 'up', 'right', 'right', 'down', 'down', 'right'];
const ACT1_TILES: Record<string, 'amber' | 'violet' | 'green'> = {
  '1,2': 'amber',
  '3,1': 'violet',
  '3,2': 'violet',
  '4,3': 'green',
};
const ACT1_DELTA: Record<Dir, { dx: number; dy: number }> = {
  up: { dx: 0, dy: -1 },
  down: { dx: 0, dy: 1 },
  left: { dx: -1, dy: 0 },
  right: { dx: 1, dy: 0 },
};

// ACT 2: Parabox Core Puzzle
function makeWalls(cols: number, rows: number, openings: { x: number; y: number }[] = []): string[] {
  const openSet = new Set(openings.map((o) => `${o.x},${o.y}`));
  const w: string[] = [];
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      if (x === 0 || y === 0 || x === cols - 1 || y === rows - 1) {
        if (!openSet.has(`${x},${y}`)) w.push(`${x},${y}`);
      }
    }
  }
  return w;
}

const ACT2_PUZZLE = {
  id: 99,
  titleEn: 'Parabox Core',
  titleFa: 'هسته پاراباکس',
  briefEn: '',
  briefFa: '',
  mainCols: 6,
  mainRows: 5,
  boxOpen: { left: true, right: false, top: false, bottom: false },
  mainWalls: makeWalls(6, 5),
  boxWalls: makeWalls(5, 5, [{ x: 0, y: 2 }]),
  boxGoals: [
    { room: 'boxB' as const, x: 3, y: 2 },
    { room: 'main' as const, x: 3, y: 3 },
  ],
  playerGoal: { room: 'main' as const, x: 1, y: 1 },
  initial: {
    player: { room: 'main' as const, x: 1, y: 2 },
    boxB: { x: 4, y: 2 },
    crates: [
      { id: 'c1', room: 'main' as const, x: 2, y: 2 },
      { id: 'c2', room: 'main' as const, x: 2, y: 3 },
    ],
  },
  parMoves: 20,
};

// ACT 3: Loop Automaton Prism
type Op = 'FWD' | 'LEFT' | 'RIGHT' | 'LIGHT' | 'F1';
type Heading = 0 | 1 | 2 | 3;
const ACT3_TARGETS = ['2,0', '4,0', '4,2', '4,4', '2,4', '0,4', '0,2', '0,0'];
const DIR_VEC: Record<Heading, { dx: number; dy: number; rot: number }> = {
  0: { dx: 1, dy: 0, rot: 90 },
  1: { dx: 0, dy: 1, rot: 180 },
  2: { dx: -1, dy: 0, rot: 270 },
  3: { dx: 0, dy: -1, rot: 0 },
};

export function Level7FinalBoss({
  incrementAttempt,
  completeLevel,
  resetSignal,
}: Level7Props) {
  const { lang, t } = useLanguage();
  const [act, setAct] = useState<1 | 2 | 3>(1);
  const [mistakes, setMistakes] = useState(0);

  // Act 1 state
  const [a1Pos, setA1Pos] = useState({ x: 0, y: 2 });
  const [a1Step, setA1Step] = useState(0);
  const [a1Flash, setA1Flash] = useState(false);

  // Act 2 state
  const [a2State, setA2State] = useState<ParaboxState>(() => ({
    player: { ...ACT2_PUZZLE.initial.player },
    boxB: { ...ACT2_PUZZLE.initial.boxB },
    crates: ACT2_PUZZLE.initial.crates.map((c) => ({ ...c })),
  }));
  const [a2History, setA2History] = useState<ParaboxState[]>([]);

  // Act 3 state
  const [a3Tray, setA3Tray] = useState<'main' | 'f1'>('f1');
  const [a3Main, setA3Main] = useState<Op[]>([]);
  const [a3F1, setA3F1] = useState<Op[]>([]);
  const [a3Bot, setA3Bot] = useState<{ x: number; y: number; dir: Heading }>({
    x: 0,
    y: 0,
    dir: 0,
  });
  const [a3Lit, setA3Lit] = useState<string[]>([]);
  const [a3Running, setA3Running] = useState(false);
  const [a3Msg, setA3Msg] = useState<string | null>(null);
  const timersRef = useRef<number[]>([]);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  useEffect(() => {
    clearTimers();
    setAct(1);
    setMistakes(0);
    setA1Pos({ x: 0, y: 2 });
    setA1Step(0);
    setA2State({
      player: { ...ACT2_PUZZLE.initial.player },
      boxB: { ...ACT2_PUZZLE.initial.boxB },
      crates: ACT2_PUZZLE.initial.crates.map((c) => ({ ...c })),
    });
    setA2History([]);
    setA3Main([]);
    setA3F1([]);
    setA3Bot({ x: 0, y: 0, dir: 0 });
    setA3Lit([]);
    setA3Running(false);
    setA3Msg(null);
    return clearTimers;
  }, [resetSignal, clearTimers]);

  // Act 1 handler
  const handleAct1Move = useCallback(
    (dir: Dir) => {
      if (act !== 1) return;
      const expected = ACT1_STEPS[a1Step];
      if (!expected) return;
      if (dir === expected) {
        soundFx.step();
        const nextPos = { x: a1Pos.x + ACT1_DELTA[dir].dx, y: a1Pos.y + ACT1_DELTA[dir].dy };
        const nextStep = a1Step + 1;
        setA1Pos(nextPos);
        setA1Step(nextStep);
        if (nextStep >= ACT1_STEPS.length) {
          soundFx.collect();
          window.setTimeout(() => setAct(2), 650);
        }
      } else {
        soundFx.error();
        incrementAttempt();
        setMistakes((m) => m + 1);
        setA1Flash(true);
        window.setTimeout(() => {
          setA1Flash(false);
          setA1Pos({ x: 0, y: 2 });
          setA1Step(0);
        }, 380);
      }
    },
    [act, a1Step, a1Pos, incrementAttempt]
  );

  // Act 2 handler
  const handleAct2Move = useCallback(
    (dx: number, dy: number) => {
      if (act !== 2) return;
      const res = attemptParaboxMove(ACT2_PUZZLE, a2State, dx, dy);
      if (!res) {
        soundFx.error();
        return;
      }
      if (res.enteredOrExited) soundFx.collect();
      else soundFx.step();
      setA2History((h) => [...h, a2State]);
      setA2State(res.nextState);

      const playerOk =
        res.nextState.player.room === 'main' &&
        res.nextState.player.x === 1 &&
        res.nextState.player.y === 1;
      const goalsOk = ACT2_PUZZLE.boxGoals.every((g) =>
        res.nextState.crates.some((c) => c.room === g.room && c.x === g.x && c.y === g.y)
      );
      if (playerOk && goalsOk) {
        soundFx.collect();
        window.setTimeout(() => setAct(3), 750);
      }
    },
    [act, a2State]
  );

  // Keyboard bindings for Act 1 & Act 2
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (act === 1) {
        if (e.key === 'ArrowUp' || e.key === 'w') {
          e.preventDefault();
          handleAct1Move('up');
        } else if (e.key === 'ArrowDown' || e.key === 's') {
          e.preventDefault();
          handleAct1Move('down');
        } else if (e.key === 'ArrowLeft' || e.key === 'a') {
          e.preventDefault();
          handleAct1Move('left');
        } else if (e.key === 'ArrowRight' || e.key === 'd') {
          e.preventDefault();
          handleAct1Move('right');
        }
      } else if (act === 2) {
        if (e.key === 'ArrowUp' || e.key === 'w') {
          e.preventDefault();
          handleAct2Move(0, -1);
        } else if (e.key === 'ArrowDown' || e.key === 's') {
          e.preventDefault();
          handleAct2Move(0, 1);
        } else if (e.key === 'ArrowLeft' || e.key === 'a') {
          e.preventDefault();
          handleAct2Move(-1, 0);
        } else if (e.key === 'ArrowRight' || e.key === 'd') {
          e.preventDefault();
          handleAct2Move(1, 0);
        } else if (e.key === 'z' || e.key === 'Z') {
          e.preventDefault();
          if (a2History.length > 0) {
            soundFx.click();
            setA2State(a2History[a2History.length - 1]);
            setA2History((h) => h.slice(0, -1));
          }
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [act, handleAct1Move, handleAct2Move, a2History]);

  // Act 3 Run
  const runAct3 = () => {
    if (a3Running) return;
    if (a3Main.length === 0) {
      soundFx.error();
      setA3Msg(lang === 'fa' ? 'به MAIN دستور اضافه کن!' : 'Add commands to MAIN first!');
      return;
    }
    clearTimers();
    incrementAttempt();
    setA3Running(true);
    setA3Bot({ x: 0, y: 0, dir: 0 });
    setA3Lit([]);
    setA3Msg(null);

    const expanded: Exclude<Op, 'F1'>[] = [];
    a3Main.forEach((op) => {
      if (op === 'F1') {
        a3F1.forEach((f) => {
          if (f !== 'F1') expanded.push(f);
        });
      } else {
        expanded.push(op);
      }
    });

    let cur: { x: number; y: number; dir: Heading } = { x: 0, y: 0, dir: 0 };
    const litSet = new Set<string>();
    const targetSet = new Set(ACT3_TARGETS);
    const frames: { bot: typeof cur; lit: string[]; crashed?: boolean }[] = [];

    for (const op of expanded) {
      if (op === 'LEFT') {
        cur = { ...cur, dir: ((cur.dir + 3) % 4) as Heading };
        frames.push({ bot: { ...cur }, lit: Array.from(litSet) });
      } else if (op === 'RIGHT') {
        cur = { ...cur, dir: ((cur.dir + 1) % 4) as Heading };
        frames.push({ bot: { ...cur }, lit: Array.from(litSet) });
      } else if (op === 'FWD') {
        const nx = cur.x + DIR_VEC[cur.dir].dx;
        const ny = cur.y + DIR_VEC[cur.dir].dy;
        if (nx < 0 || ny < 0 || nx >= 5 || ny >= 5) {
          frames.push({ bot: { ...cur }, lit: Array.from(litSet), crashed: true });
          break;
        }
        cur = { ...cur, x: nx, y: ny };
        frames.push({ bot: { ...cur }, lit: Array.from(litSet) });
      } else if (op === 'LIGHT') {
        const key = `${cur.x},${cur.y}`;
        if (targetSet.has(key)) litSet.add(key);
        frames.push({ bot: { ...cur }, lit: Array.from(litSet) });
      }
    }

    frames.forEach((f, i) => {
      const id = window.setTimeout(() => {
        setA3Bot(f.bot);
        setA3Lit(f.lit);
        if (f.crashed) soundFx.error();
        else soundFx.step();
      }, (i + 1) * 140);
      timersRef.current.push(id);
    });

    const endId = window.setTimeout(() => {
      setA3Running(false);
      const allLit = ACT3_TARGETS.every((k) => litSet.has(k));
      if (allLit && !frames.some((f) => f.crashed)) {
        const eff = Math.max(0.55, 1 - mistakes * 0.08);
        void completeLevel({
          efficiencyRatio: eff,
          perfectBonusEarned: mistakes <= 1,
          bonusCompleted: true,
          solutionProof: {
            verified: true,
            actsCleared: 3,
            mistakes,
          },
        });
      } else {
        soundFx.error();
        setMistakes((m) => m + 1);
        setA3Msg(
          lang === 'fa'
            ? `${litSet.size} از ۸ گره منشور روشن شد. هر ۸ گره را روشن کن!`
            : `Lit ${litSet.size}/8 Prism Nodes. Light all 8 nodes to complete the course!`
        );
      }
    }, (frames.length + 1) * 140 + 100);
    timersRef.current.push(endId);
  };

  return (
    <div className="space-y-5">
      {/* 3-Act Boss Progress Strip */}
      <div className="flex flex-wrap items-center gap-2">
        {[
          { num: 1, en: 'Act 1 · Compute It Overdrive', fa: 'پرده ۱ · اجرای زنده کد' },
          { num: 2, en: 'Act 2 · Recursive Parabox Core', fa: 'پرده ۲ · هسته پاراباکس' },
          { num: 3, en: 'Act 3 · Prism Loop Automaton', fa: 'پرده ۳ · خودکارساز منشور' },
        ].map((item) => {
          const done = act > item.num;
          const active = act === item.num;
          return (
            <div
              key={item.num}
              className={`px-3.5 py-2 rounded-xl border text-xs font-semibold flex items-center gap-2 ${
                done
                  ? 'bg-emerald-950/35 border-emerald-500/45 text-emerald-200'
                  : active
                    ? 'bg-violet-500/20 border-violet-400 text-violet-100'
                    : 'bg-[#0d1426] border-slate-800 text-slate-500'
              }`}
            >
              {done && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />}
              <span>{lang === 'fa' ? item.fa : item.en}</span>
            </div>
          );
        })}
      </div>

      {/* ACT 1: COMPUTE IT OVERDRIVE */}
      {act === 1 && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div
            className={`lg:col-span-7 bg-[#0d1426] border rounded-2xl p-6 flex flex-col items-center gap-5 ${
              a1Flash ? 'border-rose-500 animate-lock-shake' : 'border-slate-800'
            }`}
          >
            <div className="grid grid-cols-5 gap-2.5 p-4 rounded-2xl bg-[#070b15] border border-slate-800">
              {Array.from({ length: 4 }).map((_, y) =>
                Array.from({ length: 5 }).map((__, x) => {
                  const color = ACT1_TILES[`${x},${y}`];
                  const isBot = a1Pos.x === x && a1Pos.y === y;
                  return (
                    <div
                      key={`${x},${y}`}
                      className={`w-13 h-13 sm:w-16 sm:h-16 rounded-xl border-2 flex items-center justify-center ${
                        color === 'amber'
                          ? 'bg-amber-500/25 border-amber-400'
                          : color === 'violet'
                            ? 'bg-violet-500/25 border-violet-400'
                            : color === 'green'
                              ? 'bg-emerald-500/25 border-emerald-400'
                              : 'bg-slate-900 border-slate-800'
                      }`}
                    >
                      {color === 'green' && !isBot && (
                        <Star className="w-5 h-5 text-emerald-300 fill-emerald-300/30" />
                      )}
                      {isBot && (
                        <div className="w-8 h-8 rounded-full bg-cyan-400 shadow-[0_0_20px_rgba(34,211,238,0.85)]" />
                      )}
                    </div>
                  );
                })
              )}
            </div>

            <div className="flex items-center gap-2">
              {(['left', 'up', 'down', 'right'] as Dir[]).map((d) => {
                const Icon =
                  d === 'left'
                    ? ArrowLeft
                    : d === 'up'
                      ? ArrowUp
                      : d === 'down'
                        ? ArrowDown
                        : ArrowRight;
                return (
                  <button
                    key={d}
                    onClick={() => handleAct1Move(d)}
                    className="w-11 h-11 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-white flex items-center justify-center"
                  >
                    <Icon className="w-5 h-5" />
                  </button>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-5 bg-[#0d1426] border border-slate-800 rounded-2xl p-6 space-y-4">
            <h2 className="text-base font-bold font-display text-white">
              {lang === 'fa' ? 'اجرای زنده کد نکسوس' : 'Execute Nexus Shield Protocol'}
            </h2>
            <pre className="p-4 rounded-xl bg-[#070b15] border border-slate-800 font-mono text-sm text-cyan-200 leading-relaxed">
{`while (tile != green) {
  if (tile == amber) {
    up()
  } else if (tile == violet) {
    down()
  } else {
    right()
  }
}`}
            </pre>
            <p className="text-xs text-slate-400">{t.controlsHint}</p>
          </div>
        </div>
      )}

      {/* ACT 2: RECURSIVE PARABOX CORE */}
      {act === 2 && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div
            className={`lg:col-span-8 rounded-2xl border p-6 flex flex-col items-center gap-5 ${
              a2State.player.room === 'boxB'
                ? 'bg-[#1a1408] border-amber-400/70'
                : 'bg-[#0d1426] border-slate-800'
            }`}
          >
            <div className="w-full flex items-center justify-between text-xs font-mono">
              <span className="text-amber-300">
                {a2State.player.room === 'main' ? 'World: Main Core' : 'World: Inside Amber Box'}
              </span>
              <span className="text-emerald-300">
                Goals:{' '}
                {
                  ACT2_PUZZLE.boxGoals.filter((g) =>
                    a2State.crates.some((c) => c.room === g.room && c.x === g.x && c.y === g.y)
                  ).length
                }{' '}
                / 2
              </span>
            </div>

            <div
              className="grid gap-2 p-4 rounded-2xl bg-[#070b15] border border-slate-800"
              style={{
                gridTemplateColumns: `repeat(${a2State.player.room === 'main' ? 6 : 5}, minmax(0, 1fr))`,
              }}
            >
              {Array.from({ length: 5 }).map((_, y) =>
                Array.from({ length: a2State.player.room === 'main' ? 6 : 5 }).map((__, x) => {
                  const room = a2State.player.room;
                  const wallList = room === 'main' ? ACT2_PUZZLE.mainWalls : ACT2_PUZZLE.boxWalls;
                  const isW = wallList.includes(`${x},${y}`);
                  const isP = a2State.player.x === x && a2State.player.y === y;
                  const isBoxB = room === 'main' && a2State.boxB.x === x && a2State.boxB.y === y;
                  const crate = a2State.crates.find(
                    (c) => c.room === room && c.x === x && c.y === y
                  );
                  const isBG = ACT2_PUZZLE.boxGoals.some(
                    (g) => g.room === room && g.x === x && g.y === y
                  );
                  const isPG = room === 'main' && x === 1 && y === 1;

                  return (
                    <div
                      key={`${x},${y}`}
                      className={`w-12 h-12 sm:w-15 sm:h-15 rounded-xl flex items-center justify-center relative ${
                        isW
                          ? 'bg-slate-800 border border-slate-700'
                          : 'bg-slate-950 border border-slate-800'
                      }`}
                    >
                      {isBG && (
                        <div className="absolute inset-2 rounded-lg border-2 border-dashed border-emerald-400/80" />
                      )}
                      {isPG && (
                        <div className="absolute w-7 h-7 rounded-full border-2 border-dashed border-rose-400" />
                      )}
                      {isBoxB && (
                        <div className="w-full h-full rounded-xl border-2 border-amber-400 bg-amber-950/70 flex items-center justify-center relative">
                          <div className="absolute -left-1 top-1/2 -translate-y-1/2 w-1.5 h-4 bg-cyan-300 rounded-full" />
                          <span className="text-[10px] font-mono font-bold text-amber-200">BOX</span>
                        </div>
                      )}
                      {crate && (
                        <div className="w-10 h-10 rounded-xl bg-cyan-500/25 border-2 border-cyan-400 flex items-center justify-center text-cyan-200">
                          <Box className="w-5 h-5" />
                        </div>
                      )}
                      {isP && (
                        <div className="w-9 h-9 rounded-xl bg-rose-400 border-2 border-white shadow-[0_0_18px_rgba(251,113,133,0.85)]" />
                      )}
                    </div>
                  );
                })
              )}
            </div>

            <div className="w-full flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800">
              <div className="flex items-center gap-2">
                {(
                  [
                    [-1, 0, ArrowLeft],
                    [0, -1, ArrowUp],
                    [0, 1, ArrowDown],
                    [1, 0, ArrowRight],
                  ] as const
                ).map(([dx, dy, Icon], i) => (
                  <button
                    key={i}
                    onClick={() => handleAct2Move(dx, dy)}
                    className="w-11 h-11 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-white flex items-center justify-center"
                  >
                    <Icon className="w-5 h-5" />
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    if (a2History.length > 0) {
                      soundFx.click();
                      setA2State(a2History[a2History.length - 1]);
                      setA2History((h) => h.slice(0, -1));
                    }
                  }}
                  disabled={a2History.length === 0}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-slate-200 text-xs font-semibold disabled:opacity-40"
                >
                  <Undo2 className="w-3.5 h-3.5" /> {t.undoBtn}
                </button>
                <button
                  onClick={() => {
                    soundFx.click();
                    setA2State({
                      player: { ...ACT2_PUZZLE.initial.player },
                      boxB: { ...ACT2_PUZZLE.initial.boxB },
                      crates: ACT2_PUZZLE.initial.crates.map((c) => ({ ...c })),
                    });
                    setA2History([]);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-slate-200 text-xs font-semibold"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> {t.resetBtn}
                </button>
              </div>
            </div>
          </div>

          <div className="lg:col-span-4 bg-[#0d1426] border border-slate-800 rounded-2xl p-6 space-y-3 text-sm text-slate-300">
            <h2 className="text-base font-bold font-display text-white">
              {lang === 'fa' ? 'مأموریت هسته پاراباکس' : 'Parabox Core Objective'}
            </h2>
            <p className="text-xs leading-relaxed">
              {lang === 'fa'
                ? 'مکعب بالایی را وارد جعبه کهربایی کن و روی هدف داخل جعبه بگذار، مکعب پایینی را روی هدف بیرونی بگذار و در پایان روی دایره قرمز بایست!'
                : 'Push the upper crate into the Amber Box onto the inner square goal, push the lower crate onto the outer square goal, then stand on the circle goal!'}
            </p>
          </div>
        </div>
      )}

      {/* ACT 3: PRISM LOOP AUTOMATON */}
      {act === 3 && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 bg-[#0d1426] border border-slate-800 rounded-2xl p-6 flex flex-col items-center gap-5">
            <p className="w-full text-xs text-slate-300">
              {lang === 'fa'
                ? 'هر ۸ گره منشور محیط را با تابع F1 و برنامه MAIN روشن کن تا گواهی‌نامه پایان دوره باز شود!'
                : 'Illuminate all 8 perimeter Prism Nodes using F1 + MAIN to complete the course and unlock your Certificate!'}
            </p>

            <div className="grid grid-cols-5 gap-2 p-4 rounded-2xl bg-[#070b15] border border-slate-800">
              {Array.from({ length: 5 }).map((_, y) =>
                Array.from({ length: 5 }).map((__, x) => {
                  const key = `${x},${y}`;
                  const isTarget = ACT3_TARGETS.includes(key);
                  const isLit = a3Lit.includes(key);
                  const isBot = a3Bot.x === x && a3Bot.y === y;
                  return (
                    <div
                      key={key}
                      className={`w-12 h-12 sm:w-14 sm:h-14 rounded-xl border-2 flex items-center justify-center ${
                        isLit
                          ? 'bg-amber-400/25 border-amber-300 shadow-[0_0_16px_rgba(251,191,36,0.5)]'
                          : isTarget
                            ? 'bg-violet-500/25 border-violet-400'
                            : 'bg-slate-900 border-slate-800'
                      }`}
                    >
                      {isTarget && !isBot && (
                        <Lightbulb
                          className={`w-5 h-5 ${
                            isLit ? 'text-amber-300 fill-amber-300' : 'text-violet-300'
                          }`}
                        />
                      )}
                      {isBot && (
                        <div
                          className="w-9 h-9 rounded-full bg-cyan-400 border-2 border-white flex items-center justify-center"
                          style={{ transform: `rotate(${DIR_VEC[a3Bot.dir].rot}deg)` }}
                        >
                          <ArrowUp className="w-5 h-5 text-slate-950 stroke-[3]" />
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>

            {a3Msg && (
              <div className="w-full p-3 rounded-xl bg-amber-950/35 border border-amber-500/40 text-amber-200 text-xs text-center">
                {a3Msg}
              </div>
            )}

            <button
              onClick={runAct3}
              disabled={a3Running}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-amber-400 to-cyan-400 text-slate-950 font-bold text-sm"
            >
              <Play className="w-4 h-4 fill-current" />
              {a3Running ? t.runningBtn : t.runBtn}
            </button>
          </div>

          <div className="lg:col-span-6 bg-[#0d1426] border border-slate-800 rounded-2xl p-6 space-y-5">
            <div className="flex flex-wrap gap-2">
              {(['FWD', 'LEFT', 'RIGHT', 'LIGHT', 'F1'] as Op[]).map((op) => (
                <button
                  key={op}
                  disabled={a3Running || (op === 'F1' && a3Tray === 'f1')}
                  onClick={() => {
                    soundFx.click();
                    if (a3Tray === 'f1' && a3F1.length < 7 && op !== 'F1') {
                      setA3F1((p) => [...p, op]);
                    } else if (a3Tray === 'main' && a3Main.length < 5) {
                      setA3Main((p) => [...p, op]);
                    }
                  }}
                  className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-cyan-200 text-xs font-mono font-bold disabled:opacity-35 inline-flex items-center gap-1"
                >
                  {op === 'FWD' && <ArrowUp className="w-3.5 h-3.5" />}
                  {op === 'LEFT' && <RotateCcw className="w-3.5 h-3.5" />}
                  {op === 'RIGHT' && <RotateCw className="w-3.5 h-3.5" />}
                  {op === 'LIGHT' && <Sparkles className="w-3.5 h-3.5" />}
                  {op}
                </button>
              ))}
            </div>

            <div
              onClick={() => setA3Tray('f1')}
              className={`p-4 rounded-xl border cursor-pointer space-y-2.5 ${
                a3Tray === 'f1' ? 'border-emerald-400 bg-[#080f1f]' : 'border-slate-800 bg-[#080d1a]'
              }`}
            >
              <div className="flex justify-between text-xs font-mono text-emerald-300">
                <span>F1 ({a3F1.length}/7)</span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setA3F1([]);
                  }}
                  className="text-slate-500 hover:text-rose-300 inline-flex items-center gap-1"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Clear
                </button>
              </div>
              <div className="grid grid-cols-7 gap-1.5">
                {Array.from({ length: 7 }).map((_, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (a3F1[i]) setA3F1((p) => p.filter((_, idx) => idx !== i));
                      else setA3Tray('f1');
                    }}
                    className={`h-10 rounded-lg border font-mono text-[10px] font-bold ${
                      a3F1[i]
                        ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200'
                        : 'bg-slate-900 border-slate-800 border-dashed text-slate-600'
                    }`}
                  >
                    {a3F1[i] ?? i + 1}
                  </button>
                ))}
              </div>
            </div>

            <div
              onClick={() => setA3Tray('main')}
              className={`p-4 rounded-xl border cursor-pointer space-y-2.5 ${
                a3Tray === 'main' ? 'border-cyan-400 bg-[#080f1f]' : 'border-slate-800 bg-[#080d1a]'
              }`}
            >
              <div className="flex justify-between text-xs font-mono text-cyan-300">
                <span>MAIN ({a3Main.length}/5)</span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setA3Main([]);
                  }}
                  className="text-slate-500 hover:text-rose-300 inline-flex items-center gap-1"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Clear
                </button>
              </div>
              <div className="grid grid-cols-5 gap-2">
                {Array.from({ length: 5 }).map((_, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (a3Main[i]) setA3Main((p) => p.filter((_, idx) => idx !== i));
                      else setA3Tray('main');
                    }}
                    className={`h-10 rounded-lg border font-mono text-[11px] font-bold ${
                      a3Main[i]
                        ? 'bg-cyan-500/20 border-cyan-400/60 text-cyan-200'
                        : 'bg-slate-900 border-slate-800 border-dashed text-slate-600'
                    }`}
                  >
                    {a3Main[i] ?? i + 1}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
