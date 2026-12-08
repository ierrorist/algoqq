import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import type { AppView, StudentProfile } from '../types';
import { LanguageSlider } from './LanguageSlider';

interface TopNavProps {
  currentView: AppView;
  student: StudentProfile | null;
  onNavigate: (view: AppView) => void;
  onSwitchPlayer: () => void;
}

export function TopNav({ currentView, student, onNavigate, onSwitchPlayer }: TopNavProps) {
  const { t } = useLanguage();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems: { view: AppView; label: string }[] = student
    ? [
        { view: 'map', label: t.navStages },
        { view: 'scoreboard', label: t.navScoreboard },
        { view: 'achievements', label: t.navBadges },
        { view: 'victory', label: t.navCertificate },
        { view: 'profile', label: t.navProfile },
      ]
    : [];

  const handleNav = (view: AppView) => {
    setMobileOpen(false);
    onNavigate(view);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#080d1a]/90 backdrop-blur-md border-b border-slate-800/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          onClick={() => handleNav(student ? 'map' : 'landing')}
          className="text-lg font-bold font-display tracking-tight text-white hover:text-cyan-300 transition-colors whitespace-nowrap shrink-0"
        >
          {t.brand}
        </button>

        {/* Zone 2: Clean Single-Line Nav Links */}
        {navItems.length > 0 && (
          <nav className="hidden lg:flex items-center gap-6 text-sm font-medium">
            {navItems.map((item) => {
              const active =
                currentView === item.view || (currentView === 'game' && item.view === 'map');
              return (
                <button
                  key={item.view}
                  onClick={() => handleNav(item.view)}
                  className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                    active
                      ? 'text-cyan-300 border-cyan-400'
                      : 'text-slate-300 border-transparent hover:text-white hover:border-slate-600'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>
        )}

        {/* Zone 3: EN / Persian Slider + Player Switch */}
        <div className="flex items-center gap-3 shrink-0">
          <LanguageSlider />

          {student && (
            <button
              onClick={onSwitchPlayer}
              className="hidden lg:inline-flex items-center px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              {t.switchPlayer}
            </button>
          )}

          {student && (
            <button
              onClick={() => setMobileOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              className="lg:hidden p-2 rounded-xl bg-slate-900 border border-slate-700 text-slate-200"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          )}
        </div>
      </div>

      {/* Mobile Nav Drawer */}
      {mobileOpen && student && (
        <div className="lg:hidden border-t border-slate-800 bg-[#0b1224] px-4 py-4 space-y-2">
          {navItems.map((item) => (
            <button
              key={item.view}
              onClick={() => handleNav(item.view)}
              className={`block w-full text-start px-3 py-2.5 rounded-xl text-sm font-medium ${
                currentView === item.view
                  ? 'bg-cyan-500/15 text-cyan-300'
                  : 'text-slate-200 hover:bg-slate-800/70'
              }`}
            >
              {item.label}
            </button>
          ))}
          <div className="pt-2 border-t border-slate-800">
            <button
              onClick={() => {
                setMobileOpen(false);
                onSwitchPlayer();
              }}
              className="w-full px-4 py-2.5 rounded-xl bg-slate-800 text-slate-100 text-sm font-semibold"
            >
              {t.switchPlayer}
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
