import { useMemo, useState } from 'react';
import { AchievementsPage } from './components/AchievementsPage';
import { AdventureMapPage } from './components/AdventureMapPage';
import { GameShell } from './components/games/GameShell';
import { LEVEL1_HINTS, Level1RobotPath } from './components/games/Level1RobotPath';
import { LEVEL2_HINTS, Level2LogicGates } from './components/games/Level2LogicGates';
import { LEVEL3_HINTS, Level3LoopFactory } from './components/games/Level3LoopFactory';
import { LEVEL4_HINTS, Level4TreasureHunter } from './components/games/Level4TreasureHunter';
import { LEVEL5_HINTS, Level5DebuggingLab } from './components/games/Level5DebuggingLab';
import { LEVEL6_HINTS, Level6PatternMatrix } from './components/games/Level6PatternMatrix';
import { LEVEL7_HINTS, Level7FinalBoss } from './components/games/Level7FinalBoss';
import { LandingPage } from './components/LandingPage';
import { ProfilePage } from './components/ProfilePage';
import { ScoreboardPage } from './components/ScoreboardPage';
import { TopNav } from './components/TopNav';
import { VictoryReportPage } from './components/VictoryReportPage';
import { useLanguage } from './i18n/LanguageContext';
import { computeSequentialUnlocks, playerStore } from './services/playerStore';
import type {
  AppView,
  AvatarId,
  GameCompletionPayload,
  StudentProfile,
} from './types';

export default function App() {
  const { t } = useLanguage();

  const [student, setStudent] = useState<StudentProfile | null>(() =>
    playerStore.getActivePlayer()
  );
  const [savedPlayers, setSavedPlayers] = useState<StudentProfile[]>(() =>
    playerStore.listSavedPlayers()
  );
  const [view, setView] = useState<AppView>(() =>
    playerStore.getActivePlayer() ? 'map' : 'landing'
  );
  const [activeLevel, setActiveLevel] = useState<number>(1);
  const [storeTick, setStoreTick] = useState(0);

  const unlocks = useMemo(
    () => computeSequentialUnlocks(student?.completedLevels ?? []),
    [student]
  );

  const levelResults = useMemo(
    () => (student ? playerStore.getPlayerResults(student.uid) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [student, storeTick]
  );

  const leaderboard = useMemo(
    () => playerStore.getLeaderboard(),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [student, storeTick]
  );

  const refreshSaved = () => {
    setSavedPlayers(playerStore.listSavedPlayers());
    setStoreTick((n) => n + 1);
  };

  const handleStartNewPlayer = (name: string, avatarId: AvatarId) => {
    const created = playerStore.createPlayer(name, avatarId);
    setStudent(created);
    setActiveLevel(1);
    setView('game');
    refreshSaved();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleResumePlayer = (uid: string) => {
    const loaded = playerStore.selectPlayer(uid);
    if (!loaded) return;
    setStudent(loaded);
    setView('map');
    refreshSaved();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSwitchPlayer = () => {
    playerStore.clearActivePlayer();
    setStudent(null);
    setView('landing');
    refreshSaved();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNavigate = (nextView: AppView) => {
    if (!student && nextView !== 'landing') {
      setView('landing');
      return;
    }
    setView(nextView);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePlayLevel = (level: number) => {
    const status = unlocks.find((u) => u.level === level);
    if (!status?.unlocked) return;
    setActiveLevel(level);
    setView('game');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleGameCompletion = async (payload: GameCompletionPayload) => {
    if (!student) throw new Error('No active player.');
    const saved = playerStore.saveLevelCompletion(student, payload);
    setStudent(saved.updatedStudent);
    refreshSaved();

    const nextUnlocks = computeSequentialUnlocks(saved.updatedStudent.completedLevels);
    const nextLvlUnlock = nextUnlocks.find((u) => u.level === payload.level + 1);

    return {
      breakdown: saved.breakdown,
      leveledUp: saved.leveledUp,
      newlyUnlockedBadges: saved.newlyUnlockedBadges,
      newPlayerLevel: saved.updatedStudent.playerLevel,
      allSevenComplete: saved.updatedStudent.completedLevels.length >= 7,
      nextLevelUnlocked: Boolean(nextLvlUnlock?.unlocked),
    };
  };

  const handleSaveProfile = (name: string, avatarId: AvatarId) => {
    if (!student) return;
    const updated = playerStore.updatePlayerIdentity(student.uid, name, avatarId);
    setStudent(updated);
    refreshSaved();
  };

  const hintsByLevel: Record<number, string[]> = {
    1: LEVEL1_HINTS,
    2: LEVEL2_HINTS,
    3: LEVEL3_HINTS,
    4: LEVEL4_HINTS,
    5: LEVEL5_HINTS,
    6: LEVEL6_HINTS,
    7: LEVEL7_HINTS,
  };

  return (
    <div className="min-h-screen bg-[#080d1a] text-slate-100 flex flex-col">
      <TopNav
        currentView={view}
        student={student}
        onNavigate={handleNavigate}
        onSwitchPlayer={handleSwitchPlayer}
      />

      <main className="flex-1">
        {view === 'landing' && (
          <LandingPage
            savedPlayers={savedPlayers}
            onStartNewPlayer={handleStartNewPlayer}
            onResumePlayer={handleResumePlayer}
          />
        )}

        {view === 'map' && student && (
          <AdventureMapPage
            student={student}
            unlocks={unlocks}
            onPlayLevel={handlePlayLevel}
            onOpenVictory={() => handleNavigate('victory')}
          />
        )}

        {view === 'game' && student && (
          <GameShell
            key={activeLevel}
            level={activeLevel}
            bestScore={student.bestScores[String(activeLevel)] || 0}
            hints={hintsByLevel[activeLevel] || LEVEL1_HINTS}
            onBack={() => handleNavigate('map')}
            onGoToNextLevel={(nextLvl) => {
              setActiveLevel(nextLvl);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onGoToVictory={() => handleNavigate('victory')}
            onSubmitCompletion={handleGameCompletion}
          >
            {({ incrementAttempt, completeLevel, resetSignal }) => (
              <>
                {activeLevel === 1 && (
                  <Level1RobotPath
                    incrementAttempt={incrementAttempt}
                    completeLevel={completeLevel}
                    resetSignal={resetSignal}
                  />
                )}
                {activeLevel === 2 && (
                  <Level2LogicGates
                    incrementAttempt={incrementAttempt}
                    completeLevel={completeLevel}
                    resetSignal={resetSignal}
                  />
                )}
                {activeLevel === 3 && (
                  <Level3LoopFactory
                    incrementAttempt={incrementAttempt}
                    completeLevel={completeLevel}
                    resetSignal={resetSignal}
                  />
                )}
                {activeLevel === 4 && (
                  <Level4TreasureHunter
                    incrementAttempt={incrementAttempt}
                    completeLevel={completeLevel}
                    resetSignal={resetSignal}
                  />
                )}
                {activeLevel === 5 && (
                  <Level5DebuggingLab
                    incrementAttempt={incrementAttempt}
                    completeLevel={completeLevel}
                    resetSignal={resetSignal}
                  />
                )}
                {activeLevel === 6 && (
                  <Level6PatternMatrix
                    incrementAttempt={incrementAttempt}
                    completeLevel={completeLevel}
                    resetSignal={resetSignal}
                  />
                )}
                {activeLevel === 7 && (
                  <Level7FinalBoss
                    incrementAttempt={incrementAttempt}
                    completeLevel={completeLevel}
                    resetSignal={resetSignal}
                  />
                )}
              </>
            )}
          </GameShell>
        )}

        {view === 'scoreboard' && student && (
          <ScoreboardPage
            student={student}
            levelResults={levelResults}
            leaderboard={leaderboard}
            onPlayLevel={handlePlayLevel}
          />
        )}

        {view === 'achievements' && student && <AchievementsPage student={student} />}

        {view === 'profile' && student && (
          <ProfilePage student={student} onSaveProfile={handleSaveProfile} />
        )}

        {view === 'victory' && student && (
          <VictoryReportPage
            student={student}
            onBackToMap={() => handleNavigate('map')}
          />
        )}
      </main>

      <footer className="border-t border-slate-800/80 py-6 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
          <span>{t.footerTagline}</span>
          <div className="flex items-center gap-4">
            {student && (
              <button
                onClick={() => handleNavigate('profile')}
                className="hover:text-slate-300 transition-colors"
              >
                {student.fullName}
              </button>
            )}
            <span>{t.footerSub}</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
