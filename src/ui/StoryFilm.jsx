import { useCallback, useEffect, useRef, useState } from "react";
import { getLang, t, tc } from "../i18n.js";
import { chapterFor, filmFor } from "../game/story.js";

// Charts of the central Pacific and of the Channel: stylised coastlines and the places the story names. Coordinates are illustrative.
const PACIFIC = {
  pearl: { x: 800, y: 215, label: "PEARL HARBOR" },
  midway: { x: 500, y: 150, label: "MIDWAY" },
  west: { x: 190, y: 190, label: "INVASION FORCE" },
  carriers: { x: 330, y: 85, label: "KIDŌ BUTAI" },
  "us-carriers": { x: 640, y: 95, label: "TF 16 · TF 17" },
};

const CHANNEL = {
  london: { x: 560, y: 150, label: "LONDON" },
  kenley: { x: 545, y: 215, label: "KENLEY · BIGGIN HILL" },
  radar: { x: 760, y: 255, label: "CHAIN HOME" },
  convoy: { x: 600, y: 330, label: "CONVOY" },
  france: { x: 640, y: 420, label: "LUFTWAFFE AIRFIELDS" },
};
const HOSTILE = new Set(["carriers", "west", "france"]);

function Chart({ mark, campaign }) {
  const MARKS = campaign === "britain" ? CHANNEL : PACIFIC, m = MARKS[mark];
  // a portrait screen shows a window of the chart centred on the place the scene names
  const portrait = typeof window !== "undefined" && window.innerHeight > window.innerWidth;
  const left = Math.min(520, Math.max(0, (m?.x ?? 500) - 240));
  return (
    <svg className="film-chart" viewBox={portrait ? `${left} -150 480 560` : "0 0 1000 500"} preserveAspectRatio={portrait ? "xMidYMin meet" : "xMidYMid slice"} aria-hidden="true">
      <defs>
        <pattern id="film-grid" width="50" height="50" patternUnits="userSpaceOnUse"><path d="M50 0H0V50" fill="none" stroke="rgba(60,40,20,.18)" strokeWidth="1" /></pattern>
        <radialGradient id="film-paper" cx="60%" cy="40%" r="75%"><stop offset="0" stopColor="#d9c39a" /><stop offset=".7" stopColor="#a88b5c" /><stop offset="1" stopColor="#4a3a22" /></radialGradient>
      </defs>
      <rect width="1000" height="500" fill="url(#film-paper)" />
      <rect width="1000" height="500" fill="url(#film-grid)" />
      {campaign === "britain" ? (
        <>
          <path d="M0 0H1000V240Q930 250 880 280Q800 300 720 285Q640 300 560 290Q440 300 330 285Q200 300 60 320L0 330Z" fill="rgba(70,52,30,.55)" />
          <path d="M560 150Q700 140 820 165Q900 170 1000 160" fill="none" stroke="rgba(60,90,120,.7)" strokeWidth="5" />
          <path d="M260 500Q380 400 520 395Q640 385 760 380Q880 360 1000 365V500Z" fill="rgba(70,52,30,.55)" />
        </>
      ) : (
        <>
          <path d="M0 40 Q60 20 110 60 L140 130 Q90 170 40 150 L0 160Z" fill="rgba(70,52,30,.55)" />
          <path d="M790 205 l14 -6 l10 8 l-6 10 l-14 2Z M830 223 l10 -2 l6 8 l-10 6Z M860 237 l8 -2 l8 10 l-12 4Z" fill="rgba(70,52,30,.7)" />
          <circle cx="500" cy="150" r="7" fill="none" stroke="rgba(70,52,30,.8)" strokeWidth="2" />
        </>
      )}
      {Object.entries(MARKS).map(([key, p]) => (
        <g key={key} opacity={key === mark ? 1 : 0.45}>
          <circle cx={p.x} cy={p.y} r={key === mark ? 5 : 3} fill={HOSTILE.has(key) ? "#8a2a1a" : "#1f3550"} />
          <text x={p.x + 12} y={p.y + 4} fontSize="15" letterSpacing="3" fill={HOSTILE.has(key) ? "#7a2414" : "#1f3550"}>{p.label}</text>
        </g>
      ))}
      {m && <circle className="film-ping" cx={m.x} cy={m.y} r="10" fill="none" stroke="#7a2414" strokeWidth="2" />}
      <path d={campaign === "britain" ? "M640 410 Q600 280 560 160" : "M200 40 Q340 30 470 140"} fill="none" stroke="rgba(122,36,20,.55)" strokeWidth="2" strokeDasharray="6 8" />
      <g transform="translate(930 440)" stroke="rgba(60,40,20,.6)" fill="none"><circle r="22" /><path d="M0 -30V30M-30 0H30" /></g>
    </svg>
  );
}

// Full-screen film shown before a campaign mission. Space / → / Enter / tap: next. ← / Backspace: back. Esc: skip.
// Narration: the browser's own speech synthesis reads each scene, in the interface language when a voice for it exists.
const VOICE_LANG = { en: "en-US", vi: "vi-VN", ja: "ja-JP" };
function speak(text, lang) {
  const synth = typeof window !== "undefined" ? window.speechSynthesis : null;
  if (!synth || typeof SpeechSynthesisUtterance === "undefined") return;
  synth.cancel();
  const u = new SpeechSynthesisUtterance(text), want = VOICE_LANG[lang] || "en-US";
  const voice = synth.getVoices().find((v) => v.lang === want) || synth.getVoices().find((v) => v.lang?.startsWith(want.slice(0, 2)));
  u.lang = voice?.lang || want; if (voice) u.voice = voice; u.rate = 0.95; u.pitch = 0.95;
  synth.speak(u);
}
const hush = () => { if (typeof window !== "undefined") window.speechSynthesis?.cancel(); };

export function StoryFilm({ mission, onDone, narrate = false }) {
  const scenes = filmFor(mission);
  const [i, setI] = useState(0);
  const doneRef = useRef(onDone);
  useEffect(() => { doneRef.current = onDone; }, [onDone]);
  // the last scene goes straight into the mission
  const next = useCallback(() => setI((k) => { if (k + 1 >= scenes.length) { doneRef.current(); return k; } return k + 1; }), [scenes.length]);
  const back = useCallback(() => setI((k) => Math.max(0, k - 1)), []);
  const skipRef = useRef(null);
  useEffect(() => { skipRef.current?.focus(); }, []);
  useEffect(() => {
    const onKey = (e) => {
      if (e.repeat) return;
      if (e.key === " " || e.key === "ArrowRight" || e.key === "Enter") { e.preventDefault(); e.stopPropagation(); next(); }
      else if (e.key === "ArrowLeft" || e.key === "Backspace") { e.preventDefault(); e.stopPropagation(); back(); }
      else if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); doneRef.current(); }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [next, back]);
  if (!scenes.length) return null;
  const raw = scenes[i], chapter = chapterFor(mission);
  // the scene in the interface language when a translation exists
  const tr = raw && (raw.key?.startsWith("disc:") ? tc("disclaimers", raw.key.slice(5)) : tc("scenes", raw.key));
  const s = raw && (tr ? { ...raw, title: tr[0], body: tr[1] } : raw);
  useEffect(() => { if (narrate && s) speak(`${s.title} ${s.body}`, getLang()); }, [narrate, s?.title, s?.body]);
  useEffect(() => hush, []);
  return (
    <div className={`film film-${s.view}`} role="dialog" aria-modal="true" aria-labelledby="film-title" onClick={(e) => { if (!e.target.closest("button")) next(); }}>
      {s.view === "map" && <Chart mark={s.mark} campaign={chapter?.campaign} />}
      <div className="film-grain" aria-hidden="true" />
      <header className="film-top">
        <div className="film-time" key={`t${i}`}>{s.time}</div>
        <div className="film-place">{s.place}</div>
      </header>
      <div className="film-chapter">{chapter ? `CHAPTER ${chapter.chapter} · ${chapter.name.toUpperCase()}` : ""}</div>
      <article className="film-text" key={`s${i}`} aria-live="polite">
        <h2 id="film-title">{s.title}</h2>
        <p>{s.body}</p>
      </article>
      <footer className="film-foot">
        <button type="button" className="film-back" onClick={back} disabled={i === 0} aria-label="Previous scene">‹</button>
        <ol className="film-progress" aria-label={`Scene ${i + 1} of ${scenes.length}`}>
          {scenes.map((_, k) => <li key={k} className={k === i ? "now" : k < i ? "seen" : ""} />)}
        </ol>
        <span className="film-hint">{t("Tap or press Space to continue")}</span>
        <button ref={skipRef} type="button" className="film-skip" onClick={() => doneRef.current()}>{i + 1 >= scenes.length ? t("Fly the mission") : t("Skip film")} →</button>
      </footer>
    </div>
  );
}
