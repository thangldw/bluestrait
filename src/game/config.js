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
  ship: { hull: 140, speed: 11 }, boss: { hull: 420, speed: 102, turn: 0.9 }, shipY: 3, flakRange: 480, flakBurst: 3, bossBurst: 9,
  // pickups: dropped by aces, ships, the flagship and every third kill; the kind is whatever the player needs most
  maxPickups: 6, pickupEvery: 3, pickupLife: 16, pickupRadius: 26, pickupY: 40, repairPickup: 35, missilePickup: 2, overdriveTime: 8, overdriveDamage: 2,
  // historical campaigns: 1940s aircraft fly at `eraSpeed` of the jets; bombers head for a target, carriers soak up hits
  eraSpeed: 0.72, eraSpeeds: { ww2: 0.72, korea: 0.85, cold: 0.95, future: 1.12 }, bomber: { speed: 64, turn: 0.55 }, carrier: { hull: 320, speed: 9 }, carrierGunFactor: 0.2, leakRadius: 70,
  gunnerRange: 260, gunnerCone: 0.5, bombGravity: 70, bombDamage: 170, bombRadius: 46, bombReload: 7, bomberScore: 175, carrierScore: 800,
  killScore: 100, shipScore: 150, bossScore: 1200, missionBonus: 500, aceScore: 250, gunBonus: 25, streakStep: 0.25, streakWindow: 6,
};
