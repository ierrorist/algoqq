import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowUp,
  CheckCircle2,
  Lightbulb,
  Play,
  RotateCcw,
  RotateCw,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import { soundFx } from '../../services/soundFx';

interface Level4Props {
  incrementAttempt: () => void;
  completeLevel: (params: {
    efficiencyRatio: number;
    perfectBonusEarned: boolean;
    bonusCompleted: boolean;
    solutionProof: Record<string, unknown> & { verified: true };
  }) => Promise<void>;
  resetSignal: number;
}

type Op = 'FWD' | 'LEFT' | 'RIGHT' | 'LIGHT' | 'F1';
// 0=East, 1=South, 2=West, 3=North
type Heading = 0 | 1 | 2 | 3;

interface LoopPuzzle {
  id: number;
  titleEn: string;
  titleFa: string;
  briefEn: string;
  briefFa: string;
  cols: number;
  rows: number;
  start: { x: number; y: number; dir: Heading };
  walls: string[];
  targets: string[];
  maxMain: number;
  maxF1: number;
  parSlots: number;
}

const LOOP_PUZZLES: LoopPuzzle[] = [
  {
    id: 1,
    titleEn: '1. Four Corners',
    titleFa: '۱. چهار گوشه مربع',
    briefEn:
      'Put one side pattern in F1 (move twice, light, turn right), then call F1 four times in MAIN!',
    briefFa:
      'الگوی یک ضلع (دو حرکت، روشن‌کردن، چرخش به راست) را در F1 بگذار و در MAIN چهار بار F1 را صدا بزن!',
    cols: 5,
    rows: 5,
    start: { x: 1, y: 1, dir: 0 },
    walls: ['2,2'],
    targets: ['3,1', '3,3', '1,3', '1,1'],
    maxMain: 5,
    maxF1: 5,
    parSlots: 8,
  },
  {
    id: 2,
    titleEn: '2. Glowing Staircase',
    titleFa: '۲. پلکان نورانی',
    briefEn:
      'Spot the repeating 5-step stair pattern in F1, then repeat F1 in MAIN to light all four steps.',
    briefFa:
      'الگوی ۵مرحله‌ای یک پله را در F1 بساز و در MAIN چهار بار F1 را اجرا کن تا همه پله‌ها روشن شوند.',
    cols: 5,
    rows: 5,
    start: { x: 0, y: 4, dir: 0 },
    walls: ['0,0', '0,1', '4,4', '4,3'],
    targets: ['1,4', '2,3', '3,2', '4,1'],
    maxMain: 5,
    maxF1: 6,
    parSlots: 9,
  },
  {
    id: 3,
    titleEn: '3. Twin Corridors',
    titleFa: '۳. دو راهرو موازی',
    briefEn:
      'Build a 3-light corridor sweep inside F1, then in MAIN call F1, turn around into the lower corridor, and call F1 again!',
    briefFa:
      'حرکت و روشن‌کردن ۳ کاشی را در F1 بگذار؛ سپس در MAIN یک‌بار F1 بزن، به راهروی پایین دور بزن و دوباره F1 را صدا بزن!',
    cols: 5,
    rows: 5,
    start: { x: 0, y: 1, dir: 0 },
    walls: ['0,2', '1,2', '2,2'],
    targets: ['1,1', '2,1', '3,1', '2,3', '1,3', '0,3'],
    maxMain: 6,
    maxF1: 6,
    parSlots: 12,
  },
];

export const LEVEL4_HINTS = [
  'Puzzle 1: Set F1 to [FWD, FWD, LIGHT, RIGHT] and MAIN to [F1, F1, F1, F1].',
  'Puzzle 2: One staircase step is [FWD, LIGHT, LEFT, FWD, RIGHT] inside F1, then call F1 four times in MAIN.',
  'Puzzle 3: Set F1 to [FWD, LIGHT, FWD, LIGHT, FWD, LIGHT] and MAIN to [F1, RIGHT, FWD, FWD, RIGHT, F1].',
];

const DIR_VEC: Record<Heading, { dx: number; dy: number; rot: number }> = {
  0: { dx: 1, dy: 0, rot: 90 },
  1: { dx: 0, dy: 1, rot: 180 },
  2: { dx: -1, dy: 0, rot: 270 },
  3: { dx: 0, dy: -1, rot: 0 },
};

const OP_META: Record<Op, { label: string; color: string }> = {
  FWD: { label: 'FWD', color: 'bg-cyan-500/20 border-cyan-400/60 text-cyan-200' },
  LEFT: { label: 'LEFT', color: 'bg-violet-500/20 border-violet-400/60 text-violet-200' },
  RIGHT: { label: 'RIGHT', color: 'bg-violet-500/20 border-violet-400/60 text-violet-200' },
  LIGHT: { label: 'LIGHT', color: 'bg-amber-500/20 border-amber-400/60 text-amber-200' },
  F1: { label: 'F1', color: 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200' },
};

export function Level4TreasureHunter({
  incrementAttempt,
  completeLevel,
  resetSignal,
}: Level4Props) {
  const { lang, t } = useLanguage();
  const [puzzleIdx, setPuzzleIdx] = useState(0);
  const puzzle = LOOP_PUZZLES[puzzleIdx];

  const [activeTray, setActiveTray] = useState<'main' | 'f1'>('f1');
  const [mainOps, setMainOps] = useState<Op[]>([]);
  const [f1Ops, setF1Ops] = useState<Op[]>([]);
  const [running, setRunning] = useState(false);

  const [bot, setBot] = useState(puzzle.start);
  const [lit, setLit] = useState<string[]>([]);
  const [activeSlot, setActiveSlot] = useState<{ tray: 'main' | 'f1'; index: number } | null>(
    null
  );
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [slotsUsedSum, setSlotsUsedSum] = useState(0);
  const [clearedBanner, setClearedBanner] = useState(false);

  const timersRef = useRef<number[]>([]);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  const resetVisuals = useCallback(
    (idx: number) => {
      clearTimers();
      setRunning(false);
      setBot(LOOP_PUZZLES[idx].start);
      setLit([]);
      setActiveSlot(null);
      setStatusMsg(null);
    },
    [clearTimers]
  );

  const loadPuzzle = useCallback(
    (idx: number) => {
      resetVisuals(idx);
      setMainOps([]);
      setF1Ops([]);
      setActiveTray('f1');
      setClearedBanner(false);
    },
    [resetVisuals]
  );

  useEffect(() => {
    setPuzzleIdx(0);
    setSlotsUsedSum(0);
    loadPuzzle(0);
    return clearTimers;
  }, [resetSignal, loadPuzzle, clearTimers]);

  const addOp = (op: Op) => {
    if (running || clearedBanner) return;
    soundFx.click();
    if (activeTray === 'main') {
      if (mainOps.length < puzzle.maxMain) {
        setMainOps((prev) => [...prev, op]);
      }
    } else {
      if (op === 'F1') return;
      if (f1Ops.length < puzzle.maxF1) {
        setF1Ops((prev) => [...prev, op]);
      }
    }
  };

  const removeOp = (tray: 'main' | 'f1', index: number) => {
    if (running || clearedBanner) return;
    soundFx.click();
    if (tray === 'main') {
      setMainOps((prev) => prev.filter((_, i) => i !== index));
    } else {
      setF1Ops((prev) => prev.filter((_, i) => i !== index));
    }
  };

  const handleRun = () => {
    if (running || clearedBanner) return;
    if (mainOps.length === 0) {
      soundFx.error();
      setStatusMsg(lang === 'fa' ? 'ابتدا دستورهایی به MAIN اضافه کن!' : 'Add instructions to MAIN first!');
      return;
    }

    incrementAttempt();
    resetVisuals(puzzleIdx);
    setRunning(true);

    // Expand Main + F1 into flat trace with source tray/index
    const trace: { op: Exclude<Op, 'F1'>; tray: 'main' | 'f1'; index: number }[] = [];
    mainOps.forEach((op, mIdx) => {
      if (op === 'F1') {
        f1Ops.forEach((fOp, fIdx) => {
          if (fOp !== 'F1') {
            trace.push({ op: fOp, tray: 'f1', index: fIdx });
          }
        });
      } else {
        trace.push({ op, tray: 'main', index: mIdx });
      }
    });

    if (trace.length === 0) {
      soundFx.error();
      setRunning(false);
      setStatusMsg(lang === 'fa' ? 'تابع F1 خالی است!' : 'F1 is empty—add commands inside F1!');
      return;
    }

    let cur = { ...puzzle.start };
    const litSet = new Set<string>();
    const wallSet = new Set(puzzle.walls);
    const targetSet = new Set(puzzle.targets);

    const frames: {
      bot: { x: number; y: number; dir: Heading };
      lit: string[];
      slot: { tray: 'main' | 'f1'; index: number };
      crashed?: boolean;
      sound: 'step' | 'collect' | 'error';
    }[] = [];

    for (const step of trace) {
      if (step.op === 'LEFT') {
        cur = { ...cur, dir: ((cur.dir + 3) % 4) as Heading };
        frames.push({ bot: { ...cur }, lit: Array.from(litSet), slot: { tray: step.tray, index: step.index }, sound: 'step' });
      } else if (step.op === 'RIGHT') {
        cur = { ...cur, dir: ((cur.dir + 1) % 4) as Heading };
        frames.push({ bot: { ...cur }, lit: Array.from(litSet), slot: { tray: step.tray, index: step.index }, sound: 'step' });
      } else if (step.op === 'FWD') {
        const nx = cur.x + DIR_VEC[cur.dir].dx;
        const ny = cur.y + DIR_VEC[cur.dir].dy;
        if (nx < 0 || ny < 0 || nx >= puzzle.cols || ny >= puzzle.rows || wallSet.has(`${nx},${ny}`)) {
          frames.push({
            bot: { ...cur },
            lit: Array.from(litSet),
            slot: { tray: step.tray, index: step.index },
            crashed: true,
            sound: 'error',
          });
          break;
        }
        cur = { ...cur, x: nx, y: ny };
        frames.push({ bot: { ...cur }, lit: Array.from(litSet), slot: { tray: step.tray, index: step.index }, sound: 'step' });
      } else if (step.op === 'LIGHT') {
        const key = `${cur.x},${cur.y}`;
        if (targetSet.has(key)) {
          litSet.add(key);
          frames.push({ bot: { ...cur }, lit: Array.from(litSet), slot: { tray: step.tray, index: step.index }, sound: 'collect' });
        } else {
          frames.push({ bot: { ...cur }, lit: Array.from(litSet), slot: { tray: step.tray, index: step.index }, sound: 'step' });
        }
      }
    }

    const allLit = puzzle.targets.every((k) => litSet.has(k));
    const crashed = frames.some((f) => f.crashed);

    frames.forEach((frame, i) => {
      const id = window.setTimeout(() => {
        setBot(frame.bot);
        setLit(frame.lit);
        setActiveSlot(frame.slot);
        if (frame.sound === 'collect') soundFx.collect();
        else if (frame.sound === 'error') soundFx.error();
        else soundFx.step();
      }, (i + 1) * 190);
      timersRef.current.push(id);
    });

    const endId = window.setTimeout(() => {
      setRunning(false);
      setActiveSlot(null);
      if (allLit && !crashed) {
        soundFx.collect();
        setClearedBanner(true);
        const totalSlotsNow = slotsUsedSum + mainOps.length + f1Ops.length;
        setSlotsUsedSum(totalSlotsNow);

        if (puzzleIdx < LOOP_PUZZLES.length - 1) {
          const nextId = window.setTimeout(() => {
            const nextIdx = puzzleIdx + 1;
            setPuzzleIdx(nextIdx);
            loadPuzzle(nextIdx);
          }, 850);
          timersRef.current.push(nextId);
        } else {
          const totalPar = LOOP_PUZZLES.reduce((s, p) => s + p.parSlots, 0);
          const eff = Math.min(1, Math.max(0.5, totalPar / Math.max(totalPar, totalSlotsNow)));
          void completeLevel({
            efficiencyRatio: eff,
            perfectBonusEarned: totalSlotsNow <= totalPar,
            bonusCompleted: true,
            solutionProof: {
              verified: true,
              puzzlesCleared: 3,
              totalSlotsUsed: totalSlotsNow,
            },
          });
        }
      } else if (crashed) {
        setStatusMsg(
          lang === 'fa'
            ? 'ربات به دیوار یا لبه برخورد کرد! دستورها را اصلاح و دوباره اجرا کن.'
            : 'Dot Bot bumped into a wall! Adjust your instructions and run again.'
        );
      } else {
        soundFx.error();
        setStatusMsg(
          lang === 'fa'
            ? `${litSet.size} از ${puzzle.targets.length} کاشی آبی روشن شد. همه کاشی‌های آبی را روشن کن!`
            : `Lit ${litSet.size}/${puzzle.targets.length} blue tiles. Illuminate every blue tile to clear!`
        );
      }
    }, (frames.length + 1) * 190 + 120);
    timersRef.current.push(endId);
  };

  return (
    <div className="space-y-5">
      {/* Puzzle Progress Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {LOOP_PUZZLES.map((p, idx) => {
            const done = idx < puzzleIdx || (idx === puzzleIdx && clearedBanner);
            const active = idx === puzzleIdx;
            return (
              <div
                key={p.id}
                className={`px-3.5 py-2 rounded-xl border text-xs font-semibold flex items-center gap-2 ${
                  done
                    ? 'bg-emerald-950/35 border-emerald-500/45 text-emerald-200'
                    : active
                      ? 'bg-cyan-500/15 border-cyan-400 text-cyan-200'
                      : 'bg-[#0d1426] border-slate-800 text-slate-500'
                }`}
              >
                {done && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />}
                <span>{lang === 'fa' ? p.titleFa : p.titleEn}</span>
              </div>
            );
          })}
        </div>

        <span className="text-xs font-mono text-cyan-300">
          Lit: {lit.length} / {puzzle.targets.length}
        </span>
      </div>

      {/* Main Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left: Grid */}
        <div className="lg:col-span-6 bg-[#0d1426] border border-slate-800 rounded-2xl p-6 flex flex-col items-center justify-between gap-5">
          <p className="w-full text-xs sm:text-sm text-slate-300 leading-relaxed">
            {lang === 'fa' ? puzzle.briefFa : puzzle.briefEn}
          </p>

          <div
            className="grid gap-2 p-4 rounded-2xl bg-[#070b15] border border-slate-800"
            style={{ gridTemplateColumns: `repeat(${puzzle.cols}, minmax(0, 1fr))` }}
          >
            {Array.from({ length: puzzle.rows }).map((_, y) =>
              Array.from({ length: puzzle.cols }).map((__, x) => {
                const key = `${x},${y}`;
                const isWall = puzzle.walls.includes(key);
                const isTarget = puzzle.targets.includes(key);
                const isLit = lit.includes(key);
                const isBot = bot.x === x && bot.y === y;

                return (
                  <div
                    key={key}
                    className={`w-12 h-12 sm:w-14 sm:h-14 rounded-xl border-2 flex items-center justify-center relative transition-all ${
                      isWall
                        ? 'bg-slate-800/80 border-slate-700'
                        : isLit
                          ? 'bg-amber-400/25 border-amber-300 shadow-[0_0_16px_rgba(251,191,36,0.5)]'
                          : isTarget
                            ? 'bg-cyan-500/20 border-cyan-400/80'
                            : 'bg-slate-900/90 border-slate-800'
                    }`}
                  >
                    {isTarget && !isBot && (
                      <Lightbulb
                        className={`w-5 h-5 ${
                          isLit ? 'text-amber-300 fill-amber-300' : 'text-cyan-300/70'
                        }`}
                      />
                    )}
                    {isBot && (
                      <div
                        className="w-9 h-9 rounded-full bg-cyan-400 border-2 border-white shadow-[0_0_18px_rgba(34,211,238,0.85)] flex items-center justify-center transition-transform duration-150"
                        style={{ transform: `rotate(${DIR_VEC[bot.dir].rot}deg)` }}
                      >
                        <ArrowUp className="w-5 h-5 text-slate-950 stroke-[3]" />
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>

          {statusMsg && (
            <div className="w-full p-3 rounded-xl bg-amber-950/35 border border-amber-500/40 text-amber-200 text-xs text-center">
              {statusMsg}
            </div>
          )}

          <div className="w-full flex items-center justify-between gap-2 pt-2 border-t border-slate-800">
            <button
              onClick={handleRun}
              disabled={running}
              className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-bold text-sm transition-colors disabled:opacity-50"
            >
              <Play className="w-4 h-4 fill-current" />
              {running ? t.runningBtn : t.runBtn}
            </button>
            <button
              onClick={() => {
                soundFx.click();
                resetVisuals(puzzleIdx);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-semibold"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              {t.resetBtn}
            </button>
          </div>
        </div>

        {/* Right: Lightbot-Style Main + F1 Program Trays */}
        <div className="lg:col-span-6 bg-[#0d1426] border border-slate-800 rounded-2xl p-6 flex flex-col justify-between gap-5">
          {/* Command Palette */}
          <div className="space-y-2.5">
            <p className="text-xs font-semibold text-slate-400">
              {lang === 'fa'
                ? `افزودن دستور به ${activeTray === 'main' ? 'MAIN' : 'F1'}:`
                : `Click to add command to ${activeTray.toUpperCase()}:`}
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => addOp('FWD')}
                disabled={running}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/50 text-cyan-200 text-xs font-bold"
              >
                <ArrowUp className="w-4 h-4" /> FWD
              </button>
              <button
                onClick={() => addOp('LEFT')}
                disabled={running}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-violet-500/15 hover:bg-violet-500/25 border border-violet-400/50 text-violet-200 text-xs font-bold"
              >
                <RotateCcw className="w-4 h-4" /> LEFT
              </button>
              <button
                onClick={() => addOp('RIGHT')}
                disabled={running}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-violet-500/15 hover:bg-violet-500/25 border border-violet-400/50 text-violet-200 text-xs font-bold"
              >
                <RotateCw className="w-4 h-4" /> RIGHT
              </button>
              <button
                onClick={() => addOp('LIGHT')}
                disabled={running}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/50 text-amber-200 text-xs font-bold"
              >
                <Sparkles className="w-4 h-4" /> LIGHT
              </button>
              <button
                onClick={() => addOp('F1')}
                disabled={running || activeTray === 'f1'}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/50 text-emerald-200 text-xs font-bold disabled:opacity-35"
              >
                ƒ1 CALL F1
              </button>
            </div>
          </div>

          {/* F1 Subroutine Tray */}
          <div
            onClick={() => setActiveTray('f1')}
            className={`p-4 rounded-xl border cursor-pointer transition-colors space-y-3 ${
              activeTray === 'f1'
                ? 'bg-[#080f1f] border-emerald-400/70'
                : 'bg-[#080d1a] border-slate-800 hover:border-slate-700'
            }`}
          >
            <div className="flex items-center justify-between text-xs">
              <span className="font-mono font-bold text-emerald-300">
                F1 SUBROUTINE ({f1Ops.length}/{puzzle.maxF1})
              </span>
              {f1Ops.length > 0 && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setF1Ops([]);
                  }}
                  className="text-slate-500 hover:text-rose-300 inline-flex items-center gap-1"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Clear
                </button>
              )}
            </div>
            <div className="grid grid-cols-6 gap-2">
              {Array.from({ length: puzzle.maxF1 }).map((_, idx) => {
                const op = f1Ops[idx];
                const isRunningSlot = activeSlot?.tray === 'f1' && activeSlot.index === idx;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (op) removeOp('f1', idx);
                      else setActiveTray('f1');
                    }}
                    className={`h-11 rounded-lg border font-mono text-[11px] font-bold flex items-center justify-center transition-all ${
                      op
                        ? `${OP_META[op].color} ${isRunningSlot ? 'ring-2 ring-white scale-105' : ''}`
                        : 'bg-slate-900/70 border-slate-800 border-dashed text-slate-600'
                    }`}
                  >
                    {op ? OP_META[op].label : idx + 1}
                  </button>
                );
              })}
            </div>
          </div>

          {/* MAIN Program Tray */}
          <div
            onClick={() => setActiveTray('main')}
            className={`p-4 rounded-xl border cursor-pointer transition-colors space-y-3 ${
              activeTray === 'main'
                ? 'bg-[#080f1f] border-cyan-400/70'
                : 'bg-[#080d1a] border-slate-800 hover:border-slate-700'
            }`}
          >
            <div className="flex items-center justify-between text-xs">
              <span className="font-mono font-bold text-cyan-300">
                MAIN PROGRAM ({mainOps.length}/{puzzle.maxMain})
              </span>
              {mainOps.length > 0 && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setMainOps([]);
                  }}
                  className="text-slate-500 hover:text-rose-300 inline-flex items-center gap-1"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Clear
                </button>
              )}
            </div>
            <div className="grid grid-cols-6 gap-2">
              {Array.from({ length: puzzle.maxMain }).map((_, idx) => {
                const op = mainOps[idx];
                const isRunningSlot = activeSlot?.tray === 'main' && activeSlot.index === idx;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (op) removeOp('main', idx);
                      else setActiveTray('main');
                    }}
                    className={`h-11 rounded-lg border font-mono text-[11px] font-bold flex items-center justify-center transition-all ${
                      op
                        ? `${OP_META[op].color} ${isRunningSlot ? 'ring-2 ring-white scale-105' : ''}`
                        : 'bg-slate-900/70 border-slate-800 border-dashed text-slate-600'
                    }`}
                  >
                    {op ? OP_META[op].label : idx + 1}
                  </button>
                );
              })}
            </div>
          </div>

          <p className="text-xs text-slate-500">
            {lang === 'fa'
              ? 'روی هر خانه پر کلیک کن تا حذف شود. اول الگوی تکراری را در F1 بساز، بعد MAIN را پر کن!'
              : 'Click any filled slot to remove it. Build the repeating chunk inside F1, then invoke F1 from MAIN!'}
          </p>
        </div>
      </div>
    </div>
  );
}
