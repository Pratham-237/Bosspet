
export const BOSS_MAX_HP = 100;

export const DAMAGE_PER_BLOCK = 10;

export const XP_PER_BLOCK = 10;

export const XP_BOSS_DEFEATED = 20;

// Reduces boss HP without allowing negative health.
export function applyBossDamage(currentHP, damage) {
    const safeHP = Math.max(0, Number(currentHP) || 0);
    const safeDamage = Math.max(0, Number(damage) || 0);

    return Math.max(0, safeHP - safeDamage);
}

// Returns the boss's remaining health percentage.
export function getBossHealthPercentage(currentHP) {
    const safeHP = Math.max(0, Number(currentHP) || 0);

    return Math.min(100, (safeHP / BOSS_MAX_HP) * 100);
}

// Checks whether the boss has been defeated.
export function isBossDefeated(currentHP) {
    return Number(currentHP) <= 0;
}

// Calculates XP earned from a completed study block.
export function calculateBlockXP() {
    return XP_PER_BLOCK;
}

// Calculates the reward for defeating a boss.
export function calculateBossReward() {
    return XP_BOSS_DEFEATED;
}
