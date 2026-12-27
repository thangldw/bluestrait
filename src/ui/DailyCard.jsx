import { modifierFor } from "../game/daily.js";
import { t, tc } from "../i18n.js";
import { Icon } from "./Icon.jsx";

// Today's Daily Sortie on the title: modifier, streak and today's best, with its own take-off button.
export function DailyCard({ day, view, onFly }) {
  const mod = modifierFor(day);
  return (
    <section className="daily" aria-label={t("Daily Sortie")}>
      <span className="daily-icon" aria-hidden="true">{mod.icon}</span>
      <div className="daily-body">
        <small>{t("DAILY SORTIE")} · {day}</small>
        <b>{tc("mods", mod.id)?.[0] || mod.name}</b>
        <span>{tc("mods", mod.id)?.[1] || mod.blurb}</span>
      </div>
      <div className="daily-stats">
        <span className={`daily-streak ${view.streak >= 3 ? "hot" : ""}`} title="Days in a row with a daily run"><Icon name="daily" size={18} />{view.streak}</span>
        <span className="daily-best">{view.played ? t("Best {n}", { n: view.best.toLocaleString("en-US") }) : t("Not flown today")}</span>
      </div>
      <button type="button" className="daily-go" onClick={onFly}>{view.played ? t("Fly again") : t("Fly today's sortie")}</button>
    </section>
  );
}
