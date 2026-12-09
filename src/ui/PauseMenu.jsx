import { useEffect, useRef } from "react";

// Shown over a paused run. Resume is focused first so Enter or a gamepad Start carries straight on.
export function PauseMenu({ open, onResume, onRestart, onQuit, missionName }) {
  const resumeRef = useRef(null);
  useEffect(() => { if (open) resumeRef.current?.focus(); }, [open]);
  if (!open) return null;
  return (
    <div className="pause-scrim" role="dialog" aria-modal="true" aria-labelledby="pause-title">
      <section className="pause-card">
        <div className="eyebrow">{missionName ? missionName.toUpperCase() : "SURVIVAL"}</div>
        <h2 id="pause-title">Paused</h2>
        <div className="pause-actions">
          <button ref={resumeRef} type="button" className="go" onClick={onResume}>Resume</button>
          <button type="button" className="ghost" onClick={onRestart}>Restart</button>
          <button type="button" className="ghost" onClick={onQuit}>Quit to title</button>
        </div>
        <p className="pause-hint"><kbd>Esc</kbd> or <kbd>P</kbd> resumes · gamepad <kbd>Start</kbd></p>
      </section>
    </div>
  );
}
