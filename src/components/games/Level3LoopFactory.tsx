import { useCallback, useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Box,
  CheckCircle2,
  Layers,
  RotateCcw,
  Undo2,
} from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import { soundFx } from '../../services/soundFx';

interface Level3Props {
  incrementAttempt: () => void;
  completeLevel: (params: {
    efficiencyRatio: number;
    perfectBonusEarned: boolean;
    bonusCompleted: boolean;
    solutionProof: Record<string, unknown> & { verified: true };
  }) => Promise<void>;
  resetSignal: number;
}

type RoomId = 'main' | 'boxB';
type Dir = 'up' | 'down' | 'left' | 'right';

interface Pos {
  x: number;
  y: number;
}

interface CrateEntity {
  id: string;
  room: RoomId;
  x: number;
  y: number;
}

export interface ParaboxState {
  player: { room: RoomId; x: number; y: number };
  boxB: { x: number; y: number }; // always sits in 'main'
  crates: CrateEntity[];
}

interface ParaboxPuzzle {
  id: number;
  titleEn: string;
  titleFa: string;
  briefEn: string;
  briefFa: string;
  mainCols: number;
  mainRows: number;
  boxOpen: { left: boolean; right: boolean; top: boolean; bottom: boolean };
  mainWalls: string[];
  boxWalls: string[];
  boxGoals: { room: RoomId; x: number; y: number }[];
  playerGoal: { room: RoomId; x: number; y: number };
  initial: ParaboxState;
  parMoves: number;
}

function makeBorderWalls(cols: number, rows: number, openings: Pos[] = []): string[] {
  const openSet = new Set(openings.map((o) => `${o.x},${o.y}`));
  const walls: string[] = [];
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      if (x === 0 || y === 0 || x === cols - 1 || y === rows - 1) {
        if (!openSet.has(`${x},${y}`)) {
          walls.push(`${x},${y}`);
        }
      }
    }
  }
  return walls;
}

const PARABOX_PUZZLES: ParaboxPuzzle[] = [
  {
    id: 1,
    titleEn: '1. Step Inside the Box',
    titleFa: '۱. ورود به دنیای داخل جعبه',
    briefEn:
      'Walk right into the glowing Amber Box (braced against the wall) to enter it, push the inner crate onto the square goal, exit back out, and stand on the circle goal.',
    briefFa:
      'به سمت راست و داخل جعبه کهربایی تکیه‌داده به دیوار برو تا وارد آن شوی؛ مکعب داخلش را روی هدف مربعی هل بده، بیرون بیا و روی هدف دایره‌ای بایست.',
    mainCols: 5,
    mainRows: 5,
    boxOpen: { left: true, right: false, top: false, bottom: false },
    mainWalls: makeBorderWalls(5, 5),
    boxWalls: makeBorderWalls(5, 5, [{ x: 0, y: 2 }]),
    boxGoals: [{ room: 'boxB', x: 3, y: 2 }],
    playerGoal: { room: 'main', x: 1, y: 1 },
    initial: {
      player: { room: 'main', x: 1, y: 2 },
      boxB: { x: 3, y: 2 },
      crates: [{ id: 'c1', room: 'boxB', x: 2, y: 2 }],
    },
    parMoves: 12,
  },
  {
    id: 2,
    titleEn: '2. Push a Crate Into a Box',
    titleFa: '۲. فرستادن مکعب به درون جعبه',
    briefEn:
      'The inner box goal is empty! Push the outer crate right into the Amber Box doorway, follow it inside, push it onto the goal, then return to the outer circle goal.',
    briefFa:
      'هدف داخل جعبه خالی است! مکعب بیرونی را به داخل درگاه جعبه کهربایی هل بده، دنبالش وارد شو، روی هدف بگذار و سپس به هدف دایره‌ای بیرون برگرد.',
    mainCols: 6,
    mainRows: 5,
    boxOpen: { left: true, right: false, top: false, bottom: false },
    mainWalls: makeBorderWalls(6, 5),
    boxWalls: makeBorderWalls(5, 5, [{ x: 0, y: 2 }]),
    boxGoals: [{ room: 'boxB', x: 3, y: 2 }],
    playerGoal: { room: 'main', x: 1, y: 3 },
    initial: {
      player: { room: 'main', x: 1, y: 2 },
      boxB: { x: 4, y: 2 },
      crates: [{ id: 'c1', room: 'main', x: 2, y: 2 }],
    },
    parMoves: 16,
  },
  {
    id: 3,
    titleEn: '3. Extract From Inside',
    titleFa: '۳. بیرون آوردن مکعب از درون جعبه',
    briefEn:
      'Brace the Amber Box against the left wall first! Enter from its right opening, walk around the inner crate, push it OUT into the main room onto the square goal, then finish on the circle goal.',
    briefFa:
      'اول جعبه کهربایی را به دیوار چپ تکیه بده! از درگاه راست وارد شو، مکعب داخلش را دور بزن و به بیرون (اتاق اصلی) روی هدف مربعی هل بده، سپس روی هدف دایره‌ای بایست.',
    mainCols: 6,
    mainRows: 5,
    boxOpen: { left: true, right: true, top: false, bottom: false },
    mainWalls: makeBorderWalls(6, 5),
    boxWalls: makeBorderWalls(5, 5, [
      { x: 0, y: 2 },
      { x: 4, y: 2 },
    ]),
    boxGoals: [{ room: 'main', x: 4, y: 2 }],
    playerGoal: { room: 'main', x: 4, y: 3 },
    initial: {
      player: { room: 'main', x: 4, y: 2 },
      boxB: { x: 3, y: 2 },
      crates: [{ id: 'c1', room: 'boxB', x: 2, y: 2 }],
    },
    parMoves: 24,
  },
];

export const LEVEL3_HINTS = [
  'Just like Patrick’s Parabox: if a Portal Box has empty space behind it, pushing it slides the box. Once it is braced against a wall, pushing into an open glowing side enters the box!',
  'In Puzzle 2, push the crate straight against the braced Amber Box’s open left edge to slide the crate inside, then walk right in after it.',
  'In Puzzle 3, push the Amber Box left against the wall, enter from its right opening, loop around the top of the inner room to get behind the crate, and push it right—straight out into the main room!',
];

function cloneState(s: ParaboxState): ParaboxState {
  return {
    player: { ...s.player },
    boxB: { ...s.boxB },
    crates: s.crates.map((c) => ({ ...c })),
  };
}

function getEntryForDir(
  dx: number,
  dy: number,
  open: ParaboxPuzzle['boxOpen']
): Pos | null {
  if (dx === 1 && open.left) return { x: 0, y: 2 };
  if (dx === -1 && open.right) return { x: 4, y: 2 };
  if (dy === 1 && open.top) return { x: 2, y: 0 };
  if (dy === -1 && open.bottom) return { x: 2, y: 4 };
  return null;
}

function isExitAllowed(
  x: number,
  y: number,
  dx: number,
  dy: number,
  open: ParaboxPuzzle['boxOpen']
): boolean {
  if (x === 0 && y === 2 && dx === -1 && open.left) return true;
  if (x === 4 && y === 2 && dx === 1 && open.right) return true;
  if (x === 2 && y === 0 && dy === -1 && open.top) return true;
  if (x === 2 && y === 4 && dy === 1 && open.bottom) return true;
  return false;
}

/**
 * Pure recursive Parabox push solver.
 * Returns { moved, nextState, transition } if legal; otherwise null.
 */
export function attemptParaboxMove(
  puzzle: ParaboxPuzzle,
  state: ParaboxState,
  dx: number,
  dy: number
): { nextState: ParaboxState; enteredOrExited: boolean } | null {
  const next = cloneState(state);
  const mainWallSet = new Set(puzzle.mainWalls);
  const boxWallSet = new Set(puzzle.boxWalls);
  let enteredOrExited = false;

  const isWall = (room: RoomId, x: number, y: number) =>
    room === 'main' ? mainWallSet.has(`${x},${y}`) : boxWallSet.has(`${x},${y}`);

  const inBounds = (room: RoomId, x: number, y: number) => {
    const cols = room === 'main' ? puzzle.mainCols : 5;
    const rows = room === 'main' ? puzzle.mainRows : 5;
    return x >= 0 && y >= 0 && x < cols && y < rows;
  };

  const findCrate = (room: RoomId, x: number, y: number) =>
    next.crates.find((c) => c.room === room && c.x === x && c.y === y);

  const isBoxBAt = (room: RoomId, x: number, y: number) =>
    room === 'main' && next.boxB.x === x && next.boxB.y === y;

  // Move any entity (crate or boxB or player) starting at (room, x, y) by (dx, dy)
  const tryPushEntity = (
    entityType: 'player' | 'crate' | 'boxB',
    entityId: string,
    room: RoomId,
    x: number,
    y: number,
    depth: number
  ): boolean => {
    if (depth > 8) return false;
    const nx = x + dx;
    const ny = y + dy;

    // 1. Exiting boxB back to main room
    if (room === 'boxB' && !inBounds('boxB', nx, ny)) {
      if (!isExitAllowed(x, y, dx, dy, puzzle.boxOpen)) return false;
      const outX = next.boxB.x + dx;
      const outY = next.boxB.y + dy;
      if (!inBounds('main', outX, outY) || isWall('main', outX, outY)) return false;

      const blockerCrate = findCrate('main', outX, outY);
      if (blockerCrate) {
        if (!tryPushEntity('crate', blockerCrate.id, 'main', outX, outY, depth + 1)) {
          return false;
        }
      }
      // Place entity in main room
      enteredOrExited = true;
      if (entityType === 'player') {
        next.player = { room: 'main', x: outX, y: outY };
      } else if (entityType === 'crate') {
        const c = next.crates.find((it) => it.id === entityId)!;
        c.room = 'main';
        c.x = outX;
        c.y = outY;
      }
      return true;
    }

    // 2. Normal bounds & wall check
    if (!inBounds(room, nx, ny) || isWall(room, nx, ny)) return false;

    // 3. Hitting boxB in main room
    if (isBoxBAt(room, nx, ny)) {
      // First try sliding boxB itself
      const snapshot = cloneState(next);
      if (tryPushEntity('boxB', 'boxB', 'main', nx, ny, depth + 1)) {
        if (entityType === 'player') {
          next.player = { room, x: nx, y: ny };
        } else if (entityType === 'crate') {
          const c = next.crates.find((it) => it.id === entityId)!;
          c.room = room;
          c.x = nx;
          c.y = ny;
        }
        return true;
      }
      // Restore snapshot in case sliding failed
      next.player = snapshot.player;
      next.boxB = snapshot.boxB;
      next.crates = snapshot.crates;

      // BoxB is braced! Check if we can ENTER boxB through its open doorway
      const entry = getEntryForDir(dx, dy, puzzle.boxOpen);
      if (!entry || isWall('boxB', entry.x, entry.y)) return false;

      const innerBlocker = findCrate('boxB', entry.x, entry.y);
      if (innerBlocker) {
        if (!tryPushEntity('crate', innerBlocker.id, 'boxB', entry.x, entry.y, depth + 1)) {
          return false;
        }
      }

      enteredOrExited = true;
      if (entityType === 'player') {
        next.player = { room: 'boxB', x: entry.x, y: entry.y };
      } else if (entityType === 'crate') {
        const c = next.crates.find((it) => it.id === entityId)!;
        c.room = 'boxB';
        c.x = entry.x;
        c.y = entry.y;
      }
      return true;
    }

    // 4. Hitting a Crate
    const blockerCrate = findCrate(room, nx, ny);
    if (blockerCrate) {
      if (!tryPushEntity('crate', blockerCrate.id, room, nx, ny, depth + 1)) {
        return false;
      }
    }

    // 5. Commit move
    if (entityType === 'player') {
      next.player = { room, x: nx, y: ny };
    } else if (entityType === 'boxB') {
      next.boxB = { x: nx, y: ny };
    } else if (entityType === 'crate') {
      const c = next.crates.find((it) => it.id === entityId)!;
      c.room = room;
      c.x = nx;
      c.y = ny;
    }
    return true;
  };

  const ok = tryPushEntity(
    'player',
    'player',
    next.player.room,
    next.player.x,
    next.player.y,
    0
  );
  return ok ? { nextState: next, enteredOrExited } : null;
}

function checkSolved(puzzle: ParaboxPuzzle, state: ParaboxState): boolean {
  const playerOnGoal =
    state.player.room === puzzle.playerGoal.room &&
    state.player.x === puzzle.playerGoal.x &&
    state.player.y === puzzle.playerGoal.y;

  const allBoxGoalsFilled = puzzle.boxGoals.every((g) =>
    state.crates.some((c) => c.room === g.room && c.x === g.x && c.y === g.y)
  );

  return playerOnGoal && allBoxGoalsFilled;
}

/** Live Miniature Renderer of Box B shown INSIDE the Box B tile! */
function MiniBoxPreview({
  puzzle,
  state,
}: {
  puzzle: ParaboxPuzzle;
  state: ParaboxState;
}) {
  const wallSet = new Set(puzzle.boxWalls);
  return (
    <div className="w-full h-full p-1 bg-amber-950/80 rounded-[10px] border-2 border-amber-400 shadow-[0_0_16px_rgba(251,191,36,0.45)] relative">
      {/* Glowing Doorway Markers */}
      {puzzle.boxOpen.left && (
        <div className="absolute -left-1 top-1/2 -translate-y-1/2 w-1.5 h-4 bg-cyan-300 rounded-full shadow-[0_0_8px_rgba(34,211,238,0.9)]" />
      )}
      {puzzle.boxOpen.right && (
        <div className="absolute -right-1 top-1/2 -translate-y-1/2 w-1.5 h-4 bg-cyan-300 rounded-full shadow-[0_0_8px_rgba(34,211,238,0.9)]" />
      )}
      <div className="grid grid-cols-5 grid-rows-5 gap-[1px] w-full h-full">
        {Array.from({ length: 5 }).map((_, y) =>
          Array.from({ length: 5 }).map((__, x) => {
            const isW = wallSet.has(`${x},${y}`);
            const hasCrate = state.crates.some(
              (c) => c.room === 'boxB' && c.x === x && c.y === y
            );
            const hasGoal = puzzle.boxGoals.some(
              (g) => g.room === 'boxB' && g.x === x && g.y === y
            );
            const hasPlayer =
              state.player.room === 'boxB' &&
              state.player.x === x &&
              state.player.y === y;
            let bg = 'bg-slate-950/90';
            if (isW) bg = 'bg-amber-600/75';
            if (hasGoal) bg = 'bg-emerald-500/50';
            if (hasCrate) bg = 'bg-cyan-400';
            if (hasPlayer) bg = 'bg-rose-400';
            return <div key={`${x},${y}`} className={`rounded-[1px] ${bg}`} />;
          })
        )}
      </div>
    </div>
  );
}

export function Level3LoopFactory({
  incrementAttempt,
  completeLevel,
  resetSignal,
}: Level3Props) {
  const { lang, t } = useLanguage();
  const [puzzleIdx, setPuzzleIdx] = useState(0);
  const puzzle = PARABOX_PUZZLES[puzzleIdx];

  const [state, setState] = useState<ParaboxState>(() => cloneState(puzzle.initial));
  const [history, setHistory] = useState<ParaboxState[]>([]);
  const [totalMoves, setTotalMoves] = useState(0);
  const [zoomPulse, setZoomPulse] = useState(false);
  const [clearedBanner, setClearedBanner] = useState(false);
  const [finishedAll, setFinishedAll] = useState(false);

  const resetPuzzle = useCallback((idx: number) => {
    setState(cloneState(PARABOX_PUZZLES[idx].initial));
    setHistory([]);
    setClearedBanner(false);
  }, []);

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
  }, [history, clearedBanner]);

  const handleMove = useCallback(
    (dx: number, dy: number) => {
      if (clearedBanner || finishedAll) return;
      const result = attemptParaboxMove(puzzle, state, dx, dy);
      if (!result) {
        soundFx.error();
        return;
      }

      if (result.enteredOrExited) {
        soundFx.collect();
        setZoomPulse(true);
        window.setTimeout(() => setZoomPulse(false), 260);
      } else {
        soundFx.step();
      }

      setHistory((h) => [...h, state]);
      setState(result.nextState);
      const nextMoves = totalMoves + 1;
      setTotalMoves(nextMoves);

      if (checkSolved(puzzle, result.nextState)) {
        soundFx.collect();
        setClearedBanner(true);
        if (puzzleIdx < PARABOX_PUZZLES.length - 1) {
          window.setTimeout(() => {
            const nextIdx = puzzleIdx + 1;
            setPuzzleIdx(nextIdx);
            resetPuzzle(nextIdx);
          }, 900);
        } else {
          setFinishedAll(true);
          const totalPar = PARABOX_PUZZLES.reduce((s, p) => s + p.parMoves, 0);
          const eff = Math.min(1, Math.max(0.45, totalPar / Math.max(totalPar, nextMoves)));
          void completeLevel({
            efficiencyRatio: eff,
            perfectBonusEarned: nextMoves <= totalPar + 8,
            bonusCompleted: true,
            solutionProof: {
              verified: true,
              puzzlesCleared: 3,
              totalMoves: nextMoves,
            },
          });
        }
      }
    },
    [clearedBanner, finishedAll, puzzle, state, totalMoves, puzzleIdx, completeLevel, resetPuzzle]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        e.preventDefault();
        handleMove(0, -1);
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        e.preventDefault();
        handleMove(0, 1);
      } else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        handleMove(-1, 0);
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        handleMove(1, 0);
      } else if (e.key === 'z' || e.key === 'Z') {
        e.preventDefault();
        handleUndo();
      } else if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        soundFx.click();
        incrementAttempt();
        resetPuzzle(puzzleIdx);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleMove, handleUndo, incrementAttempt, resetPuzzle, puzzleIdx]);

  const activeRoom = state.player.room;
  const cols = activeRoom === 'main' ? puzzle.mainCols : 5;
  const rows = activeRoom === 'main' ? puzzle.mainRows : 5;
  const wallSet = new Set(activeRoom === 'main' ? puzzle.mainWalls : puzzle.boxWalls);

  const filledGoals = puzzle.boxGoals.filter((g) =>
    state.crates.some((c) => c.room === g.room && c.x === g.x && c.y === g.y)
  ).length;

  return (
    <div className="space-y-5">
      {/* Puzzle Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {PARABOX_PUZZLES.map((p, idx) => {
            const done = idx < puzzleIdx || (idx === puzzleIdx && clearedBanner);
            const active = idx === puzzleIdx;
            return (
              <div
                key={p.id}
                className={`px-3.5 py-2 rounded-xl border text-xs font-semibold flex items-center gap-2 ${
                  done
                    ? 'bg-emerald-950/35 border-emerald-500/45 text-emerald-200'
                    : active
                      ? 'bg-amber-500/15 border-amber-400 text-amber-200'
                      : 'bg-[#0d1426] border-slate-800 text-slate-500'
                }`}
              >
                {done && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />}
                <span>{lang === 'fa' ? p.titleFa : p.titleEn}</span>
              </div>
            );
          })}
        </div>

        <div className="flex items-center gap-4 text-xs font-mono">
          <span className="text-amber-300 font-semibold inline-flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5" />
            {activeRoom === 'main'
              ? 'World: Main Room'
              : 'World: Main Room > Inside Amber Box'}
          </span>
          <span className="text-slate-400">
            Crate Goals:{' '}
            <strong className="text-emerald-300">
              {filledGoals}/{puzzle.boxGoals.length}
            </strong>
          </span>
        </div>
      </div>

      {/* Main Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div
          className={`lg:col-span-8 rounded-2xl border p-6 flex flex-col items-center justify-between gap-5 transition-all duration-200 ${
            activeRoom === 'boxB'
              ? 'bg-[#1a1408] border-amber-400/70 shadow-[0_0_35px_rgba(251,191,36,0.12)]'
              : 'bg-[#0d1426] border-slate-800'
          } ${zoomPulse ? 'scale-[1.015]' : ''}`}
        >
          <p className="w-full text-xs sm:text-sm text-slate-300 leading-relaxed">
            {lang === 'fa' ? puzzle.briefFa : puzzle.briefEn}
          </p>

          {/* Active Parabox Grid */}
          <div
            className={`grid gap-2 p-4 rounded-2xl border-2 transition-colors ${
              activeRoom === 'boxB'
                ? 'bg-[#110d05] border-amber-400/80'
                : 'bg-[#070b15] border-slate-800'
            }`}
            style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
          >
            {Array.from({ length: rows }).map((_, y) =>
              Array.from({ length: cols }).map((__, x) => {
                const isW = wallSet.has(`${x},${y}`);
                const isPlayer =
                  state.player.room === activeRoom &&
                  state.player.x === x &&
                  state.player.y === y;
                const isBoxB =
                  activeRoom === 'main' && state.boxB.x === x && state.boxB.y === y;
                const crate = state.crates.find(
                  (c) => c.room === activeRoom && c.x === x && c.y === y
                );
                const isBoxGoal = puzzle.boxGoals.some(
                  (g) => g.room === activeRoom && g.x === x && g.y === y
                );
                const isPlayerGoal =
                  puzzle.playerGoal.room === activeRoom &&
                  puzzle.playerGoal.x === x &&
                  puzzle.playerGoal.y === y;

                const isDoorwayEdge =
                  activeRoom === 'boxB' &&
                  ((x === 0 && y === 2 && puzzle.boxOpen.left) ||
                    (x === 4 && y === 2 && puzzle.boxOpen.right));

                return (
                  <div
                    key={`${x},${y}`}
                    className={`w-12 h-12 sm:w-16 sm:h-16 rounded-xl flex items-center justify-center relative transition-all ${
                      isW
                        ? activeRoom === 'boxB'
                          ? 'bg-amber-900/55 border border-amber-700/70'
                          : 'bg-slate-800/90 border border-slate-700/80'
                        : isDoorwayEdge
                          ? 'bg-cyan-500/15 border-2 border-dashed border-cyan-400/70'
                          : 'bg-slate-950/90 border border-slate-800/80'
                    }`}
                  >
                    {/* Square Box Goal Marker */}
                    {isBoxGoal && (
                      <div className="absolute inset-2 rounded-lg border-2 border-dashed border-emerald-400/80 pointer-events-none" />
                    )}

                    {/* Circle Player Goal Marker */}
                    {isPlayerGoal && (
                      <div className="absolute w-7 h-7 rounded-full border-2 border-dashed border-rose-400 pointer-events-none" />
                    )}

                    {/* Doorway Exit Arrow Cue */}
                    {isDoorwayEdge && !isPlayer && !crate && (
                      <span className="text-[10px] font-mono text-cyan-300 font-bold">
                        {x === 0 ? '← OUT' : 'OUT →'}
                      </span>
                    )}

                    {/* Recursive Portal Box B (showing live interior!) */}
                    {isBoxB && <MiniBoxPreview puzzle={puzzle} state={state} />}

                    {/* Pushable Crate */}
                    {crate && (
                      <div
                        className={`w-10 h-10 sm:w-12 sm:h-12 rounded-xl border-2 flex items-center justify-center transition-all ${
                          isBoxGoal
                            ? 'bg-emerald-500/35 border-emerald-300 text-emerald-200 shadow-[0_0_18px_rgba(52,211,153,0.65)]'
                            : 'bg-cyan-500/25 border-cyan-400 text-cyan-200'
                        }`}
                      >
                        <Box className="w-5 h-5" />
                      </div>
                    )}

                    {/* Player Character */}
                    {isPlayer && (
                      <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl bg-rose-400 border-2 border-white shadow-[0_0_20px_rgba(251,113,133,0.85)] flex items-center justify-center gap-1.5">
                        <div className="w-1.5 h-1.5 rounded-full bg-slate-950" />
                        <div className="w-1.5 h-1.5 rounded-full bg-slate-950" />
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>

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
                    onClick={() => handleMove(d[0], d[1])}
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
                  incrementAttempt();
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

        {/* Right: Recursive Box Status & Legend */}
        <div className="lg:col-span-4 bg-[#0d1426] border border-slate-800 rounded-2xl p-6 flex flex-col justify-between gap-5">
          <div className="space-y-4">
            <h2 className="text-base font-bold font-display text-white">
              {lang === 'fa' ? 'نمای زنده جعبه بازگشتی' : 'Live Recursive Inspector'}
            </h2>

            {/* Show the OTHER room live as a compact radar! */}
            <div className="p-4 rounded-xl bg-[#080d1a] border border-slate-800 space-y-2.5">
              <p className="text-xs font-mono text-amber-300">
                {activeRoom === 'main'
                  ? 'Inside Amber Box (Live Preview)'
                  : 'Outer Main Room (Live Preview)'}
              </p>
              <div className="w-36 h-36 mx-auto">
                {activeRoom === 'main' ? (
                  <MiniBoxPreview puzzle={puzzle} state={state} />
                ) : (
                  <div
                    className="grid gap-1 w-full h-full p-2 rounded-xl bg-slate-950 border border-slate-700"
                    style={{
                      gridTemplateColumns: `repeat(${puzzle.mainCols}, minmax(0, 1fr))`,
                    }}
                  >
                    {Array.from({ length: puzzle.mainRows }).map((_, y) =>
                      Array.from({ length: puzzle.mainCols }).map((__, x) => {
                        const isW = puzzle.mainWalls.includes(`${x},${y}`);
                        const isB = state.boxB.x === x && state.boxB.y === y;
                        const hasC = state.crates.some(
                          (c) => c.room === 'main' && c.x === x && c.y === y
                        );
                        const hasPG =
                          puzzle.playerGoal.room === 'main' &&
                          puzzle.playerGoal.x === x &&
                          puzzle.playerGoal.y === y;
                        const hasBG = puzzle.boxGoals.some(
                          (g) => g.room === 'main' && g.x === x && g.y === y
                        );
                        let bg = 'bg-slate-900';
                        if (isW) bg = 'bg-slate-700';
                        if (hasBG) bg = 'bg-emerald-500/45';
                        if (hasPG) bg = 'bg-rose-500/45';
                        if (hasC) bg = 'bg-cyan-400';
                        if (isB) bg = 'bg-amber-400';
                        return <div key={`${x},${y}`} className={`rounded-sm ${bg}`} />;
                      })
                    )}
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-2 text-xs text-slate-300">
              <div className="flex items-center gap-2.5">
                <span className="w-4 h-4 rounded border-2 border-dashed border-emerald-400 inline-block shrink-0" />
                <span>
                  {lang === 'fa' ? 'هدف مکعب (مکعب آبی را اینجا بگذار)' : 'Crate Goal (push cyan crate here)'}
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                <span className="w-4 h-4 rounded-full border-2 border-dashed border-rose-400 inline-block shrink-0" />
                <span>
                  {lang === 'fa' ? 'هدف بازیکن (در پایان اینجا بایست)' : 'Player Goal (finish here once crates are placed)'}
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                <span className="w-4 h-4 rounded border-2 border-amber-400 bg-amber-950 inline-block shrink-0" />
                <span>
                  {lang === 'fa'
                    ? 'جعبه پورتال: به دیوار تکیه بده تا وارد درگاه آبی‌اش شوی!'
                    : 'Portal Box: brace against a wall to enter its cyan doorway!'}
                </span>
              </div>
            </div>
          </div>

          <p className="text-xs text-slate-500">{t.controlsHint}</p>
        </div>
      </div>
    </div>
  );
}
