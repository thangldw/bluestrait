import { useEffect, useState } from "react";
import { t } from "../i18n.js";
import { Icon } from "./Icon.jsx";


// A title card that slides in as a run starts and gets out of the way after about two seconds.
export function MissionIntro({ intro }) {
  const [shown, setShown] = useState(null);
  useEffect(() => {
    if (!intro) return undefined;
    setShown(intro);
    const t = setTimeout(() => setShown(null), 2600);
    return () => clearTimeout(t);
  }, [intro]);
  if (!shown) return null;
  return (
    <div className="mission-intro" role="status" key={shown.at}>
      <span className="mission-intro-emblem" aria-hidden="true"><Icon name={shown.emblem} size={34} /></span>
      <small>{shown.eyebrow} · <Icon name={shown.time} size={14} /> {t(shown.time[0].toUpperCase() + shown.time.slice(1))}</small>
      <b>{shown.name}</b>
      {shown.goal && <span>{shown.goal}</span>}
    </div>
  );
}
