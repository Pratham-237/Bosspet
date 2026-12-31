
export const BOSS_MAX_HP = 100;

export const DAMAGE_PER_BLOCK = 10;

// Reduces the boss's HP.
export function applyBossDamage(currentHP, damage) {
    return Math.max(0, currentHP - damage);
}
