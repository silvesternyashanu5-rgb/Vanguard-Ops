export interface LevelProgressInfo {
  xp: number;
  level: number;
  currentLevelXp: number;
  xpIntoLevel: number;
  xpNeededForNext: number;
  progressPercent: number;
  battlePassTier: number;
}

/**
 * XP required to advance from `level` -> `level + 1`.
 * Starts at Level 0 (0 XP -> 500 XP for Level 1), scaling smoothly each level.
 */
export function getXpRequiredForLevel(level: number): number {
  const safeLvl = Math.max(0, Math.floor(level));
  return 500 + safeLvl * 150;
}

/**
 * Computes exact level, current-level XP progress, percentage, and Battle Pass Tier from total XP.
 * Starting XP = 0 -> Level 0 (0%).
 */
export function computeLevelFromXp(rawXp: number): LevelProgressInfo {
  const xp = Math.max(0, Math.floor(Number(rawXp) || 0));
  let level = 0;
  let remaining = xp;

  while (level < 999) {
    const req = getXpRequiredForLevel(level);
    if (remaining < req) {
      const progressPercent = Math.min(99, Math.max(0, Math.round((remaining / req) * 100)));
      return {
        xp,
        level,
        currentLevelXp: req,
        xpIntoLevel: remaining,
        xpNeededForNext: req - remaining,
        progressPercent,
        battlePassTier: Math.max(0, Math.floor(xp / 1200)),
      };
    }
    remaining -= req;
    level += 1;
  }

  return {
    xp,
    level: 999,
    currentLevelXp: getXpRequiredForLevel(999),
    xpIntoLevel: 0,
    xpNeededForNext: 0,
    progressPercent: 100,
    battlePassTier: Math.max(0, Math.floor(xp / 1200)),
  };
}

/**
 * Computes real match XP gained from combat stats + winner bonus + awards.
 */
export function calculateMatchXpEarned(params: {
  kills: number;
  headshots: number;
  damage: number;
  isWinner: boolean;
  awardsXp?: number;
}): number {
  const kills = Math.max(0, Math.floor(params.kills));
  const headshots = Math.max(0, Math.floor(params.headshots));
  const damageBonus = Math.min(600, Math.floor(Math.max(0, params.damage) / 25));
  const winBonus = params.isWinner ? 350 : 120;
  const awardsXp = Math.max(0, Math.floor(params.awardsXp || 0));
  return Math.min(10000, winBonus + kills * 90 + headshots * 35 + damageBonus + awardsXp);
}
