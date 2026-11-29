// Every tunable number for Blue Strait. Distances are world units, angles radians, times seconds.
export const CFG = {
  arenaRadius: 1500, minAltitude: 70, maxAltitude: 520, pitchLimit: 1.15, deadZone: 0.06,
  baseSpeed: 88, speedPerAgility: 8, baseBoost: 145, boostPerAgility: 12, yawRate: 1.5, pitchRate: 1.25,
  gunRate: 13, bulletSpeed: 620, gunRange: 520, gunDamage: 8, autoFireCone: 0.14,
  aimPullCone: 0.32, aimPullGain: 2.4, aimPullMax: 0.65,
  missiles: 4, missileReload: 5, lockCone: 0.26, lockRange: 900, lockTime: 0.5, missileSpeed: 260, missileTurn: 2.6, missileDamage: 80, missileLife: 6,
  repairDelay: 4, repairRate: 8, ramDamage: 28,
  enemy: { hull: 36, speed: 78, turn: 0.7 }, ace: { hull: 75, speed: 96, turn: 0.95 },
  enemyBulletSpeed: 400, enemyDamage: 2.5, enemyFireCone: 0.09, enemyFireRange: 400, enemyBurst: 5,
  maxAttackers: 1, breakDistance: 75,
  maxEnemies: 10, waveDelay: 2.6, waveRepair: 30,
  killScore: 100, aceScore: 250, gunBonus: 25, streakStep: 0.25, streakWindow: 6,
};
