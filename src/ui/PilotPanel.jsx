import { MEDALS, rankFor } from "../game/progress.js";
import { t, tc } from "../i18n.js";

const medalText = (m) => { const tr = tc("medals", m.id); return tr ? { name: tr[0], hint: tr[1] } : m; };

// Rank badge with XP bar, and the medal shelf (locked medals show their hint).
export function PilotPanel({ profile, lastRun, compact = false }) {
  const rank = rankFor(profile.xp);
  const fresh = new Set(lastRun?.medals ?? []);
  return (
    <section className="pilot" aria-label="Pilot record">
      <div className="pilot-rank">
        <span className="rank-badge" aria-hidden="true">{"★".repeat(Math.min(3, rank.index % 3 + 1))}</span>
        <div>
          <small>{t("PILOT RANK {n}", { n: rank.index + 1 })}</small>
          <b>{tc("ranks", rank.index) || rank.name}</b>
        </div>
        <div className="pilot-xp">
          <div className="track" role="progressbar" aria-label="Experience to next rank" aria-valuemin="0" aria-valuemax="100" aria-valuenow={Math.round(rank.progress * 100)}>
            <i style={{ width: `${rank.progress * 100}%` }} />
          </div>
          <small>{rank.next === null ? `${profile.xp.toLocaleString("en-US")} XP · ${t("top rank")}` : `${profile.xp.toLocaleString("en-US")} / ${rank.next.toLocaleString("en-US")} XP`}</small>
        </div>
        {lastRun && lastRun.xp > 0 && <span className="xp-gain">+{lastRun.xp.toLocaleString("en-US")} XP{lastRun.contractXp ? ` · ${t("{n} from contracts", { n: lastRun.contractXp })}` : ""}{lastRun.logged?.length ? ` · ${t("{n} new in logbook", { n: lastRun.logged.length })}` : ""}{lastRun.rankUp ? ` · ${t("RANK UP")}` : ""}</span>}
      </div>
      {(!compact || fresh.size > 0) && <ul className="medals" aria-label={`Medals, ${profile.medals.length} of ${MEDALS.length}`}>
        {MEDALS.filter((m) => !compact || fresh.has(m.id)).map((m) => {
          const owned = profile.medals.includes(m.id);
          return (
            <li key={m.id} className={`medal ${owned ? "owned" : ""} ${fresh.has(m.id) ? "fresh" : ""}`} title={`${medalText(m).name}: ${medalText(m).hint}`}>
              <span aria-hidden="true">{m.icon}</span>
              <small>{owned ? medalText(m).name : "?"}</small>
              <span className="visually-hidden">{owned ? medalText(m).name : t("Locked: {hint}", { hint: medalText(m).hint })}</span>
            </li>
          );
        })}
      </ul>}
    </section>
  );
}
