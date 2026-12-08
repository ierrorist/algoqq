import React, { useState } from 'react';
import { Award, CheckCircle2, Save } from 'lucide-react';
import { ACHIEVEMENTS, AVATAR_OPTIONS, computePlayerLevel } from '../data/campaignData';
import { useLanguage } from '../i18n/LanguageContext';
import type { AvatarId, StudentProfile } from '../types';
import { AvatarBadge } from './AvatarBadge';

interface ProfilePageProps {
  student: StudentProfile;
  onSaveProfile: (name: string, avatarId: AvatarId) => void;
}

export function ProfilePage({ student, onSaveProfile }: ProfilePageProps) {
  const { lang, t, getBadgeText } = useLanguage();
  const [name, setName] = useState(student.fullName);
  const [avatarId, setAvatarId] = useState<AvatarId>(student.avatarId);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  const lvl = computePlayerLevel(student.xp);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onSaveProfile(name.trim(), avatarId);
    setSavedMsg(lang === 'fa' ? 'تغییرات با موفقیت ذخیره شد!' : 'Player profile updated!');
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="bg-[#0d1426] border border-slate-800 rounded-2xl p-6 flex flex-wrap items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <AvatarBadge avatarId={student.avatarId} size="lg" />
          <div>
            <p className="text-xs text-cyan-300 font-semibold">
              Lv. {lvl.level} · {lvl.title}
            </p>
            <h1 className="text-2xl font-bold font-display text-white">{student.fullName}</h1>
          </div>
        </div>
        <div className="flex items-center gap-6 font-mono tabular-nums text-sm">
          <div>
            <span className="text-xs text-slate-400 font-sans block">{t.missionsCleared}</span>
            <strong className="text-white">{student.completedLevels.length} / 7</strong>
          </div>
          <div>
            <span className="text-xs text-slate-400 font-sans block">{t.campaignScore}</span>
            <strong className="text-cyan-300">{student.totalScore} / 7000</strong>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleSave}
          className="lg:col-span-7 bg-[#0d1426] border border-slate-800 rounded-2xl p-6 space-y-5"
        >
          <h2 className="text-lg font-bold font-display text-white">{t.profileEditTitle}</h2>

          {savedMsg && (
            <div className="p-3 rounded-xl bg-emerald-950/35 border border-emerald-500/40 text-emerald-200 text-sm flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>{savedMsg}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              {t.nameLabel}
            </label>
            <input
              type="text"
              required
              maxLength={40}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl bg-[#080d1a] border border-slate-700 text-white text-sm focus:outline-none focus:border-cyan-400"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-2">
              {t.colorLabel}
            </label>
            <div className="grid grid-cols-3 gap-2.5">
              {AVATAR_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setAvatarId(opt.id)}
                  className={`p-3 rounded-xl border flex flex-col items-center gap-1.5 transition-colors ${
                    avatarId === opt.id
                      ? 'bg-cyan-500/15 border-cyan-400 text-white'
                      : 'bg-[#080d1a] border-slate-800 text-slate-400'
                  }`}
                >
                  <AvatarBadge avatarId={opt.id} size="sm" />
                  <span className="text-xs font-medium">{opt.label}</span>
                </button>
              ))}
            </div>
          </div>

          <button
            type="submit"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-bold text-sm transition-colors"
          >
            <Save className="w-4 h-4" />
            {t.profileSave}
          </button>
        </form>

        <div className="lg:col-span-5 bg-[#0d1426] border border-slate-800 rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Award className="w-4 h-4 text-amber-400" />
            <h2 className="text-lg font-bold font-display text-white">{t.navBadges}</h2>
          </div>
          {student.achievements.length === 0 ? (
            <p className="text-sm text-slate-400">
              {lang === 'fa'
                ? 'مراحل را کامل کنید تا نشان‌های افتخار شما اینجا ظاهر شوند.'
                : 'Complete stages to earn badges on your profile!'}
            </p>
          ) : (
            <div className="space-y-2.5">
              {student.achievements.map((id) => {
                const def = ACHIEVEMENTS.find((a) => a.id === id);
                if (!def) return null;
                const bt = getBadgeText(id);
                return (
                  <div
                    key={id}
                    className="p-3 rounded-xl bg-[#080d1a] border border-slate-800 flex items-center justify-between"
                  >
                    <div>
                      <p className="text-sm font-semibold text-white">{bt.title}</p>
                      <p className="text-xs text-slate-400">{bt.description}</p>
                    </div>
                    <span className="text-xs font-mono text-amber-300 shrink-0 ms-2">
                      +{def.xpBonus} XP
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
