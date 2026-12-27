import { ALL_DONE_XP, CONTRACT_XP, contractsFor } from "../game/contracts.js";
import { t } from "../i18n.js";
import { Icon } from "./Icon.jsx";

// Today's three contracts on the title: progress bars that fill across runs, and Pip's gift when all three are done.
export function ContractsCard({ day, record, logCount, logTotal, onOpenLogbook }) {
  const list = contractsFor(day), done = record.done.length;
  return (
    <section className={`contracts ${done === 3 ? "all-done" : ""}`} aria-label="Today's contracts">
      <header>
        <small>{t("TODAY'S CONTRACTS · +{xp} XP EACH", { xp: CONTRACT_XP })}</small>
        <span className="contracts-gift" title={`All three: +${ALL_DONE_XP} XP bonus`}><Icon name="gift" size={15} /> {done === 3 ? t("Pip's gift collected") : `${done}/3`}</span>
      </header>
      <ul>
        {list.map((c) => {
          const got = record.progress[c.id] || 0, ok = record.done.includes(c.id);
          return (
            <li key={c.id} className={ok ? "done" : ""}>
              <span className="contract-icon" aria-hidden="true">{ok ? "✓" : c.icon}</span>
              <span className="contract-text">{t(c.text)}</span>
              <span className="contract-count">{Math.min(got, c.goal)}/{c.goal}</span>
              <div className="track" aria-hidden="true"><i style={{ width: `${(Math.min(got, c.goal) / c.goal) * 100}%` }} /></div>
            </li>
          );
        })}
      </ul>
      <button type="button" className="logbook-open" onClick={onOpenLogbook}><Icon name="book" size={16} /> {t("Logbook · {n}/{total} aircraft", { n: logCount, total: logTotal })}</button>
    </section>
  );
}
