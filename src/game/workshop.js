// Workshop: credits earned with every run's XP buy upgrades that apply to every aircraft. Pure; App.jsx stores it.
export const PARTS = [
  { id: "engine", icon: "⚙️", name: "Engine", effect: "+4% speed" },
  { id: "armor", icon: "🛡️", name: "Armour", effect: "+8% hull" },
  { id: "guns", icon: "🎯", name: "Guns", effect: "+8% gun damage" },
];
export const MAX_LEVEL = 5, COSTS = [300, 700, 1200, 2000, 3000];
const lvl = (v) => Math.min(MAX_LEVEL, Math.max(0, Math.floor(Number(v) || 0)));
export const cleanWorkshop = (v) => ({ credits: Math.max(0, Math.floor(Number(v?.credits) || 0)), engine: lvl(v?.engine), armor: lvl(v?.armor), guns: lvl(v?.guns) });
export const costOf = (shop, part) => (shop[part] >= MAX_LEVEL ? null : COSTS[shop[part]]);
// Buy one level; returns the new workshop, or the same one if it cannot be bought.
export function buy(shop, part) {
  const c = costOf(shop, part);
  return c == null || shop.credits < c ? shop : { ...shop, credits: shop.credits - c, [part]: shop[part] + 1 };
}
export const earn = (shop, xp) => ({ ...shop, credits: shop.credits + Math.max(0, Math.floor(xp)) });
