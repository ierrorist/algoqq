import { useCallback, useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  CheckCircle2,
  Cpu,
  RotateCcw,
  Star,
} from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import { soundFx } from '../../services/soundFx';

interface Level1Props {
  incrementAttempt: () => void;
  completeLevel: (params: {
    efficiencyRatio: number;
    perfectBonusEarned: boolean;
    bonusCompleted: boolean;
    solutionProof: Record<string, unknown> & { verified: true };
  }) => Promise<void>;
  resetSignal: number;
}

type Dir = 'up' | 'down' | 'left' | 'right';
type TileColor = 'none' | 'amber' | 'violet' | 'green';

interface CodeStep {
  expectedDir: Dir;
  /** Line index highlighted to show WHERE execution currently is (without spoiling if/else choice!) */
  highlightLine: number;
  /** Optional loop counter badge like "1 / 3" */
  loopInfo?: string;
}

interface ComputePuzzle {
  id: number;
  titleEn: string;
  titleFa: string;
  cols: number;
  rows: number;
  start: { x: number; y: number };
  goal: { x: number; y: number };
  tiles: Record<string, TileColor>;
  codeLines: string[];
  steps: CodeStep[];
}

const COMPUTE_PUZZLES: ComputePuzzle[] = [
  {
    id: 1,
    titleEn: '1. Sequence & Repeat',
    titleFa: '۱. ترتیب و حلقه تکرار',
    cols: 5,
    rows: 4,
    start: { x: 0, y: 1 },
    goal: { x: 1, y: 2 },
    tiles: { '1,2': 'green' },
    codeLines: [
      'repeat(3) {',
      '  right()',
      '}',
      'down()',
      'repeat(2) {',
      '  left()',
      '}',
    ],
    steps: [
      { expectedDir: 'right', highlightLine: 1, loopInfo: 'repeat 1/3' },
      { expectedDir: 'right', highlightLine: 1, loopInfo: 'repeat 2/3' },
      { expectedDir: 'right', highlightLine: 1, loopInfo: 'repeat 3/3' },
      { expectedDir: 'down', highlightLine: 3 },
      { expectedDir: 'left', highlightLine: 5, loopInfo: 'repeat 1/2' },
      { expectedDir: 'left', highlightLine: 5, loopInfo: 'repeat 2/2' },
    ],
  },
  {
    id: 2,
    titleEn: '2. Color Conditionals (if / else)',
    titleFa: '۲. شرط رنگی (if / else)',
    cols: 5,
    rows: 4,
    start: { x: 0, y: 0 },
    goal: { x: 3, y: 2 },
    tiles: {
      '1,0': 'amber',
      '2,1': 'amber',
      '3,2': 'green',
    },
    codeLines: [
      'repeat(5) {',
      '  if (tile == amber) {',
      '    down()',
      '  } else {',
      '    right()',
      '  }',
      '}',
    ],
    steps: [
      { expectedDir: 'right', highlightLine: 1, loopInfo: 'repeat 1/5' },
      { expectedDir: 'down', highlightLine: 1, loopInfo: 'repeat 2/5' },
      { expectedDir: 'right', highlightLine: 1, loopInfo: 'repeat 3/5' },
      { expectedDir: 'down', highlightLine: 1, loopInfo: 'repeat 4/5' },
      { expectedDir: 'right', highlightLine: 1, loopInfo: 'repeat 5/5' },
    ],
  },
  {
    id: 3,
    titleEn: '3. While Loop + Not Green',
    titleFa: '۳. حلقه While تا رسیدن به سبز',
    cols: 5,
    rows: 4,
    start: { x: 0, y: 3 },
    goal: { x: 4, y: 1 },
    tiles: {
      '2,3': 'violet',
      '2,2': 'violet',
      '4,1': 'green',
    },
    codeLines: [
      'while (tile != green) {',
      '  if (tile == violet) {',
      '    up()',
      '  } else {',
      '    right()',
      '  }',
      '}',
    ],
    steps: [
      { expectedDir: 'right', highlightLine: 1, loopInfo: 'while active' },
      { expectedDir: 'right', highlightLine: 1, loopInfo: 'while active' },
      { expectedDir: 'up', highlightLine: 1, loopInfo: 'while active' },
      { expectedDir: 'up', highlightLine: 1, loopInfo: 'while active' },
      { expectedDir: 'right', highlightLine: 1, loopInfo: 'while active' },
      { expectedDir: 'right', highlightLine: 1, loopInfo: 'while active' },
    ],
  },
];

export const LEVEL1_HINTS = [
  'In Compute It, YOU execute the code! Press the Arrow Key (or WASD / on-screen button) that matches the highlighted instruction.',
  'When the highlight sits on an if (tile == color) line, check the color of the tile currently UNDER your dot to decide between the if branch and the else branch.',
  'In Puzzle 3, press Right on dark tiles and Up on violet tiles—the while loop ends the moment you land on the emerald green goal tile!',
];

const DELTA: Record<Dir, { dx: number; dy: number }> = {
  up: { dx: 0, dy: -1 },
  down: { dx: 0, dy: 1 },
  left: { dx: -1, dy: 0 },
  right: { dx: 1, dy: 0 },
};

export function Level1RobotPath({
  incrementAttempt,
  completeLevel,
  resetSignal,
}: Level1Props) {
  const { lang, t } = useLanguage();
  const [puzzleIdx, setPuzzleIdx] = useState(0);
  const puzzle = COMPUTE_PUZZLES[puzzleIdx];

  const [pos, setPos] = useState(puzzle.start);
  const [stepIdx, setStepIdx] = useState(0);
  const [visited, setVisited] = useState<string[]>([`${puzzle.start.x},${puzzle.start.y}`]);
  const [mistakes, setMistakes] = useState(0);
  const [errorFlash, setErrorFlash] = useState(false);
  const [puzzleClearedBanner, setPuzzleClearedBanner] = useState(false);
  const [finishedAll, setFinishedAll] = useState(false);

  const resetCurrentPuzzle = useCallback(
    (idx: number) => {
      const p = COMPUTE_PUZZLES[idx];
      setPos(p.start);
      setStepIdx(0);
      setVisited([`${p.start.x},${p.start.y}`]);
      setErrorFlash(false);
      setPuzzleClearedBanner(false);
    },
    []
  );

  useEffect(() => {
    setPuzzleIdx(0);
    setMistakes(0);
    setFinishedAll(false);
    resetCurrentPuzzle(0);
  }, [resetSignal, resetCurrentPuzzle]);

  const handleMove = useCallback(
    (dir: Dir) => {
      if (puzzleClearedBanner || finishedAll) return;
      const currentStep = puzzle.steps[stepIdx];
      if (!currentStep) return;

      if (dir === currentStep.expectedDir) {
        soundFx.step();
        const nextPos = {
          x: pos.x + DELTA[dir].dx,
          y: pos.y + DELTA[dir].dy,
        };
        const nextStep = stepIdx + 1;
        setPos(nextPos);
        setStepIdx(nextStep);
        setVisited((prev) => [...prev, `${nextPos.x},${nextPos.y}`]);

        if (nextStep >= puzzle.steps.length) {
          soundFx.collect();
          setPuzzleClearedBanner(true);
          if (puzzleIdx < COMPUTE_PUZZLES.length - 1) {
            window.setTimeout(() => {
              const nextIdx = puzzleIdx + 1;
              setPuzzleIdx(nextIdx);
              resetCurrentPuzzle(nextIdx);
            }, 850);
          } else {
            setFinishedAll(true);
            const eff = Math.max(0.4, 1 - mistakes * 0.12);
            void completeLevel({
              efficiencyRatio: eff,
              perfectBonusEarned: mistakes === 0,
              bonusCompleted: mistakes <= 2,
              solutionProof: {
                verified: true,
                puzzlesCleared: 3,
                mistakes,
              },
            });
          }
        }
      } else {
        soundFx.error();
        incrementAttempt();
        setMistakes((m) => m + 1);
        setErrorFlash(true);
        window.setTimeout(() => {
          resetCurrentPuzzle(puzzleIdx);
        }, 420);
      }
    },
    [
      puzzleClearedBanner,
      finishedAll,
      puzzle,
      stepIdx,
      pos,
      puzzleIdx,
      mistakes,
      completeLevel,
      incrementAttempt,
      resetCurrentPuzzle,
    ]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        e.preventDefault();
        handleMove('up');
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        e.preventDefault();
        handleMove('down');
      } else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        handleMove('left');
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        handleMove('right');
      } else if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        soundFx.click();
        resetCurrentPuzzle(puzzleIdx);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleMove, puzzleIdx, resetCurrentPuzzle]);

  const currentStep = puzzle.steps[stepIdx];
  const currentTileColor = puzzle.tiles[`${pos.x},${pos.y}`] ?? 'none';

  return (
    <div className="space-y-5">
      {/* Puzzle Progress Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {COMPUTE_PUZZLES.map((p, idx) => {
            const done = idx < puzzleIdx || (idx === puzzleIdx && puzzleClearedBanner);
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

        <div className="flex items-center gap-3 text-xs font-mono text-slate-400">
          <span>
            Step: <strong className="text-white">{stepIdx}</strong>/{puzzle.steps.length}
          </span>
          <span>
            Errors: <strong className={mistakes === 0 ? 'text-emerald-300' : 'text-amber-300'}>{mistakes}</strong>
          </span>
        </div>
      </div>

      {/* Main Split: Minimalist Grid + Live Code Interpreter */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left: Tactile Geometric Grid */}
        <div
          className={`lg:col-span-7 bg-[#0d1426] border rounded-2xl p-6 flex flex-col items-center justify-between gap-5 transition-colors ${
            errorFlash
              ? 'border-rose-500 bg-rose-950/20 animate-lock-shake'
              : puzzleClearedBanner
                ? 'border-emerald-400 bg-emerald-950/20'
                : 'border-slate-800'
          }`}
        >
          <div className="w-full flex items-center justify-between text-xs text-slate-400">
            <span className="inline-flex items-center gap-1.5 font-semibold text-cyan-300">
              <Cpu className="w-4 h-4" />
              {lang === 'fa' ? 'روی صفحه با جهت‌ها حرکت کن' : 'Execute with Arrow Keys / WASD'}
            </span>
            <span className="font-mono">
              tile = <strong className="text-white">{currentTileColor}</strong>
            </span>
          </div>

          {/* Crisp Compute It Tile Board */}
          <div
            className="grid gap-2.5 p-4 rounded-2xl bg-[#070b15] border border-slate-800/90"
            style={{
              gridTemplateColumns: `repeat(${puzzle.cols}, minmax(0, 1fr))`,
            }}
          >
            {Array.from({ length: puzzle.rows }).map((_, y) =>
              Array.from({ length: puzzle.cols }).map((__, x) => {
                const key = `${x},${y}`;
                const color = puzzle.tiles[key] ?? 'none';
                const isPlayer = pos.x === x && pos.y === y;
                const isGoal = puzzle.goal.x === x && puzzle.goal.y === y;
                const wasVisited = visited.includes(key) && !isPlayer;

                let tileStyle = 'bg-slate-900/90 border-slate-800';
                if (color === 'amber') {
                  tileStyle = 'bg-amber-500/25 border-amber-400/70';
                } else if (color === 'violet') {
                  tileStyle = 'bg-violet-500/25 border-violet-400/70';
                } else if (color === 'green') {
                  tileStyle = 'bg-emerald-500/25 border-emerald-400/70';
                }

                return (
                  <div
                    key={key}
                    className={`w-14 h-14 sm:w-16 sm:h-16 rounded-xl border-2 flex items-center justify-center relative transition-all duration-150 ${tileStyle}`}
                  >
                    {wasVisited && (
                      <div className="w-2.5 h-2.5 rounded-full bg-cyan-400/35" />
                    )}

                    {isGoal && !isPlayer && (
                      <Star className="w-6 h-6 text-emerald-300 fill-emerald-300/30" />
                    )}

                    {isPlayer && (
                      <div
                        className={`w-8 h-8 rounded-full transition-transform duration-150 flex items-center justify-center ${
                          errorFlash
                            ? 'bg-rose-400 shadow-[0_0_20px_rgba(251,113,133,0.9)]'
                            : 'bg-cyan-400 shadow-[0_0_22px_rgba(34,211,238,0.85)]'
                        }`}
                      >
                        <div className="w-3 h-3 rounded-full bg-white/90" />
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>

          {/* Tactile On-Screen D-Pad + Reset */}
          <div className="w-full flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-slate-800/80">
            <div className="flex items-center gap-2">
              <button
                onClick={() => handleMove('left')}
                aria-label="Move Left"
                className="w-11 h-11 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-white flex items-center justify-center active:scale-95 transition-transform"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <button
                onClick={() => handleMove('up')}
                aria-label="Move Up"
                className="w-11 h-11 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-white flex items-center justify-center active:scale-95 transition-transform"
              >
                <ArrowUp className="w-5 h-5" />
              </button>
              <button
                onClick={() => handleMove('down')}
                aria-label="Move Down"
                className="w-11 h-11 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-white flex items-center justify-center active:scale-95 transition-transform"
              >
                <ArrowDown className="w-5 h-5" />
              </button>
              <button
                onClick={() => handleMove('right')}
                aria-label="Move Right"
                className="w-11 h-11 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-white flex items-center justify-center active:scale-95 transition-transform"
              >
                <ArrowRight className="w-5 h-5" />
              </button>
            </div>

            <button
              onClick={() => {
                soundFx.click();
                resetCurrentPuzzle(puzzleIdx);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 text-xs font-semibold"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              {t.resetBtn}
            </button>
          </div>
        </div>

        {/* Right: Live Code Window */}
        <div className="lg:col-span-5 bg-[#0d1426] border border-slate-800 rounded-2xl p-6 flex flex-col justify-between gap-4">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold font-display text-white">
                {lang === 'fa' ? 'کد زنده برای اجرا' : 'Program to Execute'}
              </h2>
              {currentStep?.loopInfo && (
                <span className="text-xs font-mono text-cyan-300">{currentStep.loopInfo}</span>
              )}
            </div>

            <div className="rounded-xl bg-[#070b15] border border-slate-800 p-4 font-mono text-sm space-y-1.5">
              {puzzle.codeLines.map((line, i) => {
                const isActive = !puzzleClearedBanner && currentStep?.highlightLine === i;
                return (
                  <div
                    key={i}
                    className={`px-3 py-2 rounded-lg transition-colors flex items-center gap-3 ${
                      isActive
                        ? errorFlash
                          ? 'bg-rose-500/25 text-rose-100 ring-1 ring-rose-400'
                          : 'bg-cyan-500/20 text-cyan-100 ring-1 ring-cyan-400'
                        : 'text-slate-400'
                    }`}
                  >
                    <span className="text-[11px] text-slate-600 w-4 select-none">{i + 1}</span>
                    <pre className="whitespace-pre font-mono text-sm leading-snug">{line}</pre>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="space-y-3 pt-4 border-t border-slate-800 text-xs text-slate-400">
            <div className="flex flex-wrap items-center gap-4">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-amber-400/70 inline-block" /> amber
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-violet-400/70 inline-block" /> violet
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-emerald-400/70 inline-block" /> green (goal)
              </span>
            </div>
            <p className="leading-relaxed">
              {puzzleClearedBanner
                ? lang === 'fa'
                  ? 'آفرین! کل کد را دقیقاً مثل یک پردازنده واقعی اجرا کردی!'
                  : 'Executed cleanly! Moving to the next program...'
                : lang === 'fa'
                  ? 'اگر روی کلید اشتباه بزنی، این برنامه از اول شروع می‌شود تا اجرای دقیق را تمرین کنی.'
                  : 'Press the exact direction dictated by the highlighted line. A wrong keypress resets the current round.'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
