import type { AchievementDef, AvatarId, LevelMeta } from '../types';


export const APP_IMAGES = {
  heroStation: `${import.meta.env.BASE_URL}src/assets/images/hero_command_station_1796754834026.jpg`,

  robotByte: `${import.meta.env.BASE_URL}src/assets/images/robot_mascot_byte_1796754837340.jpg`,

  sectorMap: `${import.meta.env.BASE_URL}src/assets/images/sector_map_backdrop_1796754835392.jpg`,

  bossChamber: `${import.meta.env.BASE_URL}src/assets/images/boss_core_chamber_1796754835413.jpg`,

  victoryEmblem: `${import.meta.env.BASE_URL}src/assets/images/mission_victory_emblem_1796754836409.jpg`,
} as const;


export const AVATAR_OPTIONS: {
  id: AvatarId;
  label: string;
  color: string;
  bg: string;
  initials: string;
}[] = [
  { id: 'byte', label: 'Cyan Dot', color: '#38bdf8', bg: '#0c2742', initials: 'CY' },
  { id: 'nova', label: 'Violet Dot', color: '#a78bfa', bg: '#231645', initials: 'VL' },
  { id: 'orbit', label: 'Teal Dot', color: '#22d3ee', bg: '#0b2c3b', initials: 'TL' },
  { id: 'quasar', label: 'Rose Dot', color: '#f472b6', bg: '#3b1530', initials: 'RS' },
  { id: 'pulse', label: 'Emerald Dot', color: '#34d399', bg: '#0b3328', initials: 'EM' },
  { id: 'vega', label: 'Amber Dot', color: '#fbbf24', bg: '#38270c', initials: 'AM' },
];

export const LEVELS: LevelMeta[] = [
  {
    level: 1,
    dayLabel: 'Stage 1',
    title: 'Compute It: Live Interpreter',
    sectorName: 'Execution Grid',
    topic: 'Sequential Execution & Control Flow',
    shortDesc: 'Become the computer! Read the live code and press arrow keys to execute every line.',
    storyBrief:
      'In Compute It mode, YOU execute the algorithm. Watch the glowing code pointer and press the exact Arrow / WASD keys matching each move, repeat, if, and while rule.',
    accentHex: '#38bdf8',
    targetTimeSec: 120,
    mapCoords: { x: 11, y: 66 },
  },
  {
    level: 2,
    dayLabel: 'Stage 2',
    title: "Little Dot's Color Adventure",
    sectorName: 'Chroma Chambers',
    topic: 'Conditionals & State Rules',
    shortDesc: 'Guide Little Dot through paint pads, color gates, NOT barriers, and linked switches.',
    storyBrief:
      'Step onto paint pads to change Little Dot’s color, trigger dual switches, and satisfy MATCH and NOT color gates to reach the beacon across three handcrafted puzzles.',
    accentHex: '#f472b6',
    targetTimeSec: 150,
    mapCoords: { x: 24, y: 34 },
  },
  {
    level: 3,
    dayLabel: 'Stage 3',
    title: 'Parabox: Boxes Inside Boxes',
    sectorName: 'Recursive Vault',
    topic: 'Recursion & Spatial Sokoban',
    shortDesc: 'Push crates into and out of glowing portal boxes—and walk right inside boxes yourself!',
    storyBrief:
      'Inspired by Patrick’s Parabox: some boxes contain entire playable rooms. Brace a portal box against a wall to enter its interior, push crates inside or out, and fill every goal.',
    accentHex: '#fbbf24',
    targetTimeSec: 180,
    mapCoords: { x: 39, y: 64 },
  },
  {
    level: 4,
    dayLabel: 'Stage 4',
    title: 'Loop Automaton',
    sectorName: 'Pattern Foundry',
    topic: 'Loops & Reusable Functions',
    shortDesc: 'Light every blue tile using compact Repeat loops and a reusable F1 subroutine.',
    storyBrief:
      'Memory slots are tight! Spot the repeating geometric path, build a reusable F1 pattern or Repeat block, and watch your Dot Bot illuminate every target tile in one run.',
    accentHex: '#22d3ee',
    targetTimeSec: 150,
    mapCoords: { x: 54, y: 32 },
  },
  {
    level: 5,
    dayLabel: 'Stage 5',
    title: 'Signal Router',
    sectorName: 'Boolean Circuit',
    topic: 'Logic Gates (AND, OR, NOT, XOR)',
    shortDesc: 'Configure live glowing logic gates so every truth-table test case lights the output.',
    storyBrief:
      'Click gate sockets directly on the circuit grid to swap AND, OR, NOT, and XOR nodes. Your circuit must light the exact target receivers across all simultaneous input tests.',
    accentHex: '#a78bfa',
    targetTimeSec: 150,
    mapCoords: { x: 68, y: 66 },
  },
  {
    level: 6,
    dayLabel: 'Stage 6',
    title: 'Code Breaker: Live Debug',
    sectorName: 'Diagnostics Grid',
    topic: 'Debugging & Error Tracing',
    shortDesc: 'Watch a buggy program crash on the grid, click the faulty lines to fix them, and re-run.',
    storyBrief:
      'Each program has subtle bugs—wrong loop counts, flipped turns, or inverted color conditions. Run the simulation, spot where Little Dot goes wrong, and patch the code live.',
    accentHex: '#34d399',
    targetTimeSec: 160,
    mapCoords: { x: 81, y: 36 },
  },
  {
    level: 7,
    dayLabel: 'Stage 7',
    title: 'The Grand Nexus',
    sectorName: 'Prism Core',
    topic: 'Mastery Finale (Compute + Parabox + Loops)',
    shortDesc: 'Conquer three final acts combining Compute It, Recursive Parabox, and Loop Automaton.',
    storyBrief:
      'Put everything together across three crisp finale acts—live code interpretation, a recursive Parabox core push, and a compact F1 loop sequence—to earn your official Certificate!',
    accentHex: '#c084fc',
    targetTimeSec: 240,
    mapCoords: { x: 91, y: 54 },
  },
];

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'first_mission',
    title: 'First Algorithm',
    description: 'Complete Stage 1 and execute your first live code sequence.',
    xpBonus: 150,
    category: 'mission',
    iconName: 'Rocket',
  },
  {
    id: 'logic_master',
    title: 'Color Pathfinder',
    description: 'Master color states and conditional gates in Little Dot’s Adventure.',
    xpBonus: 180,
    category: 'mastery',
    iconName: 'Cpu',
  },
  {
    id: 'parabox_explorer',
    title: 'Parabox Architect',
    description: 'Enter recursive boxes and solve all three Parabox puzzles.',
    xpBonus: 220,
    category: 'mastery',
    iconName: 'Sparkles',
  },
  {
    id: 'loop_genius',
    title: 'Loop Automator',
    description: 'Solve Loop Automaton using compact Repeat and F1 subroutines.',
    xpBonus: 200,
    category: 'mastery',
    iconName: 'Repeat',
  },
  {
    id: 'circuit_engineer',
    title: 'Boolean Architect',
    description: 'Wire all Signal Router logic gates across every test vector.',
    xpBonus: 200,
    category: 'mastery',
    iconName: 'Cpu',
  },
  {
    id: 'debug_detective',
    title: 'Live Debugger',
    description: 'Diagnose and patch every broken script in Code Breaker.',
    xpBonus: 220,
    category: 'mastery',
    iconName: 'Bug',
  },
  {
    id: 'speed_runner',
    title: 'Swift Thinker',
    description: 'Clear any stage cleanly in under 2.5 minutes.',
    xpBonus: 160,
    category: 'speed',
    iconName: 'Zap',
  },
  {
    id: 'seven_day_champion',
    title: 'Certified Algorithmist',
    description: 'Complete all seven stages and unlock your Course Completion Certificate.',
    xpBonus: 500,
    category: 'mission',
    iconName: 'Trophy',
  },
];

export function computePlayerLevel(xp: number): {
  level: number;
  currentXp: number;
  nextLevelXp: number;
  title: string;
} {
  const level = Math.max(1, Math.floor(xp / 500) + 1);
  const currentXp = xp % 500;
  const nextLevelXp = 500;
  const titles = [
    'Dot Explorer',
    'Code Interpreter',
    'Chroma Solver',
    'Box Navigator',
    'Loop Crafter',
    'Circuit Master',
    'Nexus Architect',
    'Grand Algorithmist',
  ];
  const title = titles[Math.min(titles.length - 1, level - 1)];
  return { level, currentXp, nextLevelXp, title };
}
