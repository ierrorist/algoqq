import React, { createContext, useContext, useEffect, useState } from 'react';

export type Language = 'en' | 'fa';

const LANG_STORAGE_KEY = 'algorithm_quest_lang';

export interface LocalizedLevelText {
  dayLabel: string;
  title: string;
  sectorName: string;
  topic: string;
  shortDesc: string;
  storyBrief: string;
  learnedSummary: string;
}

export interface LocalizedBadgeText {
  title: string;
  description: string;
}

const LEVEL_TRANSLATIONS: Record<Language, Record<number, LocalizedLevelText>> = {
  en: {
    1: {
      dayLabel: 'Stage 1',
      title: 'Compute It: Live Interpreter',
      sectorName: 'Execution Grid',
      topic: 'Sequential Execution & Control Flow',
      shortDesc: 'Become the computer! Read live code and press arrow keys to execute every line.',
      storyBrief:
        'In Compute It mode, YOU are the processor. Watch the glowing code line and press the matching Arrow / WASD keys for every sequence, repeat loop, color if/else, and while rule.',
      learnedSummary:
        'Traced live code step-by-step like a real interpreter—executing sequences, repeat loops, color if/else branches, and while(not color) loops.',
    },
    2: {
      dayLabel: 'Stage 2',
      title: "Little Dot's Color Adventure",
      sectorName: 'Chroma Chambers',
      topic: 'Conditionals & State Rules',
      shortDesc: 'Guide Little Dot through paint pads, MATCH/NOT color gates, and linked switches.',
      storyBrief:
        'Move Little Dot with Arrow keys or clicks. Step on paint pads to change state, pass MATCH and NOT color gates, and trigger linked switches to open the exit.',
      learnedSummary:
        'Managed dynamic program state by transforming Little Dot’s color, satisfying MATCH and NOT barriers, and coordinating dual-switch AND bridges.',
    },
    3: {
      dayLabel: 'Stage 3',
      title: 'Parabox: Boxes Inside Boxes',
      sectorName: 'Recursive Vault',
      topic: 'Recursion & Spatial Sokoban',
      shortDesc: 'Push crates into and out of glowing portal boxes—and walk inside boxes yourself!',
      storyBrief:
        'Inspired by Patrick’s Parabox: glowing portal boxes contain entire playable rooms inside them. Brace a box against a wall to walk inside, push crates in or out, and fill every goal.',
      learnedSummary:
        'Solved recursive spatial puzzles by entering nested box worlds, transporting crates across container boundaries, and coordinating inner and outer goals.',
    },
    4: {
      dayLabel: 'Stage 4',
      title: 'Loop Automaton',
      sectorName: 'Pattern Foundry',
      topic: 'Loops & Reusable Functions',
      shortDesc: 'Illuminate every blue target tile using compact Repeat blocks and F1 subroutines.',
      storyBrief:
        'Command slots are limited! Discover the repeating geometric pattern, encode it in Repeat blocks or your reusable F1 function, and run your Dot Bot to light every target tile.',
      learnedSummary:
        'Decomposed geometric patterns into compact Repeat loops and reusable F1 subroutines under strict instruction memory budgets.',
    },
    5: {
      dayLabel: 'Stage 5',
      title: 'Signal Router',
      sectorName: 'Boolean Circuit',
      topic: 'Logic Gates (AND, OR, NOT, XOR)',
      shortDesc: 'Wire glowing logic gates directly on the grid so every truth-table test passes.',
      storyBrief:
        'Click gate sockets on the board to cycle between AND, OR, NOT, and XOR. Your circuit must produce the exact required output across every simultaneous truth-table test case.',
      learnedSummary:
        'Constructed multi-gate boolean circuits using AND, OR, NOT, and XOR operators verified across complete input truth tables.',
    },
    6: {
      dayLabel: 'Stage 6',
      title: 'Code Breaker: Live Debug',
      sectorName: 'Diagnostics Grid',
      topic: 'Debugging & Error Tracing',
      shortDesc: 'Watch a broken script fail on the live grid, click faulty instructions to patch them, and re-run.',
      storyBrief:
        'Run the buggy program and watch Little Dot hit walls or miss stars. Click highlighted editable tokens directly in the code to fix loop counts, turns, and conditions.',
      learnedSummary:
        'Observed live runtime failures to locate and patch off-by-one repeat counts, inverted turns, and flipped color conditions.',
    },
    7: {
      dayLabel: 'Stage 7',
      title: 'The Grand Nexus',
      sectorName: 'Prism Core',
      topic: 'Comprehensive Algorithmic Mastery',
      shortDesc: 'Conquer three finale acts combining Compute It, Recursive Parabox, and Loop Automaton.',
      storyBrief:
        'Unite everything you have learned across three crisp finale acts—live Compute It execution, a recursive Parabox core delivery, and a compact F1 loop sequence—to unlock your Certificate!',
      learnedSummary:
        'Combined live control-flow tracing, recursive box-in-box problem solving, and subroutine loop optimization to complete the full seven-stage course.',
    },
  },
  fa: {
    1: {
      dayLabel: 'مرحله ۱',
      title: 'کامپیوتر شو! (Compute It)',
      sectorName: 'شبکه اجرا',
      topic: 'اجرای ترتیبی و جریان کنترل',
      shortDesc: 'تو خودِ کامپیوتر هستی! کد زنده را بخوان و با کلیدهای جهت‌دار هر خط را اجرا کن.',
      storyBrief:
        'در این بازی تو نقش پردازنده را داری! به خط روشن‌شده در کد نگاه کن و با کلیدهای جهت‌دار (یا دکمه‌های صفحه) هر دستور حرکت، حلقه repeat، شرط رنگ if/else و while را دقیقاً اجرا کن.',
      learnedSummary:
        'ردیابی و اجرای گام‌به‌گام کد مانند یک مفسر واقعی؛ شامل دستورهای ترتیبی، حلقه‌های تکرار، شرط‌های رنگی if/else و حلقه while.',
    },
    2: {
      dayLabel: 'مرحله ۲',
      title: 'ماجراجویی نقطه کوچک (Little Dot)',
      sectorName: 'تالارهای رنگ',
      topic: 'شرط‌ها و تغییر وضعیت',
      shortDesc: 'نقطه کوچک را میان کاشی‌های رنگ، دروازه‌های هم‌رنگ و غیرهم‌رنگ (NOT) و کلیدها هدایت کن.',
      storyBrief:
        'نقطه کوچک را با کلیدهای جهت‌دار یا کلیک حرکت بده. روی پدهای رنگ برو تا رنگت عوض شود، از دروازه‌های شرطی (هم‌رنگ و NOT) عبور کن و کلیدها را فعال کن.',
      learnedSummary:
        'مدیریت وضعیت پویا در الگوریتم، تغییر رنگ نقطه، عبور از موانع شرطی MATCH و NOT و هماهنگی کلیدهای ترکیبی AND.',
    },
    3: {
      dayLabel: 'مرحله ۳',
      title: 'پاراباکس: جعبه درون جعبه',
      sectorName: 'خزانه بازگشتی',
      topic: 'بازگشت (Recursion) و منطق فضایی',
      shortDesc: 'جعبه‌ها را به درون و بیرون جعبه‌های پورتال هل بده و خودت وارد دنیای داخل جعبه شو!',
      storyBrief:
        'با الهام از بازی Patrick’s Parabox: برخی جعبه‌ها یک اتاق کامل درون خود دارند! جعبه پورتال را به دیوار تکیه بده تا واردش شوی، مکعب‌ها را به داخل یا بیرون هل بدهی و همه اهداف را پر کنی.',
      learnedSummary:
        'حل معماهای فضایی بازگشتی با ورود به جهان‌های تو در تو، جابه‌جایی مکعب‌ها میان مرز جعبه‌ها و هماهنگی اهداف داخلی و بیرونی.',
    },
    4: {
      dayLabel: 'مرحله ۴',
      title: 'خودکارساز حلقه',
      sectorName: 'کارگاه الگو',
      topic: 'حلقه‌ها و توابع قابل استفاده مجدد',
      shortDesc: 'همه کاشی‌های آبی را با حلقه‌های فشرده Repeat و تابع F1 روشن کن.',
      storyBrief:
        'تعداد خانه‌های حافظه محدود است! الگوی تکراری مسیر را کشف کن، آن را در حلقه تکرار یا تابع F1 قرار بده و ربات را اجرا کن تا همه کاشی‌های هدف روشن شوند.',
      learnedSummary:
        'تجزیه الگوهای هندسی به حلقه‌های فشرده Repeat و زیربرنامه‌های قابل استفاده مجدد F1 در چارچوب محدودیت حافظه.',
    },
    5: {
      dayLabel: 'مرحله ۵',
      title: 'مسیریاب سیگنال',
      sectorName: 'مدار منطقی',
      topic: 'دروازه‌های منطقی (AND, OR, NOT, XOR)',
      shortDesc: 'دروازه‌های منطقی را مستقیم روی مدار تنظیم کن تا همه حالت‌های جدول درستی پاس شوند.',
      storyBrief:
        'روی جایگاه دروازه‌ها کلیک کن تا بین AND، OR، NOT و XOR جابه‌جا شوند. مدار تو باید در همه حالت‌های ورودی به‌صورت هم‌زمان خروجی دقیق و درست تولید کند.',
      learnedSummary:
        'ساخت مدارهای منطقی چندمرحله‌ای با عملگرهای AND، OR، NOT و XOR و اعتبارسنجی آن‌ها در تمام حالت‌های جدول درستی.',
    },
    6: {
      dayLabel: 'مرحله ۶',
      title: 'کدشکن: خطایابی زنده',
      sectorName: 'آزمایشگاه عیب‌یابی',
      topic: 'خطایابی و ردیابی اشکال',
      shortDesc: 'اجرای برنامه خراب را روی صفحه ببین، روی دستورهای اشتباه کلیک کن تا اصلاح شوند و دوباره اجرا کن.',
      storyBrief:
        'برنامه معیوب را اجرا کن و ببین نقطه کوچک کجا به دیوار می‌خورد یا ستاره را جا می‌گذارد. مستقیم روی بخش‌های قابل ویرایش کد کلیک کن تا تعداد حلقه، جهت چرخش یا شرط رنگ را درست کنی.',
      learnedSummary:
        'تحلیل خطاهای زمان اجرا به‌صورت زنده و اصلاح اشتباهات شمارنده حلقه، جهت چرخش و شرط‌های وارونه.',
    },
    7: {
      dayLabel: 'مرحله ۷',
      title: 'هسته نهایی نکسوس',
      sectorName: 'مرکز منشور',
      topic: 'تسلط جامع الگوریتمی',
      shortDesc: 'سه پرده پایانی شامل Compute It، پاراباکس بازگشتی و خودکارساز حلقه را فتح کن.',
      storyBrief:
        'تمام مهارت‌هایی که آموختی را در سه چالش نهایی پیوسته ترکیب کن تا هسته نکسوس آزاد شود و گواهی‌نامه رسمی پایان دوره را به نام خودت دریافت کنی!',
      learnedSummary:
        'ترکیب ردیابی زنده کد، حل مسئله بازگشتی جعبه در جعبه و بهینه‌سازی با توابع و حلقه‌ها برای تکمیل کامل دوره هفت‌مرحله‌ای.',
    },
  },
};

const BADGE_TRANSLATIONS: Record<Language, Record<string, LocalizedBadgeText>> = {
  en: {
    first_mission: { title: 'First Algorithm', description: 'Complete Stage 1 and execute your first live code sequence.' },
    logic_master: { title: 'Color Pathfinder', description: 'Master color states and conditional gates in Little Dot’s Adventure.' },
    parabox_explorer: { title: 'Parabox Architect', description: 'Enter recursive boxes and solve all three Parabox puzzles.' },
    loop_genius: { title: 'Loop Automator', description: 'Solve Loop Automaton using compact Repeat and F1 subroutines.' },
    circuit_engineer: { title: 'Boolean Architect', description: 'Wire all Signal Router logic gates across every test vector.' },
    debug_detective: { title: 'Live Debugger', description: 'Diagnose and patch every broken script in Code Breaker.' },
    speed_runner: { title: 'Swift Thinker', description: 'Clear any stage cleanly in under 2.5 minutes.' },
    seven_day_champion: { title: 'Certified Algorithmist', description: 'Complete all seven stages and unlock your Course Completion Certificate.' },
  },
  fa: {
    first_mission: { title: 'اولین الگوریتم', description: 'مرحله ۱ را کامل کنید و اولین کد زنده را اجرا کنید.' },
    logic_master: { title: 'راه‌یاب رنگ‌ها', description: 'بر وضعیت رنگ و دروازه‌های شرطی در ماجراجویی نقطه کوچک مسلط شوید.' },
    parabox_explorer: { title: 'معمار پاراباکس', description: 'وارد جعبه‌های بازگشتی شوید و هر سه معمای پاراباکس را حل کنید.' },
    loop_genius: { title: 'استاد حلقه‌ها', description: 'خودکارساز حلقه را با حلقه‌های فشرده و تابع F1 کامل کنید.' },
    circuit_engineer: { title: 'مهندس منطق', description: 'تمام دروازه‌های مدار مسیریاب سیگنال را در همه تست‌ها درست تنظیم کنید.' },
    debug_detective: { title: 'کارآگاه خطایابی', description: 'همه برنامه‌های معیوب در کدشکن را پیدا و اصلاح کنید.' },
    speed_runner: { title: 'ذهن سریع', description: 'یک مرحله را در کمتر از ۲.۵ دقیقه با موفقیت کامل کنید.' },
    seven_day_champion: { title: 'الگوریتم‌دان تأییدشده', description: 'هر هفت مرحله را کامل کنید و گواهی‌نامه پایان دوره را دریافت کنید.' },
  },
};

const UI_STRINGS = {
  en: {
    brand: 'Algorithm Quest',
    navStages: 'Stages',
    navScoreboard: 'Scores',
    navBadges: 'Badges',
    navCertificate: 'Certificate',
    navProfile: 'Player',
    switchPlayer: 'Switch Player',
    startPlaying: 'Start Playing',

    // Welcome / Name Entry (Zero Login!)
    heroKicker: '7 Interactive Logic & Puzzle Stages · Play Real, No Login Needed',
    heroTitle: 'Play real logic puzzles. Master algorithms. Earn your certificate.',
    heroBody:
      'Step into seven handcrafted computational thinking games inspired by Compute It, Little Dot Adventure, and Patrick’s Parabox. Type your name below to start Stage 1 right away—every stage unlocks the next until you complete the course and receive your personalized certificate.',
    nameEntryTitle: 'Enter Your Name to Play',
    nameEntrySubtitle: 'Your name will appear on your official Certificate of Completion once you finish all 7 stages.',
    nameLabel: 'Your Name',
    namePlaceholder: 'Type your name (e.g. Sara, Ali, Maya)...',
    colorLabel: 'Pick Your Dot Color',
    startBtn: 'Start Stage 1 Adventure',
    continueAs: 'Continue Saved Journey',
    nameRequiredError: 'Please type your name to begin.',
    pillar1Title: 'Sequential Progression',
    pillar1Body: 'Start on Stage 1 and beat each puzzle world in order to unlock the next challenge.',
    pillar2Title: 'Tactile Puzzle Craft',
    pillar2Body: 'Real keyboard & click gameplay inspired by Compute It, Little Dot Adventure, and Patrick’s Parabox.',
    pillar3Title: '1,000-Point Mastery',
    pillar3Body: 'Earn efficiency, no-hint, and perfect bonuses on every stage. Your best score is always saved.',
    pillar4Title: 'Official Course Certificate',
    pillar4Body: 'Complete all 7 stages to unlock your printable & downloadable Certificate showing everything you learned.',
    roadmapKicker: 'The 7-Stage Curriculum',
    roadmapTitle: 'Seven Distinct Algorithmic Puzzle Worlds',
    roadmapSub: 'Finish Stage 1 to unlock Stage 2, all the way to Stage 7 and your Certificate.',
    maxPts: 'Max 1000 pts',

    // Adventure Map
    welcomeBack: 'Ready to play,',
    progressLabel: 'Course Progress',
    of7: 'of 7',
    campaignScore: 'Total Score',
    missionsCleared: 'Stages Cleared',
    openCertBtn: 'Open Certificate',
    certLockedBtn: 'Certificate',
    dossierTitle: 'Seven Sequential Puzzle Stages',
    readyLaunch: 'Play Now',
    replayHigher: 'Replay Stage',
    startMission: 'Play Stage',
    completePrevFirst: 'Complete Stage {prev} first',
    lockedPrereqBanner: 'Finish Stage {prev} ({prevTitle}) first to unlock Stage {level}.',
    certBannerTitle: 'Course Completion Certificate',
    certBannerUnlocked: 'All 7 stages completed! Your official Certificate of Completion is ready to view, print, or download.',
    certBannerLocked: 'Complete all 7 stages in order ({done}/7 cleared) to unlock your personalized Certificate of Completion.',

    // Game Shell & Shared Game Controls
    backMap: 'Stages',
    bestLabel: 'Best',
    hintLabel: 'Hint',
    hintsTitle: 'Stage Hints · Using hints trims the 100-point No-Hint Bonus',
    hide: 'Hide',
    levelCleared: 'Cleared!',
    scoreCompletion: 'Stage Completion',
    scoreEfficiency: 'Efficiency Bonus',
    scoreNoHint: 'No-Hint Bonus',
    scorePerfect: 'Perfect Play Bonus',
    scoreTotal: 'Stage Score',
    scoreBest: 'Best Recorded Score',
    xpEarned: 'XP Earned',
    levelUpMsg: 'Rank Up! Now Level',
    newBadges: 'New Badges Unlocked',
    viewCertificateBtn: 'Open Your Certificate',
    nextLevelBtn: 'Continue to Stage',
    replayBtn: 'Replay',
    puzzleLabel: 'Puzzle',
    undoBtn: 'Undo (Z)',
    resetBtn: 'Reset (R)',
    runBtn: 'Run',
    runningBtn: 'Running...',
    stopBtn: 'Stop',
    controlsHint: 'Use Arrow Keys / WASD or tap directional buttons',

    // Certificate / Victory
    certLockedHeading: 'Finish All 7 Stages to Unlock Your Certificate',
    certLockedSub: 'Complete every stage in order from Stage 1 to Stage 7 to unlock your official Algorithm Quest Certificate and review every concept you mastered.',
    certReturnMap: 'Return to Stages',
    certHeader: 'ALGORITHM QUEST · COMPUTATIONAL THINKING COURSE',
    certTitle: 'Certificate of Completion',
    certPresentedTo: 'This official certificate is proudly presented to',
    certCompletionStatement:
      'for completing all seven sequential algorithmic puzzle stages of Algorithm Quest—demonstrating mastery of code execution, state logic, recursive spatial reasoning, loops, boolean circuits, and live debugging.',
    certFinalScore: 'Final Score',
    certAvgScore: 'Average / Stage',
    certDate: 'Date Issued',
    certId: 'Certificate ID',
    certStagesTitle: 'Stages Completed & Concepts Learned',
    certStagesSubtitle: 'Every stage you conquered and the core computational thinking skill you practiced:',
    certDownloadPng: 'Download Certificate (PNG)',
    certPrint: 'Print Certificate',
    certDirector: 'Algorithm Quest · Course Certification',
    certVerified: 'All 7 Stages Completed',

    // Scoreboard / Achievements / Profile
    scoreboardKicker: 'Stage High Scores & Rankings',
    scoreboardTitle: 'Scoreboard',
    personalScores: 'Your Seven-Stage Best Scores',
    globalLeaderboard: 'Players on This Device',
    achievementsKicker: 'Milestones & Mastery Badges',
    achievementsTitle: 'Achievement Gallery',
    profileEditTitle: 'Player Settings',
    profileSave: 'Save Changes',
    footerTagline: 'Algorithm Quest · Interactive Logic & Puzzle Adventure',
    footerSub: 'Play all 7 stages sequentially to unlock your Certificate',
  },
  fa: {
    brand: 'ماجراجویی الگوریتم',
    navStages: 'مراحل',
    navScoreboard: 'امتیازها',
    navBadges: 'نشان‌ها',
    navCertificate: 'گواهی‌نامه',
    navProfile: 'بازیکن',
    switchPlayer: 'تغییر بازیکن',
    startPlaying: 'شروع بازی',

    // Welcome / Name Entry (Zero Login!)
    heroKicker: '۷ مرحله معمایی و منطقی واقعی · بدون نیاز به ثبت‌نام و ورود',
    heroTitle: 'بازی‌های منطقی واقعی حل کن. الگوریتم یاد بگیر. گواهی‌نامه بگیر.',
    heroBody:
      'وارد هفت دنیای معمایی دست‌ساز با الهام از Compute It، Little Dot Adventure و Patrick’s Parabox شو. کافی است اسمت را بنویسی تا همین الان مرحله ۱ را شروع کنی؛ با پایان هر مرحله، مرحله بعدی باز می‌شود و پس از تکمیل همه مراحل گواهی‌نامه رسمی به نام خودت صادر می‌شود.',
    nameEntryTitle: 'نامت را بنویس و بازی را شروع کن',
    nameEntrySubtitle: 'این نام پس از تکمیل هر ۷ مرحله روی گواهی‌نامه رسمی پایان دوره تو ثبت خواهد شد.',
    nameLabel: 'نام شما',
    namePlaceholder: 'نام خود را بنویسید (مثلاً سارا، علی، آرش)...',
    colorLabel: 'رنگ نقطه خود را انتخاب کن',
    startBtn: 'شروع ماجراجویی از مرحله ۱',
    continueAs: 'ادامه بازی ذخیره‌شده',
    nameRequiredError: 'لطفاً برای شروع، نام خود را وارد کنید.',
    pillar1Title: 'پیشروی مرحله‌به‌مرحله',
    pillar1Body: 'از مرحله ۱ شروع کن و با حل هر مرحله، دروازه مرحله بعدی را بلافاصله باز کن.',
    pillar2Title: 'بازی‌های معمایی اصیل',
    pillar2Body: 'گیم‌پلی واقعی با کیبورد و کلیک، الهام‌گرفته از Compute It، Little Dot و Patrick’s Parabox.',
    pillar3Title: 'امتیازدهی تا ۱۰۰۰ امتیاز',
    pillar3Body: 'برای حل دقیق، کارایی بالا و بازی بدون راهنما امتیاز بگیر. بهترین امتیازت همیشه حفظ می‌شود.',
    pillar4Title: 'گواهی‌نامه رسمی پایان دوره',
    pillar4Body: 'پس از اتمام هر ۷ مرحله، گواهی‌نامه قابل چاپ و دانلود با فهرست همه مهارت‌های آموخته‌شده باز می‌شود.',
    roadmapKicker: 'مسیر هفت‌مرحله‌ای',
    roadmapTitle: 'هفت دنیای معمایی و الگوریتمی متفاوت',
    roadmapSub: 'مرحله ۱ را کامل کن تا مرحله ۲ باز شود؛ تا رسیدن به مرحله ۷ و دریافت گواهی‌نامه.',
    maxPts: 'حداکثر ۱۰۰۰ امتیاز',

    // Adventure Map
    welcomeBack: 'آماده بازی هستی،',
    progressLabel: 'پیشرفت دوره',
    of7: 'از ۷',
    campaignScore: 'امتیاز کل',
    missionsCleared: 'مراحل تکمیل‌شده',
    openCertBtn: 'مشاهده گواهی‌نامه',
    certLockedBtn: 'گواهی‌نامه',
    dossierTitle: 'هفت مرحله پیوسته بازی',
    readyLaunch: 'شروع بازی',
    replayHigher: 'بازی مجدد',
    startMission: 'شروع مرحله',
    completePrevFirst: 'ابتدا مرحله {prev} را کامل کنید',
    lockedPrereqBanner: 'برای باز شدن مرحله {level}، ابتدا باید مرحله {prev} ({prevTitle}) را کامل کنید.',
    certBannerTitle: 'گواهی‌نامه رسمی پایان دوره',
    certBannerUnlocked: 'تبریک! هر ۷ مرحله را با موفقیت کامل کردی. گواهی‌نامه پایان دوره به نام تو آماده مشاهده، چاپ و دانلود است.',
    certBannerLocked: 'برای باز شدن گواهی‌نامه پایان دوره و مشاهده مهارت‌هایی که یاد گرفتی، هر ۷ مرحله را به ترتیب کامل کن ({done} از ۷ تکمیل شده).',

    // Game Shell & Shared Game Controls
    backMap: 'مراحل',
    bestLabel: 'بهترین',
    hintLabel: 'راهنما',
    hintsTitle: 'راهنماهای مرحله · استفاده از راهنما بخشی از امتیاز بدون راهنما را کم می‌کند',
    hide: 'بستن',
    levelCleared: 'تکمیل شد!',
    scoreCompletion: 'امتیاز تکمیل مرحله',
    scoreEfficiency: 'امتیاز بهره‌وری',
    scoreNoHint: 'امتیاز بدون راهنما',
    scorePerfect: 'امتیاز اجرای بی‌نقص',
    scoreTotal: 'امتیاز این مرحله',
    scoreBest: 'بهترین امتیاز ثبت‌شده',
    xpEarned: 'تجربه (XP) کسب‌شده',
    levelUpMsg: 'ارتقای سطح! اکنون سطح',
    newBadges: 'نشان‌های جدید باز شدند',
    viewCertificateBtn: 'دریافت گواهی‌نامه دوره',
    nextLevelBtn: 'رفتن به مرحله',
    replayBtn: 'بازی مجدد',
    puzzleLabel: 'معما',
    undoBtn: 'برگشت (Z)',
    resetBtn: 'شروع مجدد (R)',
    runBtn: 'اجرا',
    runningBtn: 'در حال اجرا...',
    stopBtn: 'توقف',
    controlsHint: 'از کلیدهای جهت‌دار کیبورد (یا WASD) و دکمه‌های جهت استفاده کنید',

    // Certificate / Victory
    certLockedHeading: 'پس از تکمیل هر ۷ مرحله گواهی‌نامه باز می‌شود',
    certLockedSub: 'تمام مراحل از مرحله ۱ تا مرحله ۷ را به ترتیب کامل کنید تا گواهی‌نامه رسمی ماجراجویی الگوریتم به نام شما صادر شود و خلاصه همه مراحل را ببینید.',
    certReturnMap: 'بازگشت به مراحل',
    certHeader: 'دوره تفکر محاسباتی و الگوریتم · ماجراجویی الگوریتم',
    certTitle: 'گواهی‌نامه پایان دوره',
    certPresentedTo: 'این گواهی‌نامه رسمی با افتخار تقدیم می‌شود به',
    certCompletionStatement:
      'بابت تکمیل موفقیت‌آمیز هر هفت مرحله پیاپی دوره «ماجراجویی الگوریتم» و کسب مهارت در اجرای کد، منطق وضعیت، تفکر فضایی بازگشتی، حلقه‌ها، مدارهای منطقی و خطایابی زنده.',
    certFinalScore: 'امتیاز نهایی',
    certAvgScore: 'میانگین هر مرحله',
    certDate: 'تاریخ صدور',
    certId: 'شناسه گواهی‌نامه',
    certStagesTitle: 'مراحل تکمیل‌شده و مفاهیم آموخته‌شده',
    certStagesSubtitle: 'کارنامه کامل هفت مرحله‌ای که پشت سر گذاشتید و مهارتی که در هر مرحله یاد گرفتید:',
    certDownloadPng: 'دانلود گواهی‌نامه (PNG)',
    certPrint: 'چاپ گواهی‌نامه',
    certDirector: 'ماجراجویی الگوریتم · گواهی تکمیل دوره',
    certVerified: 'هر ۷ مرحله با موفقیت تکمیل شد',

    // Scoreboard / Achievements / Profile
    scoreboardKicker: 'عملکرد و بهترین امتیازها',
    scoreboardTitle: 'جدول امتیازها',
    personalScores: 'بهترین امتیازهای شما در ۷ مرحله',
    globalLeaderboard: 'بازیکنان این دستگاه',
    achievementsKicker: 'نشان‌ها و دستاوردها',
    achievementsTitle: 'گالری نشان‌ها',
    profileEditTitle: 'تنظیمات بازیکن',
    profileSave: 'ذخیره تغییرات',
    footerTagline: 'ماجراجویی الگوریتم · بازی‌های منطقی و تفکر الگوریتمی',
    footerSub: 'هر ۷ مرحله را به ترتیب حل کن و گواهی‌نامه خودت را دریافت کن',
  },
} as const;

export type UIStrings = typeof UI_STRINGS.en;

interface LanguageContextValue {
  lang: Language;
  isRtl: boolean;
  setLang: (lang: Language) => void;
  toggleLang: () => void;
  t: UIStrings;
  getLevelText: (level: number) => LocalizedLevelText;
  getBadgeText: (badgeId: string) => LocalizedBadgeText;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Language>(() => {
    try {
      const saved = localStorage.getItem(LANG_STORAGE_KEY);
      if (saved === 'fa' || saved === 'en') return saved;
    } catch {
      // ignore
    }
    return 'en';
  });

  useEffect(() => {
    const dir = lang === 'fa' ? 'rtl' : 'ltr';
    document.documentElement.dir = dir;
    document.documentElement.lang = lang;
    try {
      localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch {
      // ignore
    }
  }, [lang]);

  const setLang = (next: Language) => setLangState(next);
  const toggleLang = () => setLangState((prev) => (prev === 'en' ? 'fa' : 'en'));

  const getLevelText = (level: number): LocalizedLevelText => {
    return LEVEL_TRANSLATIONS[lang][level] ?? LEVEL_TRANSLATIONS.en[1];
  };

  const getBadgeText = (badgeId: string): LocalizedBadgeText => {
    return (
      BADGE_TRANSLATIONS[lang][badgeId] ??
      BADGE_TRANSLATIONS.en[badgeId] ?? { title: badgeId, description: '' }
    );
  };

  return (
    <LanguageContext.Provider
      value={{
        lang,
        isRtl: lang === 'fa',
        setLang,
        toggleLang,
        t: UI_STRINGS[lang] as UIStrings,
        getLevelText,
        getBadgeText,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used within LanguageProvider');
  return ctx;
}
