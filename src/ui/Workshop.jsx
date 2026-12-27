import { COSTS, MAX_LEVEL, PARTS, costOf } from "../game/workshop.js";
import { t } from "../i18n.js";
import { Icon } from "./Icon.jsx";

// Upgrades bought with credits (earned with XP): five levels each for engine, armour and guns, for every aircraft.
export function Workshop({ shop, onBuy }) {
  return (
    <section className="workshop" aria-label={t("Workshop")}>
      <header><small>{t("WORKSHOP")}</small><span className="credits"><Icon name="credits" size={15} />{shop.credits.toLocaleString("en-US")}</span></header>
      <div className="parts">
        {PARTS.map((p) => {
          const cost = costOf(shop, p.id), can = cost != null && shop.credits >= cost;
          return (
            <button key={p.id} type="button" className="part" disabled={!can} onClick={() => onBuy(p.id)} aria-label={`${t(p.name)} ${shop[p.id]}/${MAX_LEVEL}`}>
              <span className="part-icon" aria-hidden="true"><Icon name={p.id} size={22} /></span>
              <b>{t(p.name)}</b><small>{t(p.effect)}</small>
              <span className="pips" aria-hidden="true">{Array.from({ length: MAX_LEVEL }, (_, k) => <i key={k} className={k < shop[p.id] ? "on" : ""} />)}</span>
              <span className="part-cost">{cost == null ? t("MAX") : <><Icon name="credits" size={13} />{cost.toLocaleString("en-US")}</>}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
export { COSTS };
