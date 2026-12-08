import { useLanguage } from '../i18n/LanguageContext';
import { soundFx } from '../services/soundFx';

export function LanguageSlider() {
  const { lang, setLang } = useLanguage();
  const isFa = lang === 'fa';

  const handleToggle = () => {
    soundFx.click();
    setLang(isFa ? 'en' : 'fa');
  };

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isFa}
      aria-label="Switch language between English and Persian"
      onClick={handleToggle}
      dir="ltr"
      className="relative inline-flex items-center h-9 w-[114px] rounded-xl bg-[#0d1426] border border-slate-700/90 p-1 transition-colors hover:border-cyan-400/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 shrink-0"
    >
      {/* Sliding Thumb */}
      <span
        aria-hidden="true"
        className={`absolute top-1 left-1 h-7 w-[52px] rounded-lg bg-cyan-400 transition-transform duration-200 ease-out ${
          isFa ? 'translate-x-[52px]' : 'translate-x-0'
        }`}
      />
      <span
        className={`relative z-10 w-[52px] text-center text-xs font-bold tracking-wide transition-colors whitespace-nowrap ${
          !isFa ? 'text-slate-950' : 'text-slate-300'
        }`}
      >
        EN
      </span>
      <span
        className={`relative z-10 w-[52px] text-center text-xs font-bold transition-colors whitespace-nowrap ${
          isFa ? 'text-slate-950' : 'text-slate-300'
        }`}
      >
        فارسی
      </span>
    </button>
  );
}
