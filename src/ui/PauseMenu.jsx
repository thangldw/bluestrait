import { useEffect, useRef } from "react";
import { t } from "../i18n.js";
import { Icon } from "./Icon.jsx";

// Shown over a paused run. Resume is focused first so Enter or a gamepad Start carries straight on.
export function PauseMenu({ open, onResume, onRestart, onQuit, onPhoto, missionName }) {
  const resumeRef = useRef(null);
  useEffect(() => { if (open) resumeRef.current?.focus(); }, [open]);
  if (!open) return null;
  return (
    <div className="pause-scrim" role="dialog" aria-modal="true" aria-labelledby="pause-title">
      <section className="pause-card">
        <div className="eyebrow">{missionName ? missionName.toUpperCase() : t("Survival").toUpperCase()}</div>
        <h2 id="pause-title">{t("Paused")}</h2>
        <div className="pause-actions">
          <button ref={resumeRef} type="button" className="go" onClick={onResume}>{t("Resume")}</button>
          <button type="button" className="ghost" onClick={onRestart}>{t("Restart")}</button>
          {onPhoto && <button type="button" className="ghost" onClick={onPhoto}><Icon name="photo" size={17} />{t("Save photo")}</button>}
          <button type="button" className="ghost" onClick={onQuit}>{t("Quit to title")}</button>
        </div>
        <p className="pause-hint"><kbd>Esc</kbd> <kbd>P</kbd> <kbd>Start</kbd> {t("resumes")}</p>
      </section>
    </div>
  );
}
