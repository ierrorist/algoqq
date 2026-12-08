import { useMemo } from 'react';
import {
  Award,
  CheckCircle2,
  Download,
  Lock,
  Map,
  Printer,
  ShieldCheck,
  Trophy,
} from 'lucide-react';
import { ACHIEVEMENTS, APP_IMAGES, computePlayerLevel, LEVELS } from '../data/campaignData';
import { useLanguage } from '../i18n/LanguageContext';
import { soundFx } from '../services/soundFx';
import type { StudentProfile } from '../types';

interface VictoryReportPageProps {
  student: StudentProfile;
  onBackToMap: () => void;
}

export function VictoryReportPage({ student, onBackToMap }: VictoryReportPageProps) {
  const { lang, t, getLevelText, getBadgeText } = useLanguage();
  const isAllSevenComplete = student.completedLevels.length >= 7;
  const lvlInfo = computePlayerLevel(student.xp);
  const avgScore = Math.round(student.totalScore / 7);

  const overallRank = useMemo(() => {
    if (lang === 'fa') {
      if (student.totalScore >= 6400) return 'معمار ارشد الگوریتم';
      if (student.totalScore >= 5600) return 'استاد تفکر محاسباتی';
      if (student.totalScore >= 4500) return 'مهندس الگوریتم';
      return 'فارغ‌التحصیل تأییدشده دوره';
    }
    if (student.totalScore >= 6400) return 'Grand Algorithm Architect';
    if (student.totalScore >= 5600) return 'Master Computational Thinker';
    if (student.totalScore >= 4500) return 'Senior Puzzle Engineer';
    return 'Certified Course Graduate';
  }, [lang, student.totalScore]);

  const certId = useMemo(() => {
    const hash = student.uid
      .split('')
      .reduce((acc, ch) => (acc * 31 + ch.charCodeAt(0)) % 999999, 1024);
    return `AQ-${new Date().getFullYear()}-${String(hash).padStart(6, '0')}`;
  }, [student.uid]);

  const issuedDate = new Date(student.updatedAtMs || Date.now()).toLocaleDateString(
    lang === 'fa' ? 'fa-IR' : 'en-US',
    { year: 'numeric', month: 'long', day: 'numeric' }
  );

  const handleDownloadPng = () => {
    soundFx.click();
    const canvas = document.createElement('canvas');
    canvas.width = 1600;
    canvas.height = 1120;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const bgGrad = ctx.createLinearGradient(0, 0, 1600, 1120);
    bgGrad.addColorStop(0, '#080d1a');
    bgGrad.addColorStop(0.5, '#0f172a');
    bgGrad.addColorStop(1, '#091124');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 1600, 1120);

    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 4;
    ctx.strokeRect(42, 42, 1516, 1036);
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2;
    ctx.strokeRect(60, 60, 1480, 1000);

    ctx.fillStyle = '#38bdf8';
    for (const [cx, cy] of [
      [42, 42],
      [1540, 42],
      [42, 1060],
      [1540, 1060],
    ]) {
      ctx.fillRect(cx, cy, 18, 18);
    }

    ctx.textAlign = 'center';
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 24px Outfit, Vazirmatn, sans-serif';
    ctx.fillText(t.certHeader, 800, 130);

    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 62px Outfit, Vazirmatn, sans-serif';
    ctx.fillText(t.certTitle, 800, 210);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '24px Plus Jakarta Sans, Vazirmatn, sans-serif';
    ctx.fillText(t.certPresentedTo, 800, 275);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 56px Outfit, Vazirmatn, sans-serif';
    ctx.fillText(student.fullName, 800, 355);

    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(320, 388);
    ctx.lineTo(1280, 388);
    ctx.stroke();

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '22px Plus Jakarta Sans, Vazirmatn, sans-serif';
    ctx.fillText(
      lang === 'fa'
        ? `تکمیل موفقیت‌آمیز هر ۷ مرحله ماجراجویی الگوریتم · رتبه: ${overallRank}`
        : `Successfully completed all 7 stages of Algorithm Quest · Rank: ${overallRank}`,
      800,
      434
    );

    ctx.fillStyle = '#0a1224';
    ctx.fillRect(110, 470, 1380, 405);
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 2;
    ctx.strokeRect(110, 470, 1380, 405);

    ctx.textAlign = lang === 'fa' ? 'right' : 'left';
    const xBase = lang === 'fa' ? 1450 : 150;
    const xScore = lang === 'fa' ? 150 : 1450;

    ctx.fillStyle = '#22d3ee';
    ctx.font = 'bold 22px Outfit, Vazirmatn, sans-serif';
    ctx.fillText(t.certStagesTitle, xBase, 514);

    LEVELS.forEach((lvl, idx) => {
      const y = 558 + idx * 44;
      const lt = getLevelText(lvl.level);
      const sc = student.bestScores[String(lvl.level)] || 0;
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 19px Plus Jakarta Sans, Vazirmatn, sans-serif';
      ctx.textAlign = lang === 'fa' ? 'right' : 'left';
      ctx.fillText(`${lt.dayLabel} — ${lt.title} (${lt.topic})`, xBase, y);

      ctx.fillStyle = '#34d399';
      ctx.font = 'bold 19px JetBrains Mono, monospace';
      ctx.textAlign = lang === 'fa' ? 'left' : 'right';
      ctx.fillText(`${sc} / 1000`, xScore, y);
    });

    ctx.textAlign = 'left';
    ctx.fillStyle = '#94a3b8';
    ctx.font = '18px JetBrains Mono, monospace';
    ctx.fillText(`${t.certFinalScore}: ${student.totalScore} / 7000`, 120, 950);
    ctx.fillText(`${t.certId}: ${certId}`, 120, 990);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 22px Outfit, Vazirmatn, sans-serif';
    ctx.fillText(t.certDirector, 1480, 950);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '18px Plus Jakarta Sans, Vazirmatn, sans-serif';
    ctx.fillText(`${t.certDate}: ${issuedDate}`, 1480, 990);

    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `Algorithm-Quest-Certificate-${student.fullName}.png`;
    a.click();
  };

  if (!isAllSevenComplete) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6">
        <div className="bg-[#0d1426] border border-slate-800 rounded-2xl p-8 text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-slate-900 border border-slate-700 text-amber-300 flex items-center justify-center mx-auto">
            <Lock className="w-7 h-7" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold font-display text-white">
            {t.certLockedHeading}
          </h1>
          <p className="text-sm text-slate-300 max-w-2xl mx-auto leading-relaxed">
            {t.certLockedSub}
          </p>

          <div className="max-w-xl mx-auto pt-4 space-y-2 text-start">
            {LEVELS.map((lvl) => {
              const done = student.completedLevels.includes(lvl.level);
              const lt = getLevelText(lvl.level);
              return (
                <div
                  key={lvl.level}
                  className={`px-4 py-3 rounded-xl border flex items-center justify-between text-sm ${
                    done
                      ? 'bg-emerald-950/30 border-emerald-500/40 text-emerald-100'
                      : 'bg-[#080d1a] border-slate-800 text-slate-400'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    {done ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    ) : (
                      <Lock className="w-4 h-4 text-slate-600 shrink-0" />
                    )}
                    <span>
                      <strong className="font-mono text-xs text-cyan-300 me-2">
                        {lt.dayLabel}
                      </strong>
                      {lt.title} · <span className="text-xs text-slate-400">{lt.topic}</span>
                    </span>
                  </div>
                  <span className="font-mono text-xs tabular-nums">
                    {done ? `${student.bestScores[String(lvl.level)] || 0}/1000` : '—'}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="pt-4">
            <button
              onClick={onBackToMap}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-bold text-sm"
            >
              <Map className="w-4 h-4" />
              {t.certReturnMap}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Action Toolbar */}
      <div className="no-print flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2 text-xs font-semibold text-amber-300">
          <Trophy className="w-4 h-4" />
          <span>
            {t.certVerified} · {overallRank}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={handleDownloadPng}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-bold text-xs transition-colors whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            {t.certDownloadPng}
          </button>
          <button
            onClick={() => {
              soundFx.click();
              window.print();
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-semibold text-xs transition-colors whitespace-nowrap"
          >
            <Printer className="w-4 h-4" />
            {t.certPrint}
          </button>
          <button
            onClick={onBackToMap}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-700 text-slate-300 hover:text-white text-xs font-semibold whitespace-nowrap"
          >
            <Map className="w-4 h-4" />
            {t.backMap}
          </button>
        </div>
      </div>

      {/* Official Framed Certificate of Completion */}
      <article className="relative rounded-2xl p-1.5 bg-gradient-to-br from-cyan-400/50 via-amber-400/50 to-violet-500/50 shadow-2xl">
        <div className="rounded-[14px] bg-[#0a1020] border border-amber-400/35 p-6 sm:p-10 space-y-8">
          <div className="text-center space-y-4">
            <img
              src={APP_IMAGES.victoryEmblem}
              alt="Algorithm Quest Official Certificate Crest"
              referrerPolicy="no-referrer"
              className="w-28 h-28 rounded-2xl object-cover mx-auto border border-amber-400/50 shadow-lg shadow-cyan-500/20"
            />
            <p className="text-xs font-semibold tracking-widest text-cyan-300">
              {t.certHeader}
            </p>
            <h1 className="text-3xl sm:text-5xl font-extrabold font-display text-amber-300">
              {t.certTitle}
            </h1>
            <p className="text-sm text-slate-400">{t.certPresentedTo}</p>
            <div className="py-2">
              <p className="text-3xl sm:text-5xl font-bold font-display text-white">
                {student.fullName}
              </p>
              <p className="text-sm font-mono text-cyan-300 mt-1.5">{overallRank}</p>
            </div>
            <p className="text-sm text-slate-300 max-w-2xl mx-auto leading-relaxed">
              {t.certCompletionStatement}
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono tabular-nums text-center">
            <div className="p-3.5 rounded-xl bg-[#0d162c] border border-slate-800">
              <span className="text-[11px] font-sans text-slate-400 block mb-1">
                {t.certFinalScore}
              </span>
              <strong className="text-lg text-cyan-300">{student.totalScore} / 7000</strong>
            </div>
            <div className="p-3.5 rounded-xl bg-[#0d162c] border border-slate-800">
              <span className="text-[11px] font-sans text-slate-400 block mb-1">
                {t.certAvgScore}
              </span>
              <strong className="text-lg text-white">{avgScore} / 1000</strong>
            </div>
            <div className="p-3.5 rounded-xl bg-[#0d162c] border border-slate-800">
              <span className="text-[11px] font-sans text-slate-400 block mb-1">
                {t.certDate}
              </span>
              <strong className="text-sm text-slate-100 font-sans">{issuedDate}</strong>
            </div>
            <div className="p-3.5 rounded-xl bg-[#0d162c] border border-slate-800">
              <span className="text-[11px] font-sans text-slate-400 block mb-1">
                {t.certId}
              </span>
              <strong className="text-sm text-amber-300">{certId}</strong>
            </div>
          </div>

          <div className="space-y-4 pt-2 border-t border-slate-800/90">
            <div>
              <h2 className="text-lg font-bold font-display text-white flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-emerald-400" />
                {t.certStagesTitle}
              </h2>
              <p className="text-xs text-slate-400 mt-1">{t.certStagesSubtitle}</p>
            </div>

            <div className="grid grid-cols-1 gap-3">
              {LEVELS.map((lvl) => {
                const lt = getLevelText(lvl.level);
                const score = student.bestScores[String(lvl.level)] || 0;
                return (
                  <div
                    key={lvl.level}
                    className="p-4 rounded-xl bg-[#0d162c] border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                        <span style={{ color: lvl.accentHex }} className="font-mono font-bold">
                          {lt.dayLabel}
                        </span>
                        <span className="font-bold text-white text-sm">{lt.title}</span>
                        <span aria-hidden="true" className="text-slate-600">
                          ·
                        </span>
                        <span className="text-cyan-300 font-medium">{lt.topic}</span>
                      </div>
                      <p className="text-xs text-slate-300 leading-relaxed ps-6">
                        {lt.learnedSummary}
                      </p>
                    </div>
                    <div className="ps-6 sm:ps-0 shrink-0 font-mono text-sm font-bold text-emerald-300 tabular-nums">
                      {score} / 1000
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {student.achievements.length > 0 && (
            <div className="pt-4 border-t border-slate-800/90">
              <p className="text-xs font-semibold text-amber-300 mb-2.5 flex items-center gap-1.5">
                <Award className="w-4 h-4" />
                {t.navBadges} ({student.achievements.length}/{ACHIEVEMENTS.length}) · Lv.{' '}
                {lvlInfo.level}
              </p>
              <div className="flex flex-wrap gap-2">
                {student.achievements.map((id) => (
                  <span
                    key={id}
                    className="px-3 py-1 rounded-lg bg-[#0d162c] border border-cyan-500/30 text-xs font-medium text-cyan-200"
                  >
                    {getBadgeText(id).title}
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="pt-6 border-t border-slate-800/90 flex flex-wrap items-end justify-between gap-6">
            <div>
              <p className="font-display italic text-xl text-cyan-200 mb-1">Algorithm Quest</p>
              <div className="w-48 h-px bg-slate-700 mb-1.5" />
              <p className="text-xs text-slate-400">{t.certDirector}</p>
            </div>
            <div className="text-end font-mono text-xs text-slate-500">
              <p>{certId}</p>
              <p>{issuedDate}</p>
            </div>
          </div>
        </div>
      </article>
    </div>
  );
}
