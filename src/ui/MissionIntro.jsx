import { useEffect, useState } from "react";
import { t } from "../i18n.js";

const TIME_ICON = { day: "☀️", dawn: "🌅", dusk: "🌇", night: "🌙" };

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
      <span className="mission-intro-emblem" aria-hidden="true">{shown.emblem}</span>
      <small>{shown.eyebrow} · <span aria-hidden="true">{TIME_ICON[shown.time] || ""}</span> {shown.time.toUpperCase()}</small>
      <b>{shown.name}</b>
      {shown.goal && <span>{shown.goal}</span>}
    </div>
  );
}
