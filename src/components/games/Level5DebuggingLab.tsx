import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Cpu, Zap } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import { soundFx } from '../../services/soundFx';

interface Level5Props {
  incrementAttempt: () => void;
  completeLevel: (params: {
    efficiencyRatio: number;
    perfectBonusEarned: boolean;
    bonusCompleted: boolean;
    solutionProof: Record<string, unknown> & { verified: true };
  }) => Promise<void>;
  resetSignal: number;
}

type UnaryGate = 'WIRE' | 'NOT';
type BinaryGate = 'AND' | 'OR' | 'XOR';

interface TestVector {
  A: boolean;
  B: boolean;
  C?: boolean;
  expectedOut1: boolean;
  expectedOut2?: boolean;
}

interface CircuitPuzzle {
  id: number;
  titleEn: string;
  titleFa: string;
  specEn: string;
  specFa: string;
  hasC: boolean;
  hasOut2: boolean;
  vectors: TestVector[];
}

const CIRCUIT_PUZZLES: CircuitPuzzle[] = [
  {
    id: 1,
    titleEn: '1. Safe Airlock (A AND NOT B)',
    titleFa: '۱. دریچه ایمن (A AND NOT B)',
    specEn: 'Output lights up ONLY when Sensor A is 1 AND Sensor B is 0.',
    specFa: 'خروجی فقط زمانی روشن شود که حسگر A برابر ۱ و حسگر B برابر ۰ باشد.',
    hasC: false,
    hasOut2: false,
    vectors: [
      { A: false, B: false, expectedOut1: false },
      { A: false, B: true, expectedOut1: false },
      { A: true, B: false, expectedOut1: true },
      { A: true, B: true, expectedOut1: false },
    ],
  },
  {
    id: 2,
    titleEn: '2. Exclusive Beacon ((A XOR B) AND C)',
    titleFa: '۲. برجک انحصاری ((A XOR B) AND C)',
    specEn: 'Output lights up when EXACTLY ONE of A or B is 1, AND Master Switch C is 1.',
    specFa: 'خروجی وقتی روشن شود که دقیقاً یکی از A یا B برابر ۱ باشد و کلید اصلی C هم ۱ باشد.',
    hasC: true,
    hasOut2: false,
    vectors: [
      { A: true, B: false, C: true, expectedOut1: true },
      { A: true, B: true, C: true, expectedOut1: false },
      { A: false, B: true, C: true, expectedOut1: true },
      { A: true, B: false, C: false, expectedOut1: false },
    ],
  },
  {
    id: 3,
    titleEn: '3. Dual Core Router',
    titleFa: '۳. مسیریاب دوخروجی',
    specEn: 'Out 1 requires (A AND B). Out 2 requires (A OR B) AND (NOT C).',
    specFa: 'خروجی ۱ باید (A AND B) باشد و خروجی ۲ باید (A OR B) AND (NOT C) باشد.',
    hasC: true,
    hasOut2: true,
    vectors: [
      { A: true, B: true, C: false, expectedOut1: true, expectedOut2: true },
      { A: true, B: false, C: false, expectedOut1: false, expectedOut2: true },
      { A: true, B: true, C: true, expectedOut1: true, expectedOut2: false },
      { A: false, B: false, C: false, expectedOut1: false, expectedOut2: false },
    ],
  },
];

export const LEVEL5_HINTS = [
  'Puzzle 1: Set the unary gate on wire B to NOT, and the main combining gate to AND.',
  'Puzzle 2: Use XOR on (A, B) so it outputs 1 only when A and B differ, then combine with C using AND.',
  'Puzzle 3: Out 1 = AND(A, B). For Out 2, set the bottom-left gate to OR(A, B), wire C to NOT, and combine them with AND.',
];

function evalBinary(g: BinaryGate, x: boolean, y: boolean): boolean {
  if (g === 'AND') return x && y;
  if (g === 'OR') return x || y;
  return x !== y;
}

function evalUnary(g: UnaryGate, x: boolean): boolean {
  return g === 'NOT' ? !x : x;
}

const BIN_CYCLE: BinaryGate[] = ['AND', 'OR', 'XOR'];
const UN_CYCLE: UnaryGate[] = ['WIRE', 'NOT'];

export function Level5DebuggingLab({
  incrementAttempt,
  completeLevel,
  resetSignal,
}: Level5Props) {
  const { lang } = useLanguage();
  const [puzzleIdx, setPuzzleIdx] = useState(0);
  const puzzle = CIRCUIT_PUZZLES[puzzleIdx];

  const [selectedVec, setSelectedVec] = useState(0);
  const [clicks, setClicks] = useState(0);

  // Configurable sockets per puzzle
  const [uGate, setUGate] = useState<UnaryGate>('WIRE');
  const [bGate1, setBGate1] = useState<BinaryGate>('OR');
  const [bGate2, setBGate2] = useState<BinaryGate>('OR');
  const [bGate3, setBGate3] = useState<BinaryGate>('XOR');

  const [clearedBanner, setClearedBanner] = useState(false);

  const resetGatesForPuzzle = (idx: number) => {
    setSelectedVec(0);
    setClearedBanner(false);
    if (idx === 0) {
      setUGate('WIRE');
      setBGate1('OR');
    } else if (idx === 1) {
      setBGate1('OR');
      setBGate2('OR');
    } else {
      setBGate1('OR');
      setBGate2('AND');
      setUGate('WIRE');
      setBGate3('OR');
    }
  };

  useEffect(() => {
    setPuzzleIdx(0);
    setClicks(0);
    resetGatesForPuzzle(0);
  }, [resetSignal]);

  const evalVector = (v: TestVector) => {
    if (puzzle.id === 1) {
      const midB = evalUnary(uGate, v.B);
      const out1 = evalBinary(bGate1, v.A, midB);
      return { mid1: midB, mid2: false, out1, out2: false, pass: out1 === v.expectedOut1 };
    }
    if (puzzle.id === 2) {
      const mid1 = evalBinary(bGate1, v.A, v.B);
      const out1 = evalBinary(bGate2, mid1, Boolean(v.C));
      return { mid1, mid2: Boolean(v.C), out1, out2: false, pass: out1 === v.expectedOut1 };
    }
    // Puzzle 3: Out1 = bGate1(A, B), Out2 = bGate3(bGate2(A,B), uGate(C))
    const out1 = evalBinary(bGate1, v.A, v.B);
    const mid1 = evalBinary(bGate2, v.A, v.B);
    const mid2 = evalUnary(uGate, Boolean(v.C));
    const out2 = evalBinary(bGate3, mid1, mid2);
    return {
      mid1,
      mid2,
      out1,
      out2,
      pass: out1 === v.expectedOut1 && out2 === Boolean(v.expectedOut2),
    };
  };

  const results = useMemo(
    () => puzzle.vectors.map((v) => evalVector(v)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [puzzle, uGate, bGate1, bGate2, bGate3]
  );

  const allPass = results.every((r) => r.pass);

  useEffect(() => {
    if (!allPass || clearedBanner) return;
    soundFx.collect();
    setClearedBanner(true);
    if (puzzleIdx < CIRCUIT_PUZZLES.length - 1) {
      const id = window.setTimeout(() => {
        const nextIdx = puzzleIdx + 1;
        setPuzzleIdx(nextIdx);
        resetGatesForPuzzle(nextIdx);
      }, 950);
      return () => window.clearTimeout(id);
    } else {
      const eff = Math.min(1, Math.max(0.5, 14 / Math.max(14, clicks)));
      void completeLevel({
        efficiencyRatio: eff,
        perfectBonusEarned: clicks <= 14,
        bonusCompleted: true,
        solutionProof: {
          verified: true,
          circuitsSolved: 3,
          clicks,
        },
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allPass]);

  const cycleBin = (current: BinaryGate, setter: (g: BinaryGate) => void) => {
    if (clearedBanner) return;
    soundFx.click();
    incrementAttempt();
    setClicks((c) => c + 1);
    const next = BIN_CYCLE[(BIN_CYCLE.indexOf(current) + 1) % BIN_CYCLE.length];
    setter(next);
  };

  const cycleUn = () => {
    if (clearedBanner) return;
    soundFx.click();
    incrementAttempt();
    setClicks((c) => c + 1);
    const next = UN_CYCLE[(UN_CYCLE.indexOf(uGate) + 1) % UN_CYCLE.length];
    setUGate(next);
  };

  const activeVec = puzzle.vectors[selectedVec] ?? puzzle.vectors[0];
  const activeEval = results[selectedVec] ?? results[0];

  const wireClass = (on: boolean) =>
    on
      ? 'bg-cyan-400 shadow-[0_0_12px_rgba(34,211,238,0.85)]'
      : 'bg-slate-700';

  return (
    <div className="space-y-5">
      {/* Puzzle Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {CIRCUIT_PUZZLES.map((p, idx) => {
            const done = idx < puzzleIdx || (idx === puzzleIdx && clearedBanner);
            const active = idx === puzzleIdx;
            return (
              <div
                key={p.id}
                className={`px-3.5 py-2 rounded-xl border text-xs font-semibold flex items-center gap-2 ${
                  done
                    ? 'bg-emerald-950/35 border-emerald-500/45 text-emerald-200'
                    : active
                      ? 'bg-violet-500/15 border-violet-400 text-violet-200'
                      : 'bg-[#0d1426] border-slate-800 text-slate-500'
                }`}
              >
                {done && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />}
                <span>{lang === 'fa' ? p.titleFa : p.titleEn}</span>
              </div>
            );
          })}
        </div>

        <span className="text-xs font-mono text-emerald-300">
          Tests Passed: {results.filter((r) => r.pass).length} / {results.length}
        </span>
      </div>

      {/* Main Split: Live Circuit Board + Multi-Test Truth Table */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Interactive Glowing Circuit Board */}
        <div className="lg:col-span-7 bg-[#0d1426] border border-slate-800 rounded-2xl p-6 flex flex-col justify-between gap-6">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-semibold text-violet-300">
              <Cpu className="w-4 h-4" />
              <span>
                {lang === 'fa'
                  ? 'روی هر دروازه کلیک کن تا نوع آن تغییر کند'
                  : 'Click any glowing gate socket to cycle its logic operator'}
              </span>
            </div>
            <p className="text-sm text-slate-200">
              {lang === 'fa' ? puzzle.specFa : puzzle.specEn}
            </p>
          </div>

          {/* Visual Circuit Schematic */}
          <div className="p-6 rounded-2xl bg-[#070b15] border border-slate-800 space-y-6">
            {puzzle.id === 1 && (
              <div className="grid grid-cols-5 items-center gap-3">
                {/* Inputs */}
                <div className="space-y-8">
                  <div
                    className={`px-3 py-2.5 rounded-xl border text-center font-mono text-sm font-bold ${
                      activeVec.A
                        ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                        : 'bg-slate-900 border-slate-700 text-slate-500'
                    }`}
                  >
                    A = {activeVec.A ? '1' : '0'}
                  </div>
                  <div
                    className={`px-3 py-2.5 rounded-xl border text-center font-mono text-sm font-bold ${
                      activeVec.B
                        ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                        : 'bg-slate-900 border-slate-700 text-slate-500'
                    }`}
                  >
                    B = {activeVec.B ? '1' : '0'}
                  </div>
                </div>

                {/* Wire + Unary Socket on B */}
                <div className="space-y-10 flex flex-col items-center">
                  <div className={`w-full h-1.5 rounded-full ${wireClass(activeVec.A)}`} />
                  <button
                    type="button"
                    onClick={cycleUn}
                    className="w-full py-2.5 rounded-xl bg-violet-500/20 hover:bg-violet-500/35 border-2 border-violet-400 text-white font-mono text-xs font-bold transition-transform active:scale-95"
                  >
                    {uGate}
                  </button>
                </div>

                {/* Mid wires */}
                <div className="space-y-12">
                  <div className={`w-full h-1.5 rounded-full ${wireClass(activeVec.A)}`} />
                  <div className={`w-full h-1.5 rounded-full ${wireClass(activeEval.mid1)}`} />
                </div>

                {/* Binary Gate */}
                <button
                  type="button"
                  onClick={() => cycleBin(bGate1, setBGate1)}
                  className="py-5 rounded-2xl bg-cyan-500/20 hover:bg-cyan-500/35 border-2 border-cyan-400 text-white font-mono text-sm font-bold transition-transform active:scale-95"
                >
                  {bGate1}
                </button>

                {/* Output Receiver */}
                <div
                  className={`py-4 px-3 rounded-2xl border-2 text-center font-mono ${
                    activeEval.pass
                      ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200'
                      : 'bg-rose-950/35 border-rose-500/60 text-rose-200'
                  }`}
                >
                  <Zap className="w-5 h-5 mx-auto mb-1" />
                  <div className="text-xs font-bold">OUT = {activeEval.out1 ? '1' : '0'}</div>
                  <div className="text-[10px] opacity-75">
                    need {activeVec.expectedOut1 ? '1' : '0'}
                  </div>
                </div>
              </div>
            )}

            {puzzle.id === 2 && (
              <div className="grid grid-cols-5 items-center gap-3">
                <div className="space-y-4">
                  {(['A', 'B', 'C'] as const).map((k) => {
                    const val = k === 'A' ? activeVec.A : k === 'B' ? activeVec.B : Boolean(activeVec.C);
                    return (
                      <div
                        key={k}
                        className={`px-3 py-2 rounded-xl border text-center font-mono text-xs font-bold ${
                          val
                            ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                            : 'bg-slate-900 border-slate-700 text-slate-500'
                        }`}
                      >
                        {k} = {val ? '1' : '0'}
                      </div>
                    );
                  })}
                </div>

                <div className="space-y-8 flex flex-col items-center">
                  <button
                    type="button"
                    onClick={() => cycleBin(bGate1, setBGate1)}
                    className="w-full py-4 rounded-xl bg-violet-500/20 hover:bg-violet-500/35 border-2 border-violet-400 text-white font-mono text-xs font-bold active:scale-95"
                  >
                    {bGate1}
                    <span className="block text-[9px] text-violet-300 mt-0.5">(A, B)</span>
                  </button>
                  <div className={`w-full h-1.5 rounded-full ${wireClass(Boolean(activeVec.C))}`} />
                </div>

                <div className="space-y-10">
                  <div className={`w-full h-1.5 rounded-full ${wireClass(activeEval.mid1)}`} />
                  <div className={`w-full h-1.5 rounded-full ${wireClass(Boolean(activeVec.C))}`} />
                </div>

                <button
                  type="button"
                  onClick={() => cycleBin(bGate2, setBGate2)}
                  className="py-5 rounded-2xl bg-cyan-500/20 hover:bg-cyan-500/35 border-2 border-cyan-400 text-white font-mono text-sm font-bold active:scale-95"
                >
                  {bGate2}
                </button>

                <div
                  className={`py-4 px-3 rounded-2xl border-2 text-center font-mono ${
                    activeEval.pass
                      ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200'
                      : 'bg-rose-950/35 border-rose-500/60 text-rose-200'
                  }`}
                >
                  <Zap className="w-5 h-5 mx-auto mb-1" />
                  <div className="text-xs font-bold">OUT = {activeEval.out1 ? '1' : '0'}</div>
                  <div className="text-[10px] opacity-75">
                    need {activeVec.expectedOut1 ? '1' : '0'}
                  </div>
                </div>
              </div>
            )}

            {puzzle.id === 3 && (
              <div className="space-y-6">
                {/* Branch 1: Out 1 = bGate1(A, B) */}
                <div className="grid grid-cols-4 items-center gap-3 p-3 rounded-xl bg-slate-900/50 border border-slate-800">
                  <div className="font-mono text-xs text-cyan-200">
                    A={activeVec.A ? 1 : 0}, B={activeVec.B ? 1 : 0}
                  </div>
                  <button
                    type="button"
                    onClick={() => cycleBin(bGate1, setBGate1)}
                    className="py-3 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/35 border-2 border-cyan-400 text-white font-mono text-xs font-bold active:scale-95"
                  >
                    {bGate1}
                  </button>
                  <div className={`h-1.5 rounded-full ${wireClass(activeEval.out1)}`} />
                  <div
                    className={`py-2 px-2 rounded-xl border text-center font-mono text-xs font-bold ${
                      activeEval.out1 === activeVec.expectedOut1
                        ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200'
                        : 'bg-rose-950/35 border-rose-500/60 text-rose-200'
                    }`}
                  >
                    OUT1={activeEval.out1 ? 1 : 0} (need {activeVec.expectedOut1 ? 1 : 0})
                  </div>
                </div>

                {/* Branch 2: Out 2 = bGate3(bGate2(A, B), uGate(C)) */}
                <div className="grid grid-cols-4 items-center gap-3 p-3 rounded-xl bg-slate-900/50 border border-slate-800">
                  <div className="space-y-2">
                    <button
                      type="button"
                      onClick={() => cycleBin(bGate2, setBGate2)}
                      className="w-full py-2.5 rounded-xl bg-violet-500/20 hover:bg-violet-500/35 border-2 border-violet-400 text-white font-mono text-xs font-bold active:scale-95"
                    >
                      {bGate2} (A,B)
                    </button>
                    <button
                      type="button"
                      onClick={cycleUn}
                      className="w-full py-2.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/35 border-2 border-amber-400 text-white font-mono text-xs font-bold active:scale-95"
                    >
                      {uGate} (C={activeVec.C ? 1 : 0})
                    </button>
                  </div>

                  <div className="space-y-7">
                    <div className={`h-1.5 rounded-full ${wireClass(activeEval.mid1)}`} />
                    <div className={`h-1.5 rounded-full ${wireClass(activeEval.mid2)}`} />
                  </div>

                  <button
                    type="button"
                    onClick={() => cycleBin(bGate3, setBGate3)}
                    className="py-5 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/35 border-2 border-cyan-400 text-white font-mono text-xs font-bold active:scale-95"
                  >
                    {bGate3}
                  </button>

                  <div
                    className={`py-2 px-2 rounded-xl border text-center font-mono text-xs font-bold ${
                      activeEval.out2 === Boolean(activeVec.expectedOut2)
                        ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200'
                        : 'bg-rose-950/35 border-rose-500/60 text-rose-200'
                    }`}
                  >
                    OUT2={activeEval.out2 ? 1 : 0} (need {activeVec.expectedOut2 ? 1 : 0})
                  </div>
                </div>
              </div>
            )}
          </div>

          <p className="text-xs text-slate-400">
            {lang === 'fa'
              ? 'روی هر سطر جدول درستی کلیک کن تا جریان برق آن حالت را زنده روی مدار ببینی.'
              : 'Click any row in the Truth Table to inspect its live signal flow on the circuit.'}
          </p>
        </div>

        {/* Truth Table Verifier */}
        <div className="lg:col-span-5 bg-[#0d1426] border border-slate-800 rounded-2xl p-6 space-y-4">
          <h2 className="text-base font-bold font-display text-white">
            {lang === 'fa' ? 'جدول درستی زنده (۴ تست هم‌زمان)' : 'Live Truth-Table Verifier'}
          </h2>
          <div className="space-y-2">
            {puzzle.vectors.map((v, idx) => {
              const r = results[idx];
              const isSelected = idx === selectedVec;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    soundFx.click();
                    setSelectedVec(idx);
                  }}
                  className={`w-full p-3.5 rounded-xl border font-mono text-xs flex items-center justify-between transition-colors ${
                    isSelected
                      ? 'bg-slate-900 border-cyan-400'
                      : 'bg-[#080d1a] border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-3 text-slate-200">
                    <span>A:{v.A ? 1 : 0}</span>
                    <span>B:{v.B ? 1 : 0}</span>
                    {puzzle.hasC && <span>C:{v.C ? 1 : 0}</span>}
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-slate-400">
                      Got:{' '}
                      <strong className="text-white">
                        {r.out1 ? 1 : 0}
                        {puzzle.hasOut2 ? `/${r.out2 ? 1 : 0}` : ''}
                      </strong>
                    </span>
                    <span className="text-slate-500">
                      Need: {v.expectedOut1 ? 1 : 0}
                      {puzzle.hasOut2 ? `/${v.expectedOut2 ? 1 : 0}` : ''}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded font-bold ${
                        r.pass
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : 'bg-rose-500/20 text-rose-300'
                      }`}
                    >
                      {r.pass ? 'PASS' : 'FAIL'}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
