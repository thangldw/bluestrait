import { useCallback, useEffect, useRef, useState } from "react";
import { filmFor, QUIZ_XP, quizFor, STORY } from "../game/story.js";

// Chart of the central Pacific: stylised coastlines and the places the story names. Coordinates are illustrative.
const MARKS = {
  pearl: { x: 800, y: 215, label: "PEARL HARBOR" },
  midway: { x: 500, y: 150, label: "MIDWAY" },
  west: { x: 190, y: 190, label: "INVASION FORCE" },
  carriers: { x: 330, y: 85, label: "KIDŌ BUTAI" },
  "us-carriers": { x: 640, y: 95, label: "TF 16 · TF 17" },
};

function Chart({ mark }) {
  const m = MARKS[mark];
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
      <path d="M0 40 Q60 20 110 60 L140 130 Q90 170 40 150 L0 160Z" fill="rgba(70,52,30,.55)" />
      <path d="M790 205 l14 -6 l10 8 l-6 10 l-14 2Z M830 223 l10 -2 l6 8 l-10 6Z M860 237 l8 -2 l8 10 l-12 4Z" fill="rgba(70,52,30,.7)" />
      <circle cx="500" cy="150" r="7" fill="none" stroke="rgba(70,52,30,.8)" strokeWidth="2" />
      {Object.entries(MARKS).map(([key, p]) => (
        <g key={key} opacity={key === mark ? 1 : 0.45}>
          <circle cx={p.x} cy={p.y} r={key === mark ? 5 : 3} fill={key === "carriers" || key === "west" ? "#8a2a1a" : "#1f3550"} />
          <text x={p.x + 12} y={p.y + 4} fontSize="15" letterSpacing="3" fill={key === "carriers" || key === "west" ? "#7a2414" : "#1f3550"}>{p.label}</text>
        </g>
      ))}
      {m && <circle className="film-ping" cx={m.x} cy={m.y} r="10" fill="none" stroke="#7a2414" strokeWidth="2" />}
      <path d="M200 40 Q340 30 470 140" fill="none" stroke="rgba(122,36,20,.55)" strokeWidth="2" strokeDasharray="6 8" />
      <g transform="translate(930 440)" stroke="rgba(60,40,20,.6)" fill="none"><circle r="22" /><path d="M0 -30V30M-30 0H30" /></g>
    </svg>
  );
}

// Two quick questions after the film. Each answer shows why at once; the summary reports the XP earned.
function Quiz({ mission, onFinish }) {
  const questions = quizFor(mission);
  const [k, setK] = useState(0);
  const [picked, setPicked] = useState(null);
  const [correct, setCorrect] = useState(0);
  const first = useRef(null);
  useEffect(() => { first.current?.focus(); }, [k]);
  if (k >= questions.length) {
    return (
      <article className="film-text film-quiz" aria-live="polite">
        <div className="film-quiz-kicker">QUICK CHECK · DONE</div>
        <h2 id="film-title">{correct === questions.length ? "Perfect recall." : correct ? "Good. One to remember." : "Worth a second look."}</h2>
        <p>{correct} of {questions.length} correct{correct ? ` · +${correct * QUIZ_XP} XP` : ""}</p>
        <button ref={first} type="button" className="film-skip film-quiz-go" onClick={() => onFinish(correct, questions.length)}>Fly the mission →</button>
      </article>
    );
  }
  const q = questions[k], answered = picked !== null;
  return (
    <article className="film-text film-quiz" aria-live="polite">
      <div className="film-quiz-kicker">QUICK CHECK · {k + 1} / {questions.length}</div>
      <h2 id="film-title">{q.q}</h2>
      <div className="film-options" role="group" aria-label="Answers">
        {q.options.map((o, n) => (
          <button key={n} ref={n === 0 ? first : null} type="button" disabled={answered}
            className={`film-option ${answered && n === q.answer ? "is-right" : ""} ${answered && n === picked && n !== q.answer ? "is-wrong" : ""}`}
            onClick={() => { setPicked(n); if (n === q.answer) setCorrect((c) => c + 1); }}>
            <span aria-hidden="true">{String.fromCharCode(65 + n)}</span>{o}
          </button>
        ))}
      </div>
      {answered && <p className="film-why" role="status"><b>{picked === q.answer ? "Right. " : "Not quite. "}</b>{q.why}</p>}
      {answered && <button type="button" className="film-skip film-quiz-go" onClick={() => { setPicked(null); setK(k + 1); }}>{k + 1 < questions.length ? "Next question" : "See result"} →</button>}
    </article>
  );
}

// Full-screen film shown before a campaign mission. Space / → / Enter / tap: next. ← / Backspace: back. Esc: skip.
export function StoryFilm({ mission, onDone }) {
  const scenes = filmFor(mission);
  const [i, setI] = useState(0);
  const doneRef = useRef(onDone);
  useEffect(() => { doneRef.current = onDone; }, [onDone]);
  const hasQuiz = quizFor(mission).length > 0;
  const [quiz, setQuiz] = useState(false);
  const next = useCallback(() => setI((k) => { if (k + 1 >= scenes.length) { if (hasQuiz) setQuiz(true); else doneRef.current(); return k; } return k + 1; }), [scenes.length, hasQuiz]);
  const back = useCallback(() => setI((k) => Math.max(0, k - 1)), []);
  const skipRef = useRef(null);
  useEffect(() => { skipRef.current?.focus(); }, []);
  useEffect(() => {
    const onKey = (e) => {
      if (e.repeat) return;
      if (quiz) { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); doneRef.current(); } else if (e.key === " ") e.stopPropagation(); return; }
      if (e.key === " " || e.key === "ArrowRight" || e.key === "Enter") { e.preventDefault(); e.stopPropagation(); next(); }
      else if (e.key === "ArrowLeft" || e.key === "Backspace") { e.preventDefault(); e.stopPropagation(); back(); }
      else if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); doneRef.current(); }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [next, back, quiz]);
  if (!scenes.length) return null;
  const s = scenes[i], chapter = STORY[mission];
  return (
    <div className={`film film-${quiz ? "map" : s.view}`} role="dialog" aria-modal="true" aria-labelledby="film-title" onClick={(e) => { if (!quiz && !e.target.closest("button")) next(); }}>
      {(quiz || s.view === "map") && <Chart mark={quiz ? null : s.mark} />}
      <div className="film-grain" aria-hidden="true" />
      <header className="film-top">
        <div className="film-time" key={quiz ? "tq" : `t${i}`}>{quiz ? "Debrief" : s.time}</div>
        <div className="film-place">{quiz ? (chapter ? chapter.name : "") : s.place}</div>
      </header>
      <div className="film-chapter">{chapter ? `CHAPTER ${chapter.chapter} · ${chapter.name.toUpperCase()}` : ""}</div>
      {quiz ? <Quiz mission={mission} onFinish={(correct, total) => doneRef.current({ correct, total })} /> : (
        <article className="film-text" key={`s${i}`} aria-live="polite">
          <h2 id="film-title">{s.title}</h2>
          <p>{s.body}</p>
        </article>
      )}
      {!quiz && <footer className="film-foot">
        <button type="button" className="film-back" onClick={back} disabled={i === 0} aria-label="Previous scene">‹</button>
        <ol className="film-progress" aria-label={`Scene ${i + 1} of ${scenes.length}`}>
          {scenes.map((_, k) => <li key={k} className={k === i ? "now" : k < i ? "seen" : ""} />)}
        </ol>
        <span className="film-hint">Tap or press Space to continue</span>
        <button ref={skipRef} type="button" className="film-skip" onClick={() => (i + 1 >= scenes.length && hasQuiz ? setQuiz(true) : doneRef.current())}>{i + 1 >= scenes.length ? (hasQuiz ? "Quick check" : "Fly the mission") : "Skip film"} →</button>
      </footer>}
    </div>
  );
}
