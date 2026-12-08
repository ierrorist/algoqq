import { useCallback, useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  CheckCircle2,
  Droplet,
  Lock,
  RotateCcw,
  Star,
  Undo2,
  Unlock,
} from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import { soundFx } from '../../services/soundFx';

interface Level2Props {
  incrementAttempt: () => void;
  completeLevel: (params: {
    efficiencyRatio: number;
    perfectBonusEarned: boolean;
    bonusCompleted: boolean;
    solutionProof: Record<string, unknown> & { verified: true };
  }) => Promise<void>;
  resetSignal: number;
}

type DotColor = 'cyan' | 'amber' | 'rose';
type Dir = 'up' | 'down' | 'left' | 'right';

type SpecialCell =
  | { kind: 'wall' }
  | { kind: 'paint'; color: DotColor }
  | { kind: 'gate_match'; color: DotColor }
  | { kind: 'gate_not'; forbidden: DotColor }
  | { kind: 'switch'; id: 'A' | 'B' }
  | { kind: 'and_bridge' }
  | { kind: 'goal' };

interface LittleDotPuzzle {
  id: number;
  titleEn: string;
  titleFa: string;
  ruleEn: string;
  ruleFa: string;
  cols: number;
  rows: number;
  start: { x: number; y: number };
  startColor: DotColor;
  parMoves: number;
  cells: Record<string, SpecialCell>;
}

const DOT_PUZZLES: LittleDotPuzzle[] = [
  {
    id: 1,
    titleEn: '1. Paint & Match Gate',
    titleFa: '۱. پد رنگ و دروازه هم‌رنگ',
    ruleEn: 'Step on the Amber paint pad so Little Dot matches the Amber gate.',
    ruleFa: 'روی پد رنگ کهربایی برو تا رنگ نقطه کوچک با دروازه کهربایی یکی شود.',
    cols: 6,
    rows: 5,
    start: { x: 0, y: 2 },
    startColor: 'cyan',
    parMoves: 10,
    cells: {
      '2,0': { kind: 'wall' },
      '2,1': { kind: 'wall' },
      '4,0': { kind: 'wall' },
      '4,1': { kind: 'wall' },
      '4,3': { kind: 'wall' },
      '4,4': { kind: 'wall' },
      '2,3': { kind: 'paint', color: 'amber' },
      '4,2': { kind: 'gate_match', color: 'amber' },
      '5,2': { kind: 'goal' },
    },
  },
  {
    id: 2,
    titleEn: '2. The NOT Barrier',
    titleFa: '۲. مانع نقض (NOT)',
    ruleEn: 'Gate 1 opens when color != cyan. Gate 2 requires color == cyan.',
    ruleFa: 'دروازه اول فقط وقتی باز است که رنگ آبی نباشد (!= cyan). دروازه دوم رنگ آبی می‌خواهد.',
    cols: 6,
    rows: 5,
    start: { x: 0, y: 2 },
    startColor: 'cyan',
    parMoves: 14,
    cells: {
      '2,0': { kind: 'wall' },
      '2,1': { kind: 'wall' },
      '2,3': { kind: 'wall' },
      '2,4': { kind: 'wall' },
      '4,0': { kind: 'wall' },
      '4,1': { kind: 'wall' },
      '4,3': { kind: 'wall' },
      '4,4': { kind: 'wall' },
      '1,0': { kind: 'paint', color: 'rose' },
      '2,2': { kind: 'gate_not', forbidden: 'cyan' },
      '3,4': { kind: 'paint', color: 'cyan' },
      '4,2': { kind: 'gate_match', color: 'cyan' },
      '5,2': { kind: 'goal' },
    },
  },
  {
    id: 3,
    titleEn: '3. Dual Switch AND Vault',
    titleFa: '۳. پل منطقی AND و کلیدها',
    ruleEn: 'Activate BOTH Switch A and Switch B to open the AND bridge, then pass the Amber gate.',
    ruleFa: 'هر دو کلید A و B را فعال کن تا پل AND باز شود، سپس با رنگ کهربایی از دروازه عبور کن.',
    cols: 6,
    rows: 5,
    start: { x: 0, y: 4 },
    startColor: 'cyan',
    parMoves: 20,
    cells: {
      '2,0': { kind: 'wall' },
      '2,4': { kind: 'wall' },
      '4,0': { kind: 'wall' },
      '4,1': { kind: 'wall' },
      '4,3': { kind: 'wall' },
      '4,4': { kind: 'wall' },
      '5,3': { kind: 'wall' },
      '5,4': { kind: 'wall' },
      '1,0': { kind: 'switch', id: 'A' },
      '3,4': { kind: 'switch', id: 'B' },
      '2,2': { kind: 'paint', color: 'amber' },
      '4,2': { kind: 'and_bridge' },
      '5,1': { kind: 'gate_match', color: 'amber' },
      '5,0': { kind: 'goal' },
    },
  },
];

export const LEVEL2_HINTS = [
  'Move Little Dot using Arrow keys, WASD, or by clicking directly on any adjacent tile.',
  'A MATCH gate (=) only lets you through when Little Dot is painted the exact same color. A NOT gate (!=) blocks that specific color.',
  'In Puzzle 3, step on both Switch A and Switch B (they stay active once pressed!), pick up Amber paint in the center, cross the AND bridge, and pass the Amber gate.',
];

const COLOR_HEX: Record<DotColor, { bg: string; glow: string; border: string; text: string }> = {
  cyan: {
    bg: '#22d3ee',
    glow: '0 0 22px rgba(34,211,238,0.85)',
    border: 'border-cyan-400',
    text: 'text-cyan-300',
  },
  amber: {
    bg: '#fbbf24',
    glow: '0 0 22px rgba(251,191,36,0.85)',
    border: 'border-amber-400',
    text: 'text-amber-300',
  },
  rose: {
    bg: '#fb7185',
    glow: '0 0 22px rgba(251,113,133,0.85)',
    border: 'border-rose-400',
    text: 'text-rose-300',
  },
};

interface DotState {
  x: number;
  y: number;
  color: DotColor;
  switches: { A: boolean; B: boolean };
}

export function Level2LogicGates({
  incrementAttempt,
  completeLevel,
  resetSignal,
}: Level2Props) {
  const { lang, t } = useLanguage();
  const [puzzleIdx, setPuzzleIdx] = useState(0);
  const puzzle = DOT_PUZZLES[puzzleIdx];

  const makeInitial = useCallback(
    (idx: number): DotState => ({
      x: DOT_PUZZLES[idx].start.x,
      y: DOT_PUZZLES[idx].start.y,
      color: DOT_PUZZLES[idx].startColor,
      switches: { A: false, B: false },
    }),
    []
  );

  const [state, setState] = useState<DotState>(() => makeInitial(0));
  const [history, setHistory] = useState<DotState[]>([]);
  const [totalMoves, setTotalMoves] = useState(0);
  const [blockedMsg, setBlockedMsg] = useState<string | null>(null);
  const [clearedBanner, setClearedBanner] = useState(false);
  const [finishedAll, setFinishedAll] = useState(false);

  const resetPuzzle = useCallback(
    (idx: number) => {
      setState(makeInitial(idx));
      setHistory([]);
      setBlockedMsg(null);
      setClearedBanner(false);
    },
    [makeInitial]
  );

  useEffect(() => {
    setPuzzleIdx(0);
    setTotalMoves(0);
    setFinishedAll(false);
    resetPuzzle(0);
  }, [resetSignal, resetPuzzle]);

  const handleUndo = useCallback(() => {
    if (history.length === 0 || clearedBanner) return;
    soundFx.click();
    const prev = history[history.length - 1];
    setState(prev);
    setHistory((h) => h.slice(0, -1));
    setBlockedMsg(null);
  }, [history, clearedBanner]);

  const tryMove = useCallback(
    (dx: number, dy: number) => {
      if (clearedBanner || finishedAll) return;
      const nx = state.x + dx;
      const ny = state.y + dy;
      if (nx < 0 || ny < 0 || nx >= puzzle.cols || ny >= puzzle.rows) return;

      const cell = puzzle.cells[`${nx},${ny}`];
      if (cell?.kind === 'wall') {
        soundFx.error();
        return;
      }
      if (cell?.kind === 'gate_match' && state.color !== cell.color) {
        soundFx.error();
        incrementAttempt();
        setBlockedMsg(
          lang === 'fa'
            ? `قفل است! نقطه باید رنگ ${cell.color} داشته باشد.`
            : `Locked! Little Dot must be ${cell.color} to pass.`
        );
        return;
      }
      if (cell?.kind === 'gate_not' && state.color === cell.forbidden) {
        soundFx.error();
        incrementAttempt();
        setBlockedMsg(
          lang === 'fa'
            ? `مانع NOT! نقطه نباید رنگ ${cell.forbidden} داشته باشد.`
            : `NOT Barrier! Little Dot must NOT be ${cell.forbidden}.`
        );
        return;
      }
      if (cell?.kind === 'and_bridge' && !(state.switches.A && state.switches.B)) {
        soundFx.error();
        incrementAttempt();
        setBlockedMsg(
          lang === 'fa'
            ? 'پل AND قفل است! هر دو کلید A و B را فعال کن.'
            : 'AND Bridge locked! Activate BOTH Switch A and Switch B first.'
        );
        return;
      }

      setBlockedMsg(null);
      let nextColor = state.color;
      const nextSwitches = { ...state.switches };

      if (cell?.kind === 'paint') {
        nextColor = cell.color;
        soundFx.collect();
      } else if (cell?.kind === 'switch') {
        nextSwitches[cell.id] = true;
        soundFx.collect();
      } else {
        soundFx.step();
      }

      const nextState: DotState = {
        x: nx,
        y: ny,
        color: nextColor,
        switches: nextSwitches,
      };

      setHistory((h) => [...h, state]);
      setState(nextState);
      const nextTotal = totalMoves + 1;
      setTotalMoves(nextTotal);

      if (cell?.kind === 'goal') {
        soundFx.collect();
        setClearedBanner(true);
        if (puzzleIdx < DOT_PUZZLES.length - 1) {
          window.setTimeout(() => {
            const nextIdx = puzzleIdx + 1;
            setPuzzleIdx(nextIdx);
            resetPuzzle(nextIdx);
          }, 800);
        } else {
          setFinishedAll(true);
          const totalPar = DOT_PUZZLES.reduce((s, p) => s + p.parMoves, 0);
          const eff = Math.min(1, Math.max(0.45, totalPar / Math.max(totalPar, nextTotal)));
          void completeLevel({
            efficiencyRatio: eff,
            perfectBonusEarned: nextTotal <= totalPar + 4,
            bonusCompleted: true,
            solutionProof: {
              verified: true,
              puzzlesCleared: 3,
              totalMoves: nextTotal,
            },
          });
        }
      }
    },
    [
      clearedBanner,
      finishedAll,
      state,
      puzzle,
      totalMoves,
      puzzleIdx,
      lang,
      incrementAttempt,
      completeLevel,
      resetPuzzle,
    ]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        e.preventDefault();
        tryMove(0, -1);
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        e.preventDefault();
        tryMove(0, 1);
      } else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        tryMove(-1, 0);
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        tryMove(1, 0);
      } else if (e.key === 'z' || e.key === 'Z') {
        e.preventDefault();
        handleUndo();
      } else if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        soundFx.click();
        resetPuzzle(puzzleIdx);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [tryMove, handleUndo, resetPuzzle, puzzleIdx]);

  const handleTileClick = (x: number, y: number) => {
    const dx = x - state.x;
    const dy = y - state.y;
    if (Math.abs(dx) + Math.abs(dy) === 1) {
      tryMove(dx, dy);
    }
  };

  const dotTheme = COLOR_HEX[state.color];
  const bothSwitches = state.switches.A && state.switches.B;

  return (
    <div className="space-y-5">
      {/* Puzzle Progress Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {DOT_PUZZLES.map((p, idx) => {
            const done = idx < puzzleIdx || (idx === puzzleIdx && clearedBanner);
            const active = idx === puzzleIdx;
            return (
              <div
                key={p.id}
                className={`px-3.5 py-2 rounded-xl border text-xs font-semibold flex items-center gap-2 ${
                  done
                    ? 'bg-emerald-950/35 border-emerald-500/45 text-emerald-200'
                    : active
                      ? 'bg-rose-500/15 border-rose-400 text-rose-200'
                      : 'bg-[#0d1426] border-slate-800 text-slate-500'
                }`}
              >
                {done && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />}
                <span>{lang === 'fa' ? p.titleFa : p.titleEn}</span>
              </div>
            );
          })}
        </div>

        <div className="flex items-center gap-4 text-xs font-mono text-slate-300">
          <span>
            Dot Color: <strong className={dotTheme.text}>{state.color.toUpperCase()}</strong>
          </span>
          <span>
            Moves: <strong className="text-white">{history.length}</strong>
          </span>
        </div>
      </div>

      {/* Interactive Grid + Rules Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-8 bg-[#0d1426] border border-slate-800 rounded-2xl p-6 flex flex-col items-center justify-between gap-5">
          <div className="w-full flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
            <span>{lang === 'fa' ? puzzle.ruleFa : puzzle.ruleEn}</span>
            {puzzle.id === 3 && (
              <span className="font-mono text-cyan-300">
                A: {state.switches.A ? 'ON' : 'OFF'} · B: {state.switches.B ? 'ON' : 'OFF'}
              </span>
            )}
          </div>

          <div
            className="grid gap-2 p-4 rounded-2xl bg-[#070b15] border border-slate-800"
            style={{ gridTemplateColumns: `repeat(${puzzle.cols}, minmax(0, 1fr))` }}
          >
            {Array.from({ length: puzzle.rows }).map((_, y) =>
              Array.from({ length: puzzle.cols }).map((__, x) => {
                const cell = puzzle.cells[`${x},${y}`];
                const isPlayer = state.x === x && state.y === y;
                const isAdjacent = Math.abs(x - state.x) + Math.abs(y - state.y) === 1;

                let cellBg = 'bg-slate-900/90 border-slate-800';
                if (cell?.kind === 'wall') {
                  cellBg = 'bg-slate-800/80 border-slate-700/80';
                } else if (cell?.kind === 'paint') {
                  cellBg = `bg-slate-900 ${COLOR_HEX[cell.color].border}`;
                } else if (cell?.kind === 'gate_match') {
                  const open = state.color === cell.color;
                  cellBg = open
                    ? 'bg-emerald-950/35 border-emerald-400/70'
                    : `bg-slate-950 ${COLOR_HEX[cell.color].border} border-dashed`;
                } else if (cell?.kind === 'gate_not') {
                  const open = state.color !== cell.forbidden;
                  cellBg = open
                    ? 'bg-emerald-950/35 border-emerald-400/70'
                    : 'bg-rose-950/40 border-rose-400 border-dashed';
                } else if (cell?.kind === 'and_bridge') {
                  cellBg = bothSwitches
                    ? 'bg-emerald-950/40 border-emerald-400'
                    : 'bg-violet-950/35 border-violet-400/70 border-dashed';
                } else if (cell?.kind === 'switch') {
                  const on = state.switches[cell.id];
                  cellBg = on
                    ? 'bg-emerald-950/45 border-emerald-400'
                    : 'bg-violet-950/30 border-violet-400/60';
                } else if (cell?.kind === 'goal') {
                  cellBg = 'bg-emerald-500/20 border-emerald-400';
                }

                return (
                  <button
                    type="button"
                    key={`${x},${y}`}
                    onClick={() => handleTileClick(x, y)}
                    className={`w-12 h-12 sm:w-16 sm:h-16 rounded-xl border-2 flex flex-col items-center justify-center relative transition-all ${cellBg} ${
                      isAdjacent && cell?.kind !== 'wall' ? 'hover:border-white/50 cursor-pointer' : 'cursor-default'
                    }`}
                  >
                    {cell?.kind === 'wall' && (
                      <div className="w-7 h-7 rounded-md bg-slate-700/70 border border-slate-600/70" />
                    )}

                    {cell?.kind === 'paint' && !isPlayer && (
                      <div className="flex flex-col items-center gap-0.5">
                        <Droplet
                          className="w-5 h-5"
                          style={{ color: COLOR_HEX[cell.color].bg, fill: COLOR_HEX[cell.color].bg }}
                        />
                        <span className="text-[9px] font-mono uppercase text-slate-300">
                          {cell.color}
                        </span>
                      </div>
                    )}

                    {cell?.kind === 'gate_match' && !isPlayer && (
                      <div className="flex flex-col items-center">
                        {state.color === cell.color ? (
                          <Unlock className="w-4 h-4 text-emerald-300" />
                        ) : (
                          <Lock className="w-4 h-4" style={{ color: COLOR_HEX[cell.color].bg }} />
                        )}
                        <span className="text-[9px] font-mono font-bold text-slate-200">
                          ={cell.color.slice(0, 3)}
                        </span>
                      </div>
                    )}

                    {cell?.kind === 'gate_not' && !isPlayer && (
                      <div className="flex flex-col items-center">
                        {state.color !== cell.forbidden ? (
                          <Unlock className="w-4 h-4 text-emerald-300" />
                        ) : (
                          <Lock className="w-4 h-4 text-rose-300" />
                        )}
                        <span className="text-[9px] font-mono font-bold text-rose-200">
                          !={cell.forbidden.slice(0, 3)}
                        </span>
                      </div>
                    )}

                    {cell?.kind === 'switch' && !isPlayer && (
                      <div className="flex flex-col items-center">
                        <span
                          className={`text-xs font-mono font-bold ${
                            state.switches[cell.id] ? 'text-emerald-300' : 'text-violet-200'
                          }`}
                        >
                          SW-{cell.id}
                        </span>
                        <span className="text-[9px] font-mono text-slate-400">
                          {state.switches[cell.id] ? 'ON' : 'OFF'}
                        </span>
                      </div>
                    )}

                    {cell?.kind === 'and_bridge' && !isPlayer && (
                      <div className="flex flex-col items-center">
                        {bothSwitches ? (
                          <Unlock className="w-4 h-4 text-emerald-300" />
                        ) : (
                          <Lock className="w-4 h-4 text-violet-300" />
                        )}
                        <span className="text-[9px] font-mono font-bold text-violet-200">
                          A&amp;B
                        </span>
                      </div>
                    )}

                    {cell?.kind === 'goal' && !isPlayer && (
                      <Star className="w-6 h-6 text-emerald-300 fill-emerald-300/35" />
                    )}

                    {isPlayer && (
                      <div
                        className="w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center transition-all duration-150"
                        style={{
                          backgroundColor: dotTheme.bg,
                          boxShadow: dotTheme.glow,
                        }}
                      >
                        <div className="w-3 h-3 rounded-full bg-white/90" />
                      </div>
                    )}
                  </button>
                );
              })
            )}
          </div>

          {blockedMsg && (
            <div className="w-full px-4 py-2.5 rounded-xl bg-rose-950/35 border border-rose-500/40 text-rose-200 text-xs font-medium text-center">
              {blockedMsg}
            </div>
          )}

          {/* Controls */}
          <div className="w-full flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-800">
            <div className="flex items-center gap-2">
              {(['left', 'up', 'down', 'right'] as Dir[]).map((dir) => {
                const Icon =
                  dir === 'left'
                    ? ArrowLeft
                    : dir === 'up'
                      ? ArrowUp
                      : dir === 'down'
                        ? ArrowDown
                        : ArrowRight;
                const d =
                  dir === 'left'
                    ? [-1, 0]
                    : dir === 'up'
                      ? [0, -1]
                      : dir === 'down'
                        ? [0, 1]
                        : [1, 0];
                return (
                  <button
                    key={dir}
                    onClick={() => tryMove(d[0], d[1])}
                    aria-label={dir}
                    className="w-11 h-11 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-white flex items-center justify-center active:scale-95 transition-transform"
                  >
                    <Icon className="w-5 h-5" />
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={handleUndo}
                disabled={history.length === 0}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-semibold disabled:opacity-40"
              >
                <Undo2 className="w-3.5 h-3.5" />
                {t.undoBtn}
              </button>
              <button
                onClick={() => {
                  soundFx.click();
                  resetPuzzle(puzzleIdx);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-semibold"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {t.resetBtn}
              </button>
            </div>
          </div>
        </div>

        {/* Side Legend */}
        <div className="lg:col-span-4 bg-[#0d1426] border border-slate-800 rounded-2xl p-6 flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <h2 className="text-base font-bold font-display text-white">
              {lang === 'fa' ? 'قوانین نقطه کوچک' : 'Little Dot Rules'}
            </h2>
            <ul className="space-y-3 text-xs text-slate-300 leading-relaxed">
              <li className="p-3 rounded-xl bg-[#080d1a] border border-slate-800">
                <strong className="text-amber-300 block mb-0.5">Paint Pad</strong>
                {lang === 'fa'
                  ? 'وقتی روی قطره رنگ می‌روی، رنگ نقطه کوچک به همان رنگ تغییر می‌کند.'
                  : 'Stepping on a Paint Pad changes Little Dot’s color state.'}
              </li>
              <li className="p-3 rounded-xl bg-[#080d1a] border border-slate-800">
                <strong className="text-cyan-300 block mb-0.5">MATCH (=) &amp; NOT (!=) Gates</strong>
                {lang === 'fa'
                  ? 'دروازه = فقط با رنگ همسان باز می‌شود. دروازه != هر رنگی غیر از آن رنگ را عبور می‌دهد.'
                  : 'MATCH (=) opens only when your color equals the gate. NOT (!=) blocks that color.'}
              </li>
              <li className="p-3 rounded-xl bg-[#080d1a] border border-slate-800">
                <strong className="text-violet-300 block mb-0.5">AND Bridge (A &amp; B)</strong>
                {lang === 'fa'
                  ? 'فقط زمانی باز می‌شود که هر دو کلید SW-A و SW-B روشن شده باشند.'
                  : 'Opens only when BOTH Switch A and Switch B have been triggered.'}
              </li>
            </ul>
          </div>

          <p className="text-xs text-slate-500">{t.controlsHint}</p>
        </div>
      </div>
    </div>
  );
}
