// Campaign missions. Each wave lists how many fighters, aces, ships and bosses it brings; the mission is won when its last wave is cleared.
// Totals per wave must fit in CFG.maxEnemies.
export const MISSIONS = [
  { id: "first-contact", name: "First Contact", brief: "Two flights are probing the strait. Turn them back.", waves: [{ air: 2 }, { air: 3 }] },
  { id: "picket-line", name: "Picket Line", brief: "Patrol boats are spotting for the fighters. Sink the pickets, then clear the sky.", waves: [{ air: 1, ships: 2 }, { air: 3, ships: 2 }] },
  { id: "ace-hunt", name: "Ace Hunt", brief: "Their best pilots are up. Aces turn harder and take more hits.", waves: [{ air: 3, aces: 1 }, { air: 2, aces: 2 }, { air: 3, aces: 2 }] },
  { id: "convoy-strike", name: "Convoy Strike", brief: "A flak-armed convoy is crossing under fighter cover. Stay out of the flak cones.", waves: [{ air: 2, ships: 4 }, { air: 3, aces: 1, ships: 3 }] },
  { id: "strait-crown", name: "Strait Crown", brief: "Their flagship fighter leads the last push. Strip its escort, then bring it down.", waves: [{ air: 3, aces: 2 }, { air: 2, aces: 2, ships: 2 }, { air: 2, aces: 1, boss: 1 }] },
];

export const waveUnits = (w) => (w.air || 0) + (w.aces || 0) + (w.ships || 0) + (w.boss || 0);
