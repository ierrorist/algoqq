import React, { useEffect, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Clock,
  HelpCircle,
  RotateCcw,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { LEVELS } from '../../data/campaignData';
import { useLanguage } from '../../i18n/LanguageContext';
import { soundFx } from '../../services/soundFx';
import type { GameCompletionPayload, ScoreBreakdown } from '../../types';

interface GameShellProps {
  level: number;
  bestScore: number;
  hints: string[];
  onBack: () => void;
  onGoToNextLevel: (nextLevel: number) => void;
  onGoToVictory: () => void;
  onSubmitCompletion: (
    payload: GameCompletionPayload
  ) => Promise<{
    breakdown: ScoreBreakdown;
    leveledUp: boolean;
    newlyUnlockedBadges: string[];
    newPlayerLevel: number;
    allSevenComplete: boolean;
    nextLevelUnlocked: boolean;
  }>;
  children: (helpers: {
    attempts: number;
    hintsUsed: number;
    elapsedSeconds: number;
    incrementAttempt: () => void;
    completeLevel: (params: {
      efficiencyRatio: number;
      perfectBonusEarned: boolean;
      bonusCompleted: boolean;
      solutionProof: Record<string, unknown> & { verified: true };
    }) => Promise<void>;
    resetSignal: number;
  }) => React.ReactNode;
}

export function GameShell({
  level,
  bestScore,
  hints,
  onBack,
  onGoToNextLevel,
  onGoToVictory,
  onSubmitCompletion,
  children,
}: GameShellProps) {
  const { t, isRtl, getLevelText, getBadgeText } = useLanguage();
  const meta = LEVELS.find((l) => l.level === level) ?? LEVELS[0];
  const lt = getLevelText(level);

  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [showHints, setShowHints] = useState(false);
  const [muted, setMuted] = useState(soundFx.muted);
  const [submitting, setSubmitting] = useState(false);
  const [resetSignal, setResetSignal] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [resultModal, setResultModal] = useState<{
    breakdown: ScoreBreakdown;
    leveledUp: boolean;
    newlyUnlockedBadges: string[];
    newPlayerLevel: number;
    allSevenComplete: boolean;
    nextLevelUnlocked: boolean;
  } | null>(null);

  useEffect(() => {
    if (resultModal) return;
    const timer = window.setInterval(() => {
      setElapsedSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [resultModal, resetSignal]);

  const formatTime = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const revealNextHint = () => {
    soundFx.click();
    setShowHints(true);
    if (hintsUsed < hints.length) {
      setHintsUsed((h) => h + 1);
    }
  };

  const toggleMute = () => {
    soundFx.muted = !muted;
    setMuted(soundFx.muted);
  };

  const handleRestart = () => {
    soundFx.click();
    setResultModal(null);
    setElapsedSeconds(0);
    setAttempts(0);
    setHintsUsed(0);
    setShowHints(false);
    setErrorMsg(null);
    setResetSignal((n) => n + 1);
  };

  const completeLevel = async (params: {
    efficiencyRatio: number;
    perfectBonusEarned: boolean;
    bonusCompleted: boolean;
    solutionProof: Record<string, unknown> & { verified: true };
  }) => {
    if (submitting || resultModal) return;
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const outcome = await onSubmitCompletion({
        level,
        attempts: Math.max(1, attempts),
        hintsUsed,
        timeSeconds: Math.max(1, elapsedSeconds),
        efficiencyRatio: params.efficiencyRatio,
        perfectBonusEarned: params.perfectBonusEarned,
        bonusCompleted: params.bonusCompleted,
        solutionProof: params.solutionProof,
      });
      soundFx.victory();
      confetti({
        particleCount: level === 7 ? 160 : 90,
        spread: 75,
        origin: { y: 0.6 },
        colors: ['#38bdf8', '#a78bfa', '#22d3ee', '#fbbf24', '#34d399'],
      });
      setResultModal(outcome);
    } catch (err) {
      soundFx.error();
      setErrorMsg(err instanceof Error ? err.message : 'Could not save your score.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      {/* Compact Stage Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-5 mb-6 border-b border-slate-800/80">
        <div className="flex items-center gap-4 min-w-0">
          <button
            onClick={() => {
              soundFx.click();
              onBack();
            }}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700/80 text-slate-200 hover:text-white hover:border-cyan-500/50 text-sm font-medium transition-colors whitespace-nowrap shrink-0"
          >
            <ArrowLeft className={`w-4 h-4 ${isRtl ? 'rotate-180' : ''}`} />
            {t.backMap}
          </button>
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <span style={{ color: meta.accentHex }} className="font-semibold">
                {lt.dayLabel}
              </span>
              <span aria-hidden="true">·</span>
              <span>{lt.topic}</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold font-display text-white truncate">
              {lt.title}
            </h1>
          </div>
        </div>

        {/* Live HUD */}
        <div className="flex items-center gap-5 text-sm">
          <div className="flex items-center gap-1.5 text-slate-300 font-mono tabular-nums">
            <Clock className="w-4 h-4 text-cyan-400" />
            <span>{formatTime(elapsedSeconds)}</span>
          </div>
          <div className="text-slate-400 font-mono tabular-nums hidden sm:block">
            {t.bestLabel}: <span className="text-white font-semibold">{bestScore}</span>/1000
          </div>
          <button
            onClick={revealNextHint}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-violet-500/15 border border-violet-400/35 text-violet-200 hover:bg-violet-500/25 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            <HelpCircle className="w-4 h-4" />
            {t.hintLabel} ({hintsUsed}/{hints.length})
          </button>
          <button
            onClick={toggleMute}
            aria-label={muted ? 'Unmute sound' : 'Mute sound'}
            className="p-2 rounded-xl bg-slate-900 border border-slate-700/80 text-slate-300 hover:text-white transition-colors"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Stage Brief */}
      <p className="text-sm text-slate-300 mb-6 max-w-4xl leading-relaxed">{lt.storyBrief}</p>

      {/* Hint Drawer */}
      {showHints && hintsUsed > 0 && (
        <div className="mb-6 p-4 rounded-2xl bg-violet-950/35 border border-violet-500/35">
          <div className="flex items-center justify-between gap-4 mb-2">
            <span className="text-xs font-semibold text-violet-300">{t.hintsTitle}</span>
            <button
              onClick={() => setShowHints(false)}
              className="text-xs text-slate-400 hover:text-white"
            >
              {t.hide}
            </button>
          </div>
          <ul className="space-y-1.5 text-sm text-violet-100">
            {hints.slice(0, hintsUsed).map((h, i) => (
              <li key={i} className="flex gap-2">
                <span className="font-mono text-violet-400 shrink-0">0{i + 1}.</span>
                <span>{h}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {errorMsg && (
        <div className="mb-6 p-4 rounded-xl bg-rose-950/40 border border-rose-500/40 text-rose-200 text-sm">
          {errorMsg}
        </div>
      )}

      {/* Active Play Area (LTR grid math preserved cleanly in RTL mode) */}
      <div className="relative" dir="ltr">
        {children({
          attempts,
          hintsUsed,
          elapsedSeconds,
          incrementAttempt: () => setAttempts((a) => a + 1),
          completeLevel,
          resetSignal,
        })}
      </div>

      {/* Stage Cleared Modal */}
      {resultModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="max-w-lg w-full bg-[#0f172a] border border-cyan-500/40 rounded-2xl p-6 sm:p-8 shadow-2xl">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 rounded-2xl bg-cyan-500/15 border border-cyan-400/30 flex items-center justify-center text-cyan-300">
                <Trophy className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs text-cyan-300 font-semibold">
                  {lt.dayLabel} · {resultModal.breakdown.rank}
                </p>
                <h2 className="text-2xl font-bold font-display text-white">
                  {lt.title} — {t.levelCleared}
                </h2>
              </div>
            </div>

            <div className="bg-[#080d1a] border border-slate-800 rounded-xl p-4 space-y-2.5 mb-5 font-mono text-sm tabular-nums">
              <div className="flex justify-between text-slate-300">
                <span className="font-sans">{t.scoreCompletion}</span>
                <span className="text-emerald-400">+{resultModal.breakdown.completionScore}</span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span className="font-sans">{t.scoreEfficiency}</span>
                <span className="text-cyan-400">+{resultModal.breakdown.efficiencyBonus}</span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span className="font-sans">{t.scoreNoHint}</span>
                <span className="text-violet-400">+{resultModal.breakdown.noHintBonus}</span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span className="font-sans">{t.scorePerfect}</span>
                <span className="text-amber-400">+{resultModal.breakdown.perfectBonus}</span>
              </div>
              <div className="pt-2.5 mt-2 border-t border-slate-800 flex justify-between text-base font-bold text-white">
                <span className="font-sans">{t.scoreTotal}</span>
                <span className="text-cyan-300">{resultModal.breakdown.totalScore} / 1000</span>
              </div>
              <div className="flex justify-between text-xs text-slate-400">
                <span className="font-sans">{t.scoreBest}</span>
                <span>{Math.max(bestScore, resultModal.breakdown.totalScore)} / 1000</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 mb-6 text-xs text-slate-300">
              <span className="inline-flex items-center gap-1.5 text-amber-300 font-semibold">
                <Sparkles className="w-4 h-4" />+{resultModal.breakdown.xpEarned} {t.xpEarned}
              </span>
              {resultModal.leveledUp && (
                <span className="text-emerald-300 font-semibold">
                  {t.levelUpMsg} {resultModal.newPlayerLevel}
                </span>
              )}
            </div>

            {resultModal.newlyUnlockedBadges.length > 0 && (
              <div className="mb-6 p-3.5 rounded-xl bg-violet-950/40 border border-violet-500/35">
                <p className="text-xs font-semibold text-violet-300 mb-2 flex items-center gap-1.5">
                  <Award className="w-4 h-4" />
                  {t.newBadges}
                </p>
                <div className="flex flex-wrap gap-3 text-xs text-white">
                  {resultModal.newlyUnlockedBadges.map((id) => (
                    <span key={id} className="font-semibold text-cyan-200">
                      {getBadgeText(id).title}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2.5">
              {resultModal.allSevenComplete ? (
                <button
                  onClick={onGoToVictory}
                  className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-cyan-400 text-slate-950 font-bold text-sm hover:opacity-95 transition-opacity whitespace-nowrap"
                >
                  <Award className="w-4 h-4" />
                  {t.viewCertificateBtn}
                </button>
              ) : (
                <button
                  onClick={() => onGoToNextLevel(level + 1)}
                  className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-cyan-400 text-slate-950 font-bold text-sm hover:bg-cyan-300 transition-colors whitespace-nowrap"
                >
                  {t.nextLevelBtn} {level + 1}
                  <ArrowRight className={`w-4 h-4 ${isRtl ? 'rotate-180' : ''}`} />
                </button>
              )}
              <button
                onClick={handleRestart}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-800 text-slate-200 hover:bg-slate-700 text-sm font-semibold transition-colors whitespace-nowrap"
              >
                <RotateCcw className="w-4 h-4" />
                {t.replayBtn}
              </button>
              <button
                onClick={onBack}
                className="px-4 py-2.5 rounded-xl border border-slate-700 text-slate-300 hover:text-white text-sm font-medium transition-colors whitespace-nowrap"
              >
                {t.backMap}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
