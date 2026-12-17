import { useRef, useState } from "react";
import { t } from "../i18n.js";
import { applySave, collectSave, parseSave, saveFileName } from "../saveFile.js";

// Export downloads the pilot's save; import asks before replacing it, then reloads so every screen reads the new save.
export function SaveTransfer() {
  const input = useRef(null);
  const [status, setStatus] = useState("");
  const exportSave = () => {
    try {
      const blob = new Blob([JSON.stringify(collectSave(localStorage), null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = saveFileName();
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 0);
      setStatus(t("Save file downloaded"));
    } catch { setStatus(t("This browser can't export the save")); }
  };
  const importSave = async (file) => {
    if (!file) return;
    try {
      const data = parseSave(await file.text());
      if (!window.confirm(t("Replace this browser's progress with the file? This can't be undone."))) return;
      applySave(localStorage, data);
      location.reload();
    } catch { setStatus(t("That file isn't a Blue Strait save")); }
    finally { if (input.current) input.current.value = ""; }
  };
  return (
    <div className="save-transfer">
      <button type="button" className="ghost" onClick={exportSave}>{t("Export save")}</button>
      <button type="button" className="ghost" onClick={() => input.current?.click()}>{t("Import save")}</button>
      <input ref={input} type="file" accept="application/json,.json" hidden onChange={(e) => importSave(e.target.files?.[0])} />
      {status && <small role="status">{status}</small>}
    </div>
  );
}
