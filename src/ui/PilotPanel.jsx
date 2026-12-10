import { MEDALS, rankFor } from "../game/progress.js";

// Rank badge with XP bar, and the medal shelf (locked medals show their hint).
export function PilotPanel({ profile, lastRun }) {
  const rank = rankFor(profile.xp);
  const fresh = new Set(lastRun?.medals ?? []);
  return (
    <section className="pilot" aria-label="Pilot record">
      <div className="pilot-rank">
        <span className="rank-badge" aria-hidden="true">{"★".repeat(Math.min(3, rank.index % 3 + 1))}</span>
        <div>
          <small>PILOT RANK {rank.index + 1}</small>
          <b>{rank.name}</b>
        </div>
        <div className="pilot-xp">
          <div className="track" role="progressbar" aria-label="Experience to next rank" aria-valuemin="0" aria-valuemax="100" aria-valuenow={Math.round(rank.progress * 100)}>
            <i style={{ width: `${rank.progress * 100}%` }} />
          </div>
          <small>{rank.next === null ? `${profile.xp.toLocaleString("en-US")} XP · top rank` : `${profile.xp.toLocaleString("en-US")} / ${rank.next.toLocaleString("en-US")} XP`}</small>
        </div>
        {lastRun && lastRun.xp > 0 && <span className="xp-gain">+{lastRun.xp.toLocaleString("en-US")} XP{lastRun.contractXp ? ` · ${lastRun.contractXp} from contracts` : ""}{lastRun.logged?.length ? ` · ${lastRun.logged.length} new in logbook` : ""}{lastRun.rankUp ? " · RANK UP" : ""}</span>}
      </div>
      <ul className="medals" aria-label={`Medals, ${profile.medals.length} of ${MEDALS.length}`}>
        {MEDALS.map((m) => {
          const owned = profile.medals.includes(m.id);
          return (
            <li key={m.id} className={`medal ${owned ? "owned" : ""} ${fresh.has(m.id) ? "fresh" : ""}`} title={`${m.name}: ${m.hint}`}>
              <span aria-hidden="true">{m.icon}</span>
              <small>{owned ? m.name : "?"}</small>
              <span className="visually-hidden">{owned ? `${m.name}, earned` : `Locked: ${m.hint}`}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
