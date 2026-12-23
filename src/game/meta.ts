import { UNIT_DEFINITIONS, UnitTypeId } from '../scene/units';

export type GameModeId =
  | 'easy'
  | 'medium'
  | 'hard'
  | 'insane'
  | 'extreme'
  | 'impossible'
  | 'endless';

export interface GameModeDef {
  id: GameModeId;
  name: string;
  mapName: string;
  waves: number; // Infinity for endless
  rewardCoins: number;
  endlessCoinsPer5Waves?: number;
  hpMult: number;
  speedMult: number;
  accent: string;
  badgeClass: string;
  cardClass: string;
  description: string;
}

export const GAME_MODES: Record<GameModeId, GameModeDef> = {
  easy: {
    id: 'easy',
    name: 'Easy',
    mapName: 'Cameraman HQ',
    waves: 30,
    rewardCoins: 150,
    hpMult: 0.3,
    speedMult: 0.78,
    accent: '#22c55e',
    badgeClass: 'text-emerald-300 bg-emerald-500/20 border-emerald-400/40',
    cardClass: 'border-emerald-400/50 bg-emerald-950/45 hover:bg-emerald-900/55',
    description: 'Cameraman HQ · 30 fal · 150 Monet',
  },
  medium: {
    id: 'medium',
    name: 'Medium',
    mapName: 'Toilet City',
    waves: 40,
    rewardCoins: 250,
    hpMult: 1.0,
    speedMult: 1.0,
    accent: '#38bdf8',
    badgeClass: 'text-sky-300 bg-sky-500/20 border-sky-400/40',
    cardClass: 'border-sky-400/50 bg-sky-950/45 hover:bg-sky-900/55',
    description: 'Toilet City · 40 fal · 250 Monet',
  },
  hard: {
    id: 'hard',
    name: 'Hard',
    mapName: 'Desert',
    waves: 50,
    rewardCoins: 400,
    hpMult: 1.48,
    speedMult: 1.08,
    accent: '#f97316',
    badgeClass: 'text-orange-300 bg-orange-500/20 border-orange-400/40',
    cardClass: 'border-orange-400/50 bg-orange-950/45 hover:bg-orange-900/55',
    description: 'Desert · 50 fal · 400 Monet',
  },
  insane: {
    id: 'insane',
    name: 'Insane',
    mapName: 'Cameraman HQ',
    waves: 55,
    rewardCoins: 500,
    hpMult: 1.85,
    speedMult: 1.12,
    accent: '#ef4444',
    badgeClass: 'text-red-300 bg-red-500/20 border-red-400/45',
    cardClass: 'border-red-400/55 bg-red-950/50 hover:bg-red-900/60',
    description: 'Cameraman HQ · 55 fal · 500 Monet',
  },
  extreme: {
    id: 'extreme',
    name: 'Extreme',
    mapName: 'Toilet City',
    waves: 60,
    rewardCoins: 600,
    hpMult: 2.2,
    speedMult: 1.16,
    accent: '#f43f5e',
    badgeClass: 'text-rose-300 bg-rose-500/20 border-rose-400/40',
    cardClass: 'border-rose-400/55 bg-rose-950/50 hover:bg-rose-900/60',
    description: 'Toilet City · 60 fal · 600 Monet',
  },
  impossible: {
    id: 'impossible',
    name: 'Impossible',
    mapName: 'Desert',
    waves: 75,
    rewardCoins: 1000,
    hpMult: 3.4,
    speedMult: 1.24,
    accent: '#dc2626',
    badgeClass: 'text-amber-200 bg-red-600/35 border-yellow-400/65',
    cardClass: 'border-yellow-400/65 bg-gradient-to-br from-red-950/75 to-amber-950/60 hover:brightness-110',
    description: 'Desert · 75 fal · 1000 Monet',
  },
  endless: {
    id: 'endless',
    name: 'Endless',
    mapName: 'Toilet City',
    waves: Infinity,
    rewardCoins: 0,
    endlessCoinsPer5Waves: 50,
    hpMult: 1.2,
    speedMult: 1.05,
    accent: '#a855f7',
    badgeClass: 'text-purple-300 bg-purple-500/20 border-purple-400/40',
    cardClass: 'border-purple-400/55 bg-purple-950/50 hover:bg-purple-900/60',
    description: '∞ fal · +10 Monet za falę',
  },
};

export const GAME_MODE_LIST: GameModeDef[] = [
  GAME_MODES.easy,
  GAME_MODES.medium,
  GAME_MODES.hard,
  GAME_MODES.insane,
  GAME_MODES.extreme,
  GAME_MODES.impossible,
  GAME_MODES.endless,
];

/**
 * Calculates total Lobby Coins earned for clearing `clearedWaves` in the given mode.
 * Finite modes scale proportionally up to `rewardCoins`; Endless pays `endlessCoinsPer5Waves / 5` per wave.
 */
export function calculateProgressCoins(
  mode: GameModeId,
  clearedWaves: number,
): number {
  const safeWaves = Math.max(0, Math.floor(clearedWaves));
  if (safeWaves <= 0) return 0;
  const cfg = GAME_MODES[mode];
  if (!Number.isFinite(cfg.waves)) {
    const per5 = cfg.endlessCoinsPer5Waves ?? 50;
    return Math.floor((safeWaves * per5) / 5);
  }
  const clamped = Math.min(cfg.waves, safeWaves);
  return Math.round((clamped / cfg.waves) * cfg.rewardCoins);
}

export type UnitRarity = 'common' | 'rare' | 'epic' | 'legendary' | 'mythic';

export const RARITY_META: Record<
  UnitRarity,
  {
    label: string;
    colorHex: string;
    colorNum: number;
    badgeClass: string;
    borderClass: string;
    weight: number;
  }
> = {
  common: {
    label: 'Zwykła',
    colorHex: '#94a3b8',
    colorNum: 0x94a3b8,
    badgeClass: 'bg-slate-600/40 text-slate-200 border-slate-400/40',
    borderClass: 'border-slate-400/50 bg-slate-900/75',
    weight: 48,
  },
  rare: {
    label: 'Rzadka',
    colorHex: '#38bdf8',
    colorNum: 0x38bdf8,
    badgeClass: 'bg-sky-500/25 text-sky-200 border-sky-400/50',
    borderClass: 'border-sky-400/60 bg-sky-950/55',
    weight: 28,
  },
  epic: {
    label: 'Epicka',
    colorHex: '#c084fc',
    colorNum: 0xc084fc,
    badgeClass: 'bg-purple-500/25 text-purple-200 border-purple-400/50',
    borderClass: 'border-purple-400/65 bg-purple-950/55',
    weight: 14,
  },
  legendary: {
    label: 'Legendarna',
    colorHex: '#facc15',
    colorNum: 0xfacc15,
    badgeClass: 'bg-amber-500/25 text-amber-200 border-amber-300/60',
    borderClass: 'border-amber-300/75 bg-amber-950/55',
    weight: 7,
  },
  mythic: {
    label: 'Mityczna',
    colorHex: '#f43f5e',
    colorNum: 0xf43f5e,
    badgeClass: 'bg-rose-500/30 text-rose-200 border-rose-400/70',
    borderClass: 'border-rose-400/85 bg-gradient-to-br from-rose-950/70 to-amber-950/60',
    weight: 3,
  },
};

export const ALL_UNIT_IDS: UnitTypeId[] = [
  'homeless',
  'policeman',
  'grenadier',
  'archer',
  'uzi',
  'sniper',
  'scientist',
  'rpg',
  'miniguner',
  'titan_speakerman',
  'flamethrower',
  'titan_cameraman',
  'tv_man',
  'upgraded_titan_cameraman',
  'santa_tv_man',
  'titan_tv_man',
  'cameraman',
  'upgraded_titan_speakerman',
  'upgraded_titan_tv_man',
  'small_camera_base',
  'titan_clockman',
  'titan_drillman',
  'drillman',
  'clockman',
  'speakerman',
  'upgraded_titan_clockman',
  'upgraded_titan_drillman',
  'large_speakerman',
];

/** Value used for inventory display & duplicate auto-sell (half of value). */
export function getUnitValue(id: UnitTypeId): number {
  const cost = UNIT_DEFINITIONS[id]?.cost ?? 0;
  return cost > 0 ? cost : 50;
}

/** Duplicate sell refund: exactly half of the unit's price/value. */
export function getDuplicateRefund(id: UnitTypeId): number {
  return Math.floor(getUnitValue(id) / 2);
}

export function getUnitRarity(id: UnitTypeId): UnitRarity {
  const cost = UNIT_DEFINITIONS[id]?.cost ?? 0;
  if (cost >= 3200) return 'mythic';
  if (cost >= 1500) return 'legendary';
  if (cost >= 550) return 'epic';
  if (cost >= 160) return 'rare';
  return 'common';
}

export function getUnitAccentHex(id: UnitTypeId): string {
  switch (id) {
    case 'upgraded_titan_clockman':
      return '#fef08a';
    case 'upgraded_titan_drillman':
      return '#ff2e4c';
    case 'titan_drillman':
    case 'drillman':
      return '#f97316';
    case 'titan_clockman':
    case 'clockman':
    case 'miniguner':
      return '#facc15';
    case 'upgraded_titan_tv_man':
    case 'titan_tv_man':
    case 'tv_man':
    case 'sniper':
      return '#c084fc';
    case 'upgraded_titan_speakerman':
    case 'titan_speakerman':
    case 'large_speakerman':
    case 'speakerman':
    case 'rpg':
    case 'flamethrower':
      return '#ef4444';
    case 'santa_tv_man':
      return '#fbbf24';
    case 'small_camera_base':
    case 'upgraded_titan_cameraman':
    case 'titan_cameraman':
    case 'scientist':
      return '#22d3ee';
    case 'grenadier':
      return '#fb923c';
    case 'uzi':
      return '#10b981';
    case 'archer':
      return '#f59e0b';
    default:
      return '#38bdf8';
  }
}

export function formatCoins(n: number): string {
  return Math.max(0, Math.floor(n))
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

// =========================================================================
// 30-minute rotating summon banner (Maszyna Losowania)
// =========================================================================
export const BANNER_ROTATION_MS = 30 * 60 * 1000;
export const SUMMON_COST_SINGLE = 100;
export const SUMMON_COST_MULTI = 900;
export const ULTRA_RARE_UNIT_ID: UnitTypeId = 'upgraded_titan_clockman';
export const ULTRA_RARE_CHANCE_PERCENT = 0.00001; // 1 in 10,000,000
/** Permanent starter unit: granted from the start, cannot be summoned, cannot be sold. */
export const STARTER_UNIT_ID: UnitTypeId = 'cameraman';
export function isStarterUnit(id: UnitTypeId): boolean {
  return id === STARTER_UNIT_ID;
}

/**
 * Exact target drop chance (%) for harder high-tier pulls.
 * Common units absorb the remaining percentage so each banner sums to exactly 100%.
 */
export function getBaseDropChancePercent(id: UnitTypeId): number {
  switch (id) {
    case 'upgraded_titan_clockman':
      return 0.00001;
    case 'upgraded_titan_drillman':
      return 0.00005;
    case 'titan_drillman':
      return 0.002;
    case 'titan_clockman':
      return 0.003;
    case 'upgraded_titan_tv_man':
      return 0.005;
    case 'upgraded_titan_speakerman':
      return 0.008;
    case 'upgraded_titan_cameraman':
      return 0.01;
    case 'titan_tv_man':
      return 0.04;
    case 'titan_speakerman':
      return 0.09;
    case 'large_speakerman':
      return 0.9;
    default: {
      const rarity = getUnitRarity(id);
      if (rarity === 'mythic') return 0.01;
      if (rarity === 'legendary') return 0.25;
      if (rarity === 'epic') return 5.0;
      if (rarity === 'rare') return 6.0;
      return 0; // Common shares remainder evenly
    }
  }
}

export function formatDropChance(pct: number): string {
  if (pct <= 0) return '0%';
  if (pct < 0.001) return `${pct.toFixed(5).replace(/0+$/, '').replace(/\.$/, '')}%`;
  if (pct < 0.01) return `${pct.toFixed(4).replace(/0+$/, '').replace(/\.$/, '')}%`;
  if (pct < 0.1) return `${pct.toFixed(3).replace(/0+$/, '').replace(/\.$/, '')}%`;
  if (pct < 1) return `${pct.toFixed(2).replace(/0+$/, '').replace(/\.$/, '')}%`;
  return `${pct.toFixed(2).replace(/\.00$/, '').replace(/(\.\d)0$/, '$1')}%`;
}

export interface SummonBanner {
  slot: number;
  featured: UnitTypeId[];
  chances: Partial<Record<UnitTypeId, number>>;
  remainingMs: number;
  remainingText: string;
}

function seededRand(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function getCurrentBanner(nowMs: number = Date.now()): SummonBanner {
  const slot = Math.floor(nowMs / BANNER_ROTATION_MS);
  const nextAt = (slot + 1) * BANNER_ROTATION_MS;
  const remainingMs = Math.max(0, nextAt - nowMs);
  const totalSec = Math.ceil(remainingMs / 1000);
  const min = Math.floor(totalSec / 60);
  const sec = totalSec % 60;
  const remainingText = `${String(min).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;

  const rng = seededRand(slot * 7919 + 1337);
  const pickFromRarity = (
    rarity: UnitRarity,
    count: number,
    exclude: Set<UnitTypeId> = new Set(),
  ): UnitTypeId[] => {
    const pool = ALL_UNIT_IDS.filter(
      (id) =>
        getUnitRarity(id) === rarity &&
        id !== 'homeless' &&
        !isStarterUnit(id) &&
        !exclude.has(id),
    );
    const shuffled = [...pool];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled.slice(0, Math.min(count, shuffled.length));
  };

  // Rotating pool every 30 minutes + permanent 0.00001% Upgraded Titan Clockman jackpot
  const excludeUltra = new Set<UnitTypeId>([ULTRA_RARE_UNIT_ID]);
  const featured: UnitTypeId[] = [
    ...pickFromRarity('common', 2),
    ...pickFromRarity('rare', 1),
    ...pickFromRarity('epic', 1),
    ...pickFromRarity('legendary', 1),
    ...pickFromRarity('mythic', 1, excludeUltra),
    ULTRA_RARE_UNIT_ID,
  ];

  // Build exact probability table summing to 100%
  const chances: Partial<Record<UnitTypeId, number>> = {};
  const commonIds: UnitTypeId[] = [];
  let nonCommonSum = 0;

  for (const id of featured) {
    if (getUnitRarity(id) === 'common') {
      commonIds.push(id);
    } else {
      const pct = getBaseDropChancePercent(id);
      chances[id] = pct;
      nonCommonSum += pct;
    }
  }

  const remainder = Math.max(0, 100 - nonCommonSum);
  if (commonIds.length > 0) {
    const each = remainder / commonIds.length;
    for (const cid of commonIds) {
      chances[cid] = each;
    }
  }

  return { slot, featured, chances, remainingMs, remainingText };
}

export interface SummonPullResult {
  unitId: UnitTypeId;
  rarity: UnitRarity;
  isDuplicate: boolean;
  refundCoins: number;
}

export function performSummonRoll(
  count: 1 | 10,
  banner: SummonBanner,
  ownedSet: Set<UnitTypeId>,
): {
  results: SummonPullResult[];
  newlyUnlocked: UnitTypeId[];
  totalRefund: number;
} {
  const results: SummonPullResult[] = [];
  const newlyUnlocked: UnitTypeId[] = [];
  let totalRefund = 0;

  const pool = banner.featured.map((id) => ({
    id,
    rarity: getUnitRarity(id),
    chance: banner.chances[id] ?? 0,
  }));

  const pickOne = () => {
    // High-precision uniform roll in [0, 100)
    const r = Math.random() * 100;
    let acc = 0;
    for (const p of pool) {
      acc += p.chance;
      if (r < acc) return p;
    }
    return pool[0];
  };

  for (let i = 0; i < count; i++) {
    const chosen = pickOne();
    const alreadyOwned = ownedSet.has(chosen.id);
    if (alreadyOwned) {
      const refund = getDuplicateRefund(chosen.id);
      totalRefund += refund;
      results.push({
        unitId: chosen.id,
        rarity: chosen.rarity,
        isDuplicate: true,
        refundCoins: refund,
      });
    } else {
      ownedSet.add(chosen.id);
      newlyUnlocked.push(chosen.id);
      results.push({
        unitId: chosen.id,
        rarity: chosen.rarity,
        isDuplicate: false,
        refundCoins: 0,
      });
    }
  }

  return { results, newlyUnlocked, totalRefund };
}

// =========================================================================
// Per-Unit Variable Max Levels & Upgrade Formulas (weak Lv 1 -> strong Max!)
// =========================================================================
interface UnitLevelSpec {
  maxLevel: number;
  lv1Dmg: number;
  maxDmg: number;
  lv1Rate: number;
  maxRate: number;
  lv1Range: number;
  maxRange: number;
}

const UNIT_LEVEL_SPECS: Record<UnitTypeId, UnitLevelSpec> = {
  homeless:                  { maxLevel: 4,  lv1Dmg: 0.80, maxDmg: 1.50, lv1Rate: 0.90, maxRate: 1.18, lv1Range: 0.92, maxRange: 1.12 },
  cameraman:                 { maxLevel: 5,  lv1Dmg: 0.78, maxDmg: 1.55, lv1Rate: 0.88, maxRate: 1.20, lv1Range: 0.90, maxRange: 1.15 },
  policeman:                 { maxLevel: 5,  lv1Dmg: 0.78, maxDmg: 1.70, lv1Rate: 0.90, maxRate: 1.25, lv1Range: 0.92, maxRange: 1.18 },
  grenadier:                 { maxLevel: 6,  lv1Dmg: 0.72, maxDmg: 1.90, lv1Rate: 0.86, maxRate: 1.32, lv1Range: 0.90, maxRange: 1.20 },
  archer:                    { maxLevel: 6,  lv1Dmg: 0.62, maxDmg: 1.75, lv1Rate: 0.82, maxRate: 1.26, lv1Range: 0.88, maxRange: 1.18 },
  drillman:                  { maxLevel: 6,  lv1Dmg: 0.60, maxDmg: 1.80, lv1Rate: 0.80, maxRate: 1.28, lv1Range: 0.86, maxRange: 1.18 },
  uzi:                       { maxLevel: 7,  lv1Dmg: 0.58, maxDmg: 1.85, lv1Rate: 0.80, maxRate: 1.30, lv1Range: 0.86, maxRange: 1.20 },
  sniper:                    { maxLevel: 7,  lv1Dmg: 0.55, maxDmg: 1.90, lv1Rate: 0.78, maxRate: 1.30, lv1Range: 0.86, maxRange: 1.20 },
  speakerman:                { maxLevel: 7,  lv1Dmg: 0.55, maxDmg: 1.90, lv1Rate: 0.78, maxRate: 1.32, lv1Range: 0.86, maxRange: 1.20 },
  tv_man:                    { maxLevel: 6,  lv1Dmg: 0.58, maxDmg: 1.85, lv1Rate: 0.80, maxRate: 1.28, lv1Range: 0.86, maxRange: 1.20 },
  scientist:                 { maxLevel: 6,  lv1Dmg: 0.58, maxDmg: 1.90, lv1Rate: 0.80, maxRate: 1.28, lv1Range: 0.88, maxRange: 1.18 },
  small_camera_base:         { maxLevel: 7,  lv1Dmg: 0.55, maxDmg: 1.95, lv1Rate: 0.78, maxRate: 1.30, lv1Range: 0.88, maxRange: 1.20 },
  large_speakerman:          { maxLevel: 7,  lv1Dmg: 0.52, maxDmg: 1.95, lv1Rate: 0.76, maxRate: 1.32, lv1Range: 0.85, maxRange: 1.20 },
  santa_tv_man:              { maxLevel: 6,  lv1Dmg: 0.60, maxDmg: 1.95, lv1Rate: 0.85, maxRate: 1.20, lv1Range: 0.90, maxRange: 1.15 },
  clockman:                  { maxLevel: 8,  lv1Dmg: 0.48, maxDmg: 2.05, lv1Rate: 0.74, maxRate: 1.36, lv1Range: 0.84, maxRange: 1.22 },
  rpg:                       { maxLevel: 8,  lv1Dmg: 0.45, maxDmg: 2.15, lv1Rate: 0.74, maxRate: 1.36, lv1Range: 0.84, maxRange: 1.22 },
  miniguner:                 { maxLevel: 8,  lv1Dmg: 0.42, maxDmg: 2.15, lv1Rate: 0.72, maxRate: 1.38, lv1Range: 0.84, maxRange: 1.22 },
  titan_cameraman:           { maxLevel: 9,  lv1Dmg: 0.38, maxDmg: 2.25, lv1Rate: 0.70, maxRate: 1.42, lv1Range: 0.82, maxRange: 1.24 },
  flamethrower:              { maxLevel: 9,  lv1Dmg: 0.40, maxDmg: 2.25, lv1Rate: 0.72, maxRate: 1.40, lv1Range: 0.84, maxRange: 1.22 },
  titan_speakerman:          { maxLevel: 9,  lv1Dmg: 0.35, maxDmg: 2.30, lv1Rate: 0.68, maxRate: 1.44, lv1Range: 0.82, maxRange: 1.24 },
  titan_tv_man:              { maxLevel: 10, lv1Dmg: 0.32, maxDmg: 2.35, lv1Rate: 0.68, maxRate: 1.46, lv1Range: 0.80, maxRange: 1.25 },
  upgraded_titan_cameraman:  { maxLevel: 10, lv1Dmg: 0.28, maxDmg: 2.40, lv1Rate: 0.66, maxRate: 1.48, lv1Range: 0.80, maxRange: 1.26 },
  upgraded_titan_speakerman: { maxLevel: 10, lv1Dmg: 0.26, maxDmg: 2.45, lv1Rate: 0.65, maxRate: 1.48, lv1Range: 0.80, maxRange: 1.26 },
  upgraded_titan_tv_man:     { maxLevel: 11, lv1Dmg: 0.24, maxDmg: 2.55, lv1Rate: 0.64, maxRate: 1.50, lv1Range: 0.78, maxRange: 1.28 },
  titan_clockman:            { maxLevel: 11, lv1Dmg: 0.22, maxDmg: 2.60, lv1Rate: 0.64, maxRate: 1.52, lv1Range: 0.78, maxRange: 1.28 },
  titan_drillman:            { maxLevel: 12, lv1Dmg: 0.20, maxDmg: 2.70, lv1Rate: 0.62, maxRate: 1.54, lv1Range: 0.78, maxRange: 1.30 },
  upgraded_titan_drillman:   { maxLevel: 12, lv1Dmg: 0.18, maxDmg: 2.80, lv1Rate: 0.62, maxRate: 1.56, lv1Range: 0.78, maxRange: 1.32 },
  upgraded_titan_clockman:   { maxLevel: 12, lv1Dmg: 0.16, maxDmg: 2.85, lv1Rate: 0.60, maxRate: 1.56, lv1Range: 0.76, maxRange: 1.30 },
};

export const MAX_UNIT_LEVEL = 12;

export function getMaxUnitLevel(type: UnitTypeId): number {
  return UNIT_LEVEL_SPECS[type]?.maxLevel ?? 8;
}

export function getUpgradeCost(type: UnitTypeId, currentLevel: number): number | null {
  const maxLvl = getMaxUnitLevel(type);
  if (currentLevel >= maxLvl) return null;
  const base = Math.max(50, UNIT_DEFINITIONS[type]?.cost ?? 50);
  // Restored old cheaper upgrade curve
  return Math.max(25, Math.round((base * (0.18 + currentLevel * 0.16)) / 5) * 5);
}

function getLevelProgress(type: UnitTypeId, level: number): number {
  const maxLvl = getMaxUnitLevel(type);
  if (maxLvl <= 1) return 1;
  const clamped = Math.max(1, Math.min(maxLvl, level));
  return (clamped - 1) / (maxLvl - 1);
}

export function getLevelDmgMult(type: UnitTypeId, level: number): number {
  const spec = UNIT_LEVEL_SPECS[type];
  if (!spec) return 1;
  const p = getLevelProgress(type, level);
  // Quadratic curve so early levels stay modest and max levels surge into powerhouse territory
  const curved = Math.pow(p, 1.45);
  return spec.lv1Dmg + (spec.maxDmg - spec.lv1Dmg) * curved;
}

export function getLevelFireRateMult(type: UnitTypeId, level: number): number {
  const spec = UNIT_LEVEL_SPECS[type];
  if (!spec) return 1;
  const p = getLevelProgress(type, level);
  return spec.lv1Rate + (spec.maxRate - spec.lv1Rate) * p;
}

export function getLevelRangeMult(type: UnitTypeId, level: number): number {
  const spec = UNIT_LEVEL_SPECS[type];
  if (!spec) return 1;
  const p = getLevelProgress(type, level);
  return spec.lv1Range + (spec.maxRange - spec.lv1Range) * p;
}

// =========================================================================
// Persistent localStorage Meta State
// =========================================================================
const META_STORAGE_KEY = 'td_lobby_meta_v1';

export interface MetaSaveState {
  coins: number;
  owned: UnitTypeId[];
  loadout: Array<UnitTypeId | null>; // Always length 5
  selectedMode: GameModeId;
  wins: number;
  totalRolls: number;
}

export function createDefaultMeta(): MetaSaveState {
  return {
    coins: 1200,
    owned: [STARTER_UNIT_ID, 'homeless', 'policeman'],
    loadout: [STARTER_UNIT_ID, 'homeless', 'policeman', null, null],
    selectedMode: 'easy',
    wins: 0,
    totalRolls: 0,
  };
}

export function loadMetaState(): MetaSaveState {
  try {
    const raw = localStorage.getItem(META_STORAGE_KEY);
    if (!raw) return createDefaultMeta();
    const parsed = JSON.parse(raw) as Partial<MetaSaveState>;
    const validOwned = Array.isArray(parsed.owned)
      ? parsed.owned.filter((id): id is UnitTypeId => id in UNIT_DEFINITIONS)
      : ([STARTER_UNIT_ID, 'homeless', 'policeman'] as UnitTypeId[]);
    if (!validOwned.includes(STARTER_UNIT_ID)) {
      validOwned.unshift(STARTER_UNIT_ID);
    }
    const dedupOwned = Array.from(new Set(validOwned));
    const rawLoadout = Array.isArray(parsed.loadout) ? parsed.loadout : [];
    const loadout: Array<UnitTypeId | null> = [null, null, null, null, null];
    for (let i = 0; i < 5; i++) {
      const candidate = rawLoadout[i];
      if (candidate && dedupOwned.includes(candidate as UnitTypeId)) {
        loadout[i] = candidate as UnitTypeId;
      }
    }
    const mode: GameModeId =
      parsed.selectedMode && parsed.selectedMode in GAME_MODES
        ? parsed.selectedMode
        : 'easy';
    return {
      coins:
        typeof parsed.coins === 'number' && Number.isFinite(parsed.coins)
          ? Math.max(0, Math.floor(parsed.coins))
          : 1200,
      owned: dedupOwned,
      loadout,
      selectedMode: mode,
      wins: typeof parsed.wins === 'number' ? Math.max(0, Math.floor(parsed.wins)) : 0,
      totalRolls:
        typeof parsed.totalRolls === 'number'
          ? Math.max(0, Math.floor(parsed.totalRolls))
          : 0,
    };
  } catch {
    return createDefaultMeta();
  }
}

export function saveMetaState(state: MetaSaveState): void {
  try {
    localStorage.setItem(META_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}
