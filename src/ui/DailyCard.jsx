import { modifierFor } from "../game/daily.js";

// Today's Daily Sortie on the title: modifier, streak and today's best, with its own take-off button.
export function DailyCard({ day, view, onFly }) {
  const mod = modifierFor(day);
  return (
    <section className="daily" aria-label="Daily Sortie">
      <span className="daily-icon" aria-hidden="true">{mod.icon}</span>
      <div className="daily-body">
        <small>DAILY SORTIE · {day}</small>
        <b>{mod.name}</b>
        <span>{mod.blurb}</span>
      </div>
      <div className="daily-stats">
        <span className={`daily-streak ${view.streak >= 3 ? "hot" : ""}`} title="Days in a row with a daily run">🔥 {view.streak}</span>
        <span className="daily-best">{view.played ? `Best ${view.best.toLocaleString("en-US")}` : "Not flown today"}</span>
      </div>
      <button type="button" className="daily-go" onClick={onFly}>{view.played ? "Fly again" : "Fly today's sortie"}</button>
    </section>
  );
}
