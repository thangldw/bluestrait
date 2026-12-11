import { useEffect, useRef } from "react";
import { t } from "../i18n.js";
import { AIRCRAFT, silhouettePath } from "../game/aircraft.js";

const ERA = { ww2: "1940s", korea: "1950s", cold: "1970s", future: "Fiction", undefined: "Modern" };

// Every aircraft in the game as a collectible card: logged ones in colour with their role, the rest as dark shapes.
export function Logbook({ ids, open, onClose }) {
  const ref = useRef(null), owned = new Set(ids);
  useEffect(() => { const d = ref.current; if (!d) return; if (open && !d.open) d.showModal?.(); if (!open && d.open) d.close(); }, [open]);
  return (
    <dialog ref={ref} className="logbook" aria-labelledby="logbook-title" onClose={onClose} onCancel={onClose}>
      <header>
        <h2 id="logbook-title">{t("Pilot's logbook")}</h2>
        <p>{t("{n} of {total} aircraft logged. Fly one or shoot one down to add it.", { n: owned.size, total: AIRCRAFT.length })}</p>
        <button type="button" className="logbook-close" onClick={onClose} aria-label={t("Close logbook")}>✕</button>
      </header>
      <div className="logbook-progress track" aria-hidden="true"><i style={{ width: `${(owned.size / AIRCRAFT.length) * 100}%` }} /></div>
      <ul>
        {AIRCRAFT.map((a) => {
          const got = owned.has(a.id), [r, g, b] = a.color.map((v) => Math.round(Math.min(1, v * 1.25) * 255));
          return (
            <li key={a.id} className={got ? "got" : "unknown"}>
              <svg viewBox="-5 -6.4 10 12.8" aria-hidden="true"><path d={silhouettePath(a)} fill={got ? `rgb(${r},${g},${b})` : undefined} /></svg>
              <b>{got ? a.name : "???"}</b>
              <small>{got ? a.role : ERA[a.era]}</small>
            </li>
          );
        })}
      </ul>
    </dialog>
  );
}
