import React, { useState } from 'react';
import { ArrowRight, Award, Boxes, Check, Layers, Play, Trophy, User } from 'lucide-react';
import { APP_IMAGES, AVATAR_OPTIONS, LEVELS } from '../data/campaignData';
import { useLanguage } from '../i18n/LanguageContext';
import { soundFx } from '../services/soundFx';
import type { AvatarId, StudentProfile } from '../types';
import { AvatarBadge } from './AvatarBadge';

interface LandingPageProps {
  savedPlayers: StudentProfile[];
  onStartNewPlayer: (name: string, avatarId: AvatarId) => void;
  onResumePlayer: (uid: string) => void;
}

export function LandingPage({
  savedPlayers,
  onStartNewPlayer,
  onResumePlayer,
}: LandingPageProps) {
  const { t, isRtl, getLevelText } = useLanguage();
  const [name, setName] = useState('');
  const [avatarId, setAvatarId] = useState<AvatarId>('byte');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = name.trim();
    if (!cleaned) {
      soundFx.error();
      setError(t.nameRequiredError);
      return;
    }
    soundFx.click();
    setError(null);
    onStartNewPlayer(cleaned, avatarId);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-20">
      {/* Hero Split: Instant Name Entry + Visual Showcase */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
        <div className="lg:col-span-7 flex flex-col justify-center space-y-6">
          <div className="text-xs font-semibold text-cyan-300 tracking-wide">
            {t.heroKicker}
          </div>
          <h1 className="text-4xl sm:text-5xl font-extrabold font-display text-white leading-[1.14] tracking-tight text-balance">
            {t.heroTitle}
          </h1>
          <p className="text-base text-slate-300 leading-relaxed max-w-2xl">
            {t.heroBody}
          </p>

          {/* Direct Name Entry Form — No Login Required */}
          <form
            onSubmit={handleSubmit}
            className="p-6 rounded-2xl bg-[#0d1426] border border-cyan-500/35 space-y-5 max-w-xl"
          >
            <div>
              <h2 className="text-lg font-bold font-display text-white">
                {t.nameEntryTitle}
              </h2>
              <p className="text-xs text-slate-400 mt-1">{t.nameEntrySubtitle}</p>
            </div>

            <div>
              <label
                htmlFor="player-name-input"
                className="block text-xs font-semibold text-slate-300 mb-1.5"
              >
                {t.nameLabel}
              </label>
              <input
                id="player-name-input"
                type="text"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (error) setError(null);
                }}
                maxLength={40}
                autoFocus
                placeholder={t.namePlaceholder}
                className="w-full px-4 py-3 rounded-xl bg-[#080d1a] border border-slate-700 focus:border-cyan-400 focus:outline-none text-white placeholder:text-slate-500 text-sm"
              />
              {error && <p className="text-xs text-rose-400 mt-1.5">{error}</p>}
            </div>

            <div>
              <span className="block text-xs font-semibold text-slate-300 mb-2">
                {t.colorLabel}
              </span>
              <div className="flex flex-wrap items-center gap-2.5">
                {AVATAR_OPTIONS.map((opt) => {
                  const selected = avatarId === opt.id;
                  return (
                    <button
                      type="button"
                      key={opt.id}
                      onClick={() => {
                        soundFx.click();
                        setAvatarId(opt.id);
                      }}
                      aria-label={opt.label}
                      className={`w-10 h-10 rounded-full flex items-center justify-center transition-transform ${
                        selected
                          ? 'scale-110 ring-2 ring-white ring-offset-2 ring-offset-[#0d1426]'
                          : 'opacity-80 hover:opacity-100 hover:scale-105'
                      }`}
                      style={{ backgroundColor: opt.color }}
                    >
                      {selected && <Check className="w-4 h-4 text-slate-950 stroke-[3]" />}
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-bold text-sm transition-colors"
            >
              <Play className="w-4 h-4 fill-current" />
              {t.startBtn}
              <ArrowRight className={`w-4 h-4 ${isRtl ? 'rotate-180' : ''}`} />
            </button>

            {savedPlayers.length > 0 && (
              <div className="pt-4 border-t border-slate-800 space-y-2">
                <p className="text-xs font-semibold text-slate-400 flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-cyan-400" />
                  {t.continueAs}
                </p>
                <div className="flex flex-wrap gap-2">
                  {savedPlayers.slice(0, 4).map((p) => (
                    <button
                      type="button"
                      key={p.uid}
                      onClick={() => {
                        soundFx.click();
                        onResumePlayer(p.uid);
                      }}
                      className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-[#080d1a] border border-slate-800 hover:border-cyan-500/50 text-xs text-slate-200 transition-colors"
                    >
                      <AvatarBadge avatarId={p.avatarId} size="sm" />
                      <span className="font-semibold text-white">{p.fullName}</span>
                      <span className="font-mono text-cyan-300">
                        {p.completedLevels.length}/7
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </form>
        </div>

        {/* Right Column: Visual Craft Showcase */}
        <div className="lg:col-span-5">
          <div className="relative h-full min-h-[340px] rounded-2xl overflow-hidden border border-slate-800 bg-[#0d1426] flex flex-col justify-between">
            <img
              src={APP_IMAGES.heroStation}
              alt="Algorithm Quest Geometric Puzzle Worlds"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover opacity-55"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#080d1a] via-[#080d1a]/50 to-transparent" />

            {/* Tactile Mini Game Preview Graphic */}
            <div
              dir="ltr"
              className="relative z-10 p-6 flex-1 flex flex-col items-center justify-center gap-4"
            >
              <div className="grid grid-cols-3 gap-2.5 p-4 rounded-2xl bg-[#080d1a]/85 border border-slate-700/80 backdrop-blur-sm shadow-2xl">
                <div className="w-12 h-12 rounded-xl bg-slate-900 border border-slate-700 flex items-center justify-center">
                  <div className="w-5 h-5 rounded-full bg-cyan-400 shadow-[0_0_16px_rgba(34,211,238,0.8)]" />
                </div>
                <div className="w-12 h-12 rounded-xl bg-amber-500/20 border border-amber-400/60 flex items-center justify-center font-mono text-[10px] font-bold text-amber-300">
                  IF
                </div>
                <div className="w-12 h-12 rounded-xl bg-slate-900 border border-slate-700 flex items-center justify-center">
                  <div className="w-8 h-8 rounded-md border-2 border-amber-400 bg-amber-950/60 p-1 grid grid-cols-2 gap-0.5">
                    <div className="bg-amber-400/60 rounded-[2px]" />
                    <div className="bg-slate-800 rounded-[2px]" />
                    <div className="bg-slate-800 rounded-[2px]" />
                    <div className="bg-cyan-400 rounded-[2px]" />
                  </div>
                </div>
                <div className="w-12 h-12 rounded-xl bg-rose-500/20 border border-rose-400/50 flex items-center justify-center font-mono text-[10px] font-bold text-rose-300">
                  NOT
                </div>
                <div className="w-12 h-12 rounded-xl bg-violet-500/20 border border-violet-400/50 flex items-center justify-center font-mono text-[10px] font-bold text-violet-200">
                  LOOP
                </div>
                <div className="w-12 h-12 rounded-xl bg-emerald-500/20 border border-emerald-400/60 flex items-center justify-center">
                  <div className="w-4 h-4 rotate-45 bg-emerald-400 shadow-[0_0_14px_rgba(52,211,153,0.9)]" />
                </div>
              </div>
              <div className="px-4 py-2 rounded-xl bg-[#080d1a]/85 border border-slate-800 font-mono text-xs text-cyan-300">
                while (not green) {'{'} if (amber) down() else right() {'}'}
              </div>
            </div>

            <div className="relative z-10 p-5 border-t border-slate-800/80 bg-[#080d1a]/80 backdrop-blur-sm">
              <div className="flex items-center justify-between text-xs text-slate-300">
                <span>Compute It · Little Dot · Parabox</span>
                <span className="font-mono text-amber-300 font-semibold">7 Stages → Certificate</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4-Column Key Pillars Row */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="p-6 rounded-2xl bg-[#0d1426] border border-slate-800">
          <Layers className="w-5 h-5 text-cyan-400 mb-3" />
          <h2 className="text-base font-bold font-display text-white mb-1.5">
            {t.pillar1Title}
          </h2>
          <p className="text-sm text-slate-400 leading-relaxed">{t.pillar1Body}</p>
        </div>
        <div className="p-6 rounded-2xl bg-[#0d1426] border border-slate-800">
          <Boxes className="w-5 h-5 text-amber-400 mb-3" />
          <h2 className="text-base font-bold font-display text-white mb-1.5">
            {t.pillar2Title}
          </h2>
          <p className="text-sm text-slate-400 leading-relaxed">{t.pillar2Body}</p>
        </div>
        <div className="p-6 rounded-2xl bg-[#0d1426] border border-slate-800">
          <Trophy className="w-5 h-5 text-violet-400 mb-3" />
          <h2 className="text-base font-bold font-display text-white mb-1.5">
            {t.pillar3Title}
          </h2>
          <p className="text-sm text-slate-400 leading-relaxed">{t.pillar3Body}</p>
        </div>
        <div className="p-6 rounded-2xl bg-[#0d1426] border border-slate-800">
          <Award className="w-5 h-5 text-emerald-400 mb-3" />
          <h2 className="text-base font-bold font-display text-white mb-1.5">
            {t.pillar4Title}
          </h2>
          <p className="text-sm text-slate-400 leading-relaxed">{t.pillar4Body}</p>
        </div>
      </section>

      {/* Seven-Stage Curriculum Roadmap */}
      <section className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-violet-300 mb-1">{t.roadmapKicker}</p>
            <h2 className="text-2xl sm:text-3xl font-bold font-display text-white">
              {t.roadmapTitle}
            </h2>
          </div>
          <p className="text-sm text-slate-400">{t.roadmapSub}</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {LEVELS.map((lvl) => {
            const lt = getLevelText(lvl.level);
            return (
              <div
                key={lvl.level}
                className="p-5 rounded-2xl bg-[#0d1426] border border-slate-800 hover:border-slate-700 transition-colors flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center gap-2 text-xs text-slate-400 mb-2">
                    <span style={{ color: lvl.accentHex }} className="font-mono font-bold">
                      {lt.dayLabel}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{lt.topic}</span>
                  </div>
                  <h3 className="text-lg font-bold font-display text-white mb-1.5">
                    {lt.title}
                  </h3>
                  <p className="text-sm text-slate-400 leading-relaxed">{lt.shortDesc}</p>
                </div>
                <div className="pt-4 mt-4 border-t border-slate-800/80 flex items-center justify-between text-xs text-slate-500">
                  <span>{lt.sectorName}</span>
                  <span className="font-mono">{t.maxPts}</span>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
