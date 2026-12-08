import { useCallback, useEffect, useRef, useState } from 'react';
import { Bug, CheckCircle2, Play, RotateCcw, Sparkles, Star } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import { soundFx } from '../../services/soundFx';

interface Level6Props {
  incrementAttempt: () => void;
  completeLevel: (params: {
    efficiencyRatio: number;
    perfectBonusEarned: boolean;
    bonusCompleted: boolean;
    solutionProof: Record<string, unknown> & { verified: true };
  }) => Promise<void>;
  resetSignal: number;
}

type TileColor = 'none' | 'amber' | 'violet' | 'green';
type Dir = 'up' | 'down' | 'left' | 'right';

interface EditableToken {
  id: string;
  options: string[];
  initial: string;
}

interface DebugGridPuzzle {
  id: number;
  titleEn: string;
  titleFa: string;
  briefEn: string;
  briefFa: string;
  cols: number;
  rows: number;
  start: { x: number; y: number };
  star: { x: number; y: number };
  goal: { x: number; y: number };
  walls: string[];
  tiles: Record<string, TileColor>;
  tokens: Record<string, EditableToken>;
  simulate: (vals: Record<string, string>) => {
    path: { x: number; y: number }[];
    crashed: boolean;
    gotStar: boolean;
    reachedGoal: boolean;
    reasonEn: string;
    reasonFa: string;
  };
}

const DELTA: Record<Dir, { dx: number; dy: number }> = {
  up: { dx: 0, dy: -1 },
  down: { dx: 0, dy: 1 },
  left: { dx: -1, dy: 0 },
  right: { dx: 1, dy: 0 },
};

function stepGrid(
  cols: number,
  rows: number,
  walls: string[],
  cur: { x: number; y: number },
  dir: Dir
): { next: { x: number; y: number }; crashed: boolean } {
  const nx = cur.x + DELTA[dir].dx;
  const ny = cur.y + DELTA[dir].dy;
  if (nx < 0 || ny < 0 || nx >= cols || ny >= rows || walls.includes(`${nx},${ny}`)) {
    return { next: cur, crashed: true };
  }
  return { next: { x: nx, y: ny }, crashed: false };
}

const DEBUG_PUZZLES: DebugGridPuzzle[] = [
  {
    id: 1,
    titleEn: '1. Off-by-One & Wrong Turn',
    titleFa: '۱. خطای شمارنده و جهت اشتباه',
    briefEn:
      'Run the script to see Little Dot crash! Click the two glowing code tokens to fix the repeat count and turn direction so Dot grabs the Star and reaches the Green Goal.',
    briefFa:
      'برنامه را اجرا کن تا ببینی نقطه کوچک کجا خطا می‌خورد! روی دو بخش روشن‌شده در کد کلیک کن تا تعداد تکرار و جهت حرکت اصلاح شوند.',
    cols: 5,
    rows: 4,
    start: { x: 0, y: 1 },
    star: { x: 3, y: 1 },
    goal: { x: 3, y: 3 },
    walls: ['2,0', '2,2', '4,1'],
    tiles: { '3,3': 'green' },
    tokens: {
      count: { id: 'count', options: ['2', '3', '4'], initial: '2' },
      dir2: { id: 'dir2', options: ['up', 'down', 'left'], initial: 'up' },
    },
    simulate: (vals) => {
      const walls = ['2,0', '2,2', '4,1'];
      let cur = { x: 0, y: 1 };
      const path = [{ ...cur }];
      let crashed = false;
      let gotStar = false;

      const count = Number(vals.count);
      const dir2 = vals.dir2 as Dir;

      for (let i = 0; i < count; i++) {
        const res = stepGrid(5, 4, walls, cur, 'right');
        if (res.crashed) {
          crashed = true;
          break;
        }
        cur = res.next;
        path.push({ ...cur });
        if (cur.x === 3 && cur.y === 1) gotStar = true;
      }

      if (!crashed) {
        for (let i = 0; i < 2; i++) {
          const res = stepGrid(5, 4, walls, cur, dir2);
          if (res.crashed) {
            crashed = true;
            break;
          }
          cur = res.next;
          path.push({ ...cur });
          if (cur.x === 3 && cur.y === 1) gotStar = true;
        }
      }

      const reachedGoal = !crashed && cur.x === 3 && cur.y === 3;
      return {
        path,
        crashed,
        gotStar,
        reachedGoal,
        reasonEn: crashed
          ? 'Bug triggered: Dot collided with a wall or boundary!'
          : !gotStar
            ? 'Dot missed the Amber Star!'
            : !reachedGoal
              ? 'Dot stopped before the Green Goal!'
              : 'All bugs patched!',
        reasonFa: crashed
          ? 'خطا: نقطه کوچک به دیوار یا لبه برخورد کرد!'
          : !gotStar
            ? 'نقطه کوچک ستاره را برنداشت!'
            : !reachedGoal
              ? 'نقطه کوچک به هدف سبز نرسید!'
              : 'همه خطاها برطرف شد!',
      };
    },
  },
  {
    id: 2,
    titleEn: '2. Broken Color Branch',
    titleFa: '۲. شرط رنگی خراب',
    briefEn:
      'Little Dot is checking the wrong tile color and moving the wrong direction inside the if-branch. Patch both tokens and hit Run!',
    briefFa:
      'نقطه کوچک رنگ اشتباهی را بررسی می‌کند و در جهت اشتباه حرکت می‌کند. هر دو بخش کد را اصلاح کن و اجرا بزن!',
    cols: 5,
    rows: 4,
    start: { x: 0, y: 0 },
    star: { x: 2, y: 2 },
    goal: { x: 4, y: 2 },
    walls: ['3,0', '3,1'],
    tiles: { '2,0': 'amber', '2,1': 'amber', '4,2': 'green' },
    tokens: {
      colorCheck: { id: 'colorCheck', options: ['violet', 'amber'], initial: 'violet' },
      branchDir: { id: 'branchDir', options: ['up', 'down', 'left'], initial: 'up' },
    },
    simulate: (vals) => {
      const walls = ['3,0', '3,1'];
      const tiles: Record<string, TileColor> = { '2,0': 'amber', '2,1': 'amber', '4,2': 'green' };
      let cur = { x: 0, y: 0 };
      const path = [{ ...cur }];
      let crashed = false;
      let gotStar = false;

      for (let i = 0; i < 6; i++) {
        const tile = tiles[`${cur.x},${cur.y}`] ?? 'none';
        const dir: Dir = tile === vals.colorCheck ? (vals.branchDir as Dir) : 'right';
        const res = stepGrid(5, 4, walls, cur, dir);
        if (res.crashed) {
          crashed = true;
          break;
        }
        cur = res.next;
        path.push({ ...cur });
        if (cur.x === 2 && cur.y === 2) gotStar = true;
      }

      const reachedGoal = !crashed && cur.x === 4 && cur.y === 2;
      return {
        path,
        crashed,
        gotStar,
        reachedGoal,
        reasonEn: crashed
          ? 'Bug triggered: Dot ran into a barrier because the if-branch never fired properly!'
          : !gotStar || !reachedGoal
            ? 'Dot did not collect the Star and reach Green Goal.'
            : 'Condition repaired!',
        reasonFa: crashed
          ? 'خطا: شرط رنگی درست عمل نکرد و نقطه کوچک به مانع برخورد کرد!'
          : !gotStar || !reachedGoal
            ? 'نقطه کوچک هم ستاره و هم هدف سبز را کامل نکرد.'
            : 'شرط رنگی اصلاح شد!',
      };
    },
  },
  {
    id: 3,
    titleEn: '3. Trapped While Loop',
    titleFa: '۳. حلقه While گرفتار',
    briefEn:
      'This while(tile != green) loop crashes because both the violet and amber branches steer the wrong way. Fix both directions!',
    briefFa:
      'این حلقه while به دلیل جهت اشتباه در شاخه‌های بنفش و کهربایی گیر می‌افتد. هر دو جهت را اصلاح کن!',
    cols: 5,
    rows: 4,
    start: { x: 0, y: 3 },
    star: { x: 3, y: 2 },
    goal: { x: 3, y: 3 },
    walls: ['2,2', '2,3'],
    tiles: {
      '1,3': 'violet',
      '1,2': 'violet',
      '3,1': 'amber',
      '3,2': 'amber',
      '3,3': 'green',
    },
    tokens: {
      violetDir: { id: 'violetDir', options: ['down', 'up', 'left'], initial: 'down' },
      amberDir: { id: 'amberDir', options: ['left', 'down', 'up'], initial: 'left' },
    },
    simulate: (vals) => {
      const walls = ['2,2', '2,3'];
      const tiles: Record<string, TileColor> = {
        '1,3': 'violet',
        '1,2': 'violet',
        '3,1': 'amber',
        '3,2': 'amber',
        '3,3': 'green',
      };
      let cur = { x: 0, y: 3 };
      const path = [{ ...cur }];
      let crashed = false;
      let gotStar = false;

      for (let guard = 0; guard < 14; guard++) {
        const tile = tiles[`${cur.x},${cur.y}`] ?? 'none';
        if (tile === 'green') break;
        const dir: Dir =
          tile === 'violet'
            ? (vals.violetDir as Dir)
            : tile === 'amber'
              ? (vals.amberDir as Dir)
              : 'right';
        const res = stepGrid(5, 4, walls, cur, dir);
        if (res.crashed) {
          crashed = true;
          break;
        }
        cur = res.next;
        path.push({ ...cur });
        if (cur.x === 3 && cur.y === 2) gotStar = true;
      }

      const reachedGoal = !crashed && cur.x === 3 && cur.y === 3;
      return {
        path,
        crashed,
        gotStar,
        reachedGoal,
        reasonEn: crashed
          ? 'Bug triggered: The while loop steered into a wall or border!'
          : !gotStar || !reachedGoal
            ? 'Loop timed out before grabbing the Star and landing on Green!'
            : 'While loop debugged!',
        reasonFa: crashed
          ? 'خطا: حلقه while نقطه کوچک را به دیوار هدایت کرد!'
          : !gotStar || !reachedGoal
            ? 'حلقه قبل از رسیدن به ستاره و هدف سبز متوقف شد!'
            : 'حلقه while با موفقیت اصلاح شد!',
      };
    },
  },
];

export const LEVEL6_HINTS = [
  'Bug 1: Click [2] to change it to repeat(3), and click [up] to change it to down().',
  'Bug 2: Click [violet] to change it to amber, and click [up] to change it to down().',
  'Bug 3: Violet tiles need up() to climb over the wall, and Amber tiles need down() to descend through the Star to Green.',
];

export function Level6PatternMatrix({
  incrementAttempt,
  completeLevel,
  resetSignal,
}: Level6Props) {
  const { lang, t } = useLanguage();
  const [puzzleIdx, setPuzzleIdx] = useState(0);
  const puzzle = DEBUG_PUZZLES[puzzleIdx];

  const getInitialTokens = (idx: number) => {
    const out: Record<string, string> = {};
    Object.values(DEBUG_PUZZLES[idx].tokens).forEach((tk) => {
      out[tk.id] = tk.initial;
    });
    return out;
  };

  const [tokenVals, setTokenVals] = useState<Record<string, string>>(() => getInitialTokens(0));
  const [pos, setPos] = useState(puzzle.start);
  const [starCollected, setStarCollected] = useState(false);
  const [crashed, setCrashed] = useState(false);
  const [running, setRunning] = useState(false);
  const [runsCount, setRunsCount] = useState(0);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [clearedBanner, setClearedBanner] = useState(false);

  const timersRef = useRef<number[]>([]);
  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  const loadPuzzle = useCallback(
    (idx: number) => {
      clearTimers();
      setRunning(false);
      setTokenVals(getInitialTokens(idx));
      setPos(DEBUG_PUZZLES[idx].start);
      setStarCollected(false);
      setCrashed(false);
      setFeedback(null);
      setClearedBanner(false);
    },
    [clearTimers]
  );

  useEffect(() => {
    setPuzzleIdx(0);
    setRunsCount(0);
    loadPuzzle(0);
    return clearTimers;
  }, [resetSignal, loadPuzzle, clearTimers]);

  const cycleToken = (tokenId: string) => {
    if (running || clearedBanner) return;
    soundFx.click();
    const def = puzzle.tokens[tokenId];
    if (!def) return;
    const curVal = tokenVals[tokenId];
    const nextVal = def.options[(def.options.indexOf(curVal) + 1) % def.options.length];
    setTokenVals((prev) => ({ ...prev, [tokenId]: nextVal }));
    setFeedback(null);
    setCrashed(false);
  };

  const handleRun = () => {
    if (running || clearedBanner) return;
    clearTimers();
    incrementAttempt();
    const nextRuns = runsCount + 1;
    setRunsCount(nextRuns);
    setRunning(true);
    setPos(puzzle.start);
    setStarCollected(false);
    setCrashed(false);
    setFeedback(null);

    const sim = puzzle.simulate(tokenVals);

    sim.path.forEach((pt, idx) => {
      const id = window.setTimeout(() => {
        setPos(pt);
        if (pt.x === puzzle.star.x && pt.y === puzzle.star.y) {
          setStarCollected(true);
          soundFx.collect();
        } else if (idx > 0) {
          soundFx.step();
        }
      }, idx * 210);
      timersRef.current.push(id);
    });

    const endId = window.setTimeout(() => {
      setRunning(false);
      if (sim.reachedGoal && sim.gotStar && !sim.crashed) {
        soundFx.collect();
        setClearedBanner(true);
        setFeedback(lang === 'fa' ? sim.reasonFa : sim.reasonEn);

        if (puzzleIdx < DEBUG_PUZZLES.length - 1) {
          const nextId = window.setTimeout(() => {
            const nextIdx = puzzleIdx + 1;
            setPuzzleIdx(nextIdx);
            loadPuzzle(nextIdx);
          }, 900);
          timersRef.current.push(nextId);
        } else {
          const eff = Math.min(1, Math.max(0.45, 5 / Math.max(5, nextRuns)));
          void completeLevel({
            efficiencyRatio: eff,
            perfectBonusEarned: nextRuns <= 6,
            bonusCompleted: true,
            solutionProof: {
              verified: true,
              bugsFixed: 3,
              runsCount: nextRuns,
            },
          });
        }
      } else {
        soundFx.error();
        setCrashed(sim.crashed);
        setFeedback(lang === 'fa' ? sim.reasonFa : sim.reasonEn);
      }
    }, sim.path.length * 210 + 120);
    timersRef.current.push(endId);
  };

  const TokenButton = ({ id, suffix = '' }: { id: string; suffix?: string }) => (
    <button
      type="button"
      onClick={() => cycleToken(id)}
      disabled={running}
      className="px-2 py-0.5 mx-0.5 rounded-md bg-amber-400/20 hover:bg-amber-400/35 border border-amber-400 text-amber-200 font-bold transition-colors cursor-pointer"
    >
      {tokenVals[id]}
      {suffix}
    </button>
  );

  return (
    <div className="space-y-5">
      {/* Puzzle Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {DEBUG_PUZZLES.map((p, idx) => {
            const done = idx < puzzleIdx || (idx === puzzleIdx && clearedBanner);
            const active = idx === puzzleIdx;
            return (
              <div
                key={p.id}
                className={`px-3.5 py-2 rounded-xl border text-xs font-semibold flex items-center gap-2 ${
                  done
                    ? 'bg-emerald-950/35 border-emerald-500/45 text-emerald-200'
                    : active
                      ? 'bg-emerald-500/15 border-emerald-400 text-emerald-200'
                      : 'bg-[#0d1426] border-slate-800 text-slate-500'
                }`}
              >
                {done && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />}
                <span>{lang === 'fa' ? p.titleFa : p.titleEn}</span>
              </div>
            );
          })}
        </div>
        <span className="text-xs font-mono text-slate-400">Runs: {runsCount}</span>
      </div>

      {/* Main Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left: Live Execution Grid */}
        <div
          className={`lg:col-span-6 bg-[#0d1426] border rounded-2xl p-6 flex flex-col items-center justify-between gap-5 ${
            crashed ? 'border-rose-500/70' : 'border-slate-800'
          }`}
        >
          <p className="w-full text-xs sm:text-sm text-slate-300 leading-relaxed">
            {lang === 'fa' ? puzzle.briefFa : puzzle.briefEn}
          </p>

          <div
            className="grid gap-2.5 p-4 rounded-2xl bg-[#070b15] border border-slate-800"
            style={{ gridTemplateColumns: `repeat(${puzzle.cols}, minmax(0, 1fr))` }}
          >
            {Array.from({ length: puzzle.rows }).map((_, y) =>
              Array.from({ length: puzzle.cols }).map((__, x) => {
                const key = `${x},${y}`;
                const isWall = puzzle.walls.includes(key);
                const color = puzzle.tiles[key] ?? 'none';
                const isBot = pos.x === x && pos.y === y;
                const isStar = puzzle.star.x === x && puzzle.star.y === y && !starCollected;
                const isGoal = puzzle.goal.x === x && puzzle.goal.y === y;

                let tileBg = 'bg-slate-900/90 border-slate-800';
                if (isWall) tileBg = 'bg-slate-800 border-slate-700';
                else if (color === 'amber') tileBg = 'bg-amber-500/25 border-amber-400/70';
                else if (color === 'violet') tileBg = 'bg-violet-500/25 border-violet-400/70';
                else if (color === 'green') tileBg = 'bg-emerald-500/25 border-emerald-400/80';

                return (
                  <div
                    key={key}
                    className={`w-12 h-12 sm:w-14 sm:h-14 rounded-xl border-2 flex items-center justify-center relative ${tileBg}`}
                  >
                    {isWall && <div className="w-6 h-6 rounded bg-slate-700" />}
                    {isStar && !isBot && (
                      <Sparkles className="w-5 h-5 text-amber-300 fill-amber-300/30" />
                    )}
                    {isGoal && !isBot && (
                      <Star className="w-5 h-5 text-emerald-300 fill-emerald-300/30" />
                    )}
                    {isBot && (
                      <div
                        className={`w-8 h-8 rounded-full flex items-center justify-center ${
                          crashed
                            ? 'bg-rose-400 shadow-[0_0_18px_rgba(251,113,133,0.9)]'
                            : 'bg-cyan-400 shadow-[0_0_20px_rgba(34,211,238,0.85)]'
                        }`}
                      >
                        <div className="w-3 h-3 rounded-full bg-white" />
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>

          {feedback && (
            <div
              className={`w-full p-3 rounded-xl border text-xs text-center font-medium ${
                clearedBanner
                  ? 'bg-emerald-950/35 border-emerald-500/40 text-emerald-200'
                  : 'bg-rose-950/35 border-rose-500/40 text-rose-200'
              }`}
            >
              {feedback}
            </div>
          )}

          <div className="w-full flex items-center gap-2 pt-2 border-t border-slate-800">
            <button
              onClick={handleRun}
              disabled={running}
              className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-bold text-sm transition-colors disabled:opacity-50"
            >
              <Play className="w-4 h-4 fill-current" />
              {running ? t.runningBtn : t.runBtn}
            </button>
            <button
              onClick={() => {
                soundFx.click();
                setPos(puzzle.start);
                setStarCollected(false);
                setCrashed(false);
                setFeedback(null);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-semibold"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              {t.resetBtn}
            </button>
          </div>
        </div>

        {/* Right: Click-to-Patch Code Editor */}
        <div className="lg:col-span-6 bg-[#0d1426] border border-slate-800 rounded-2xl p-6 flex flex-col justify-between gap-4">
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-amber-300">
              <Bug className="w-4 h-4" />
              <span>
                {lang === 'fa'
                  ? 'روی کادرهای کهربایی کلیک کن تا کد را اصلاح کنی'
                  : 'Click the highlighted amber tokens to patch the bugs'}
              </span>
            </div>

            <div className="p-5 rounded-xl bg-[#070b15] border border-slate-800 font-mono text-sm text-slate-200 space-y-2.5 leading-relaxed">
              {puzzle.id === 1 && (
                <>
                  <div>
                    repeat(
                    <TokenButton id="count" />) {'{'}
                  </div>
                  <div className="pl-6 text-cyan-300">right()</div>
                  <div>{'}'}</div>
                  <div>repeat(2) {'{'}</div>
                  <div className="pl-6">
                    <TokenButton id="dir2" suffix="()" />
                  </div>
                  <div>{'}'}</div>
                </>
              )}

              {puzzle.id === 2 && (
                <>
                  <div>repeat(6) {'{'}</div>
                  <div className="pl-5">
                    if (tile == <TokenButton id="colorCheck" />) {'{'}
                  </div>
                  <div className="pl-10">
                    <TokenButton id="branchDir" suffix="()" />
                  </div>
                  <div className="pl-5">{'} else {'}</div>
                  <div className="pl-10 text-cyan-300">right()</div>
                  <div className="pl-5">{'}'}</div>
                  <div>{'}'}</div>
                </>
              )}

              {puzzle.id === 3 && (
                <>
                  <div>while (tile != green) {'{'}</div>
                  <div className="pl-5">if (tile == violet) {'{'}</div>
                  <div className="pl-10">
                    <TokenButton id="violetDir" suffix="()" />
                  </div>
                  <div className="pl-5">{'} else if (tile == amber) {'}</div>
                  <div className="pl-10">
                    <TokenButton id="amberDir" suffix="()" />
                  </div>
                  <div className="pl-5">{'} else {'}</div>
                  <div className="pl-10 text-cyan-300">right()</div>
                  <div className="pl-5">{'}'}</div>
                  <div>{'}'}</div>
                </>
              )}
            </div>
          </div>

          <p className="text-xs text-slate-400">
            {lang === 'fa'
              ? 'اول برنامه خراب را اجرا کن تا دقیقاً ببینی اشکال کجاست، سپس آن را اصلاح کن!'
              : 'Hit Run first to watch the bug happen live, then click the amber tokens to patch it!'}
          </p>
        </div>
      </div>
    </div>
  );
}
