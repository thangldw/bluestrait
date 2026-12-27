import { useEffect, useState } from "react";
import { t } from "../i18n.js";

// When a new release's service worker takes over while the game is open, offer a reload instead of mixing versions.
// The first install (no previous controller) stays silent.
// The page itself always comes from the network, so it may already be the new release: then there is nothing to offer.
async function pageIsCurrent() {
  const own = document.querySelector('script[type="module"][src]')?.getAttribute("src");
  try { const page = await caches.match(new URL("./", location.href).href); return Boolean(own && page && (await page.text()).includes(own)); } catch { return false; }
}

// `hidden` keeps it out of the way during a flight; the offer comes back when the run ends.
export function UpdateToast({ hidden = false }) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const sw = typeof navigator !== "undefined" ? navigator.serviceWorker : undefined;
    if (!sw || !sw.controller) return undefined;
    const onChange = async () => { if (!(await pageIsCurrent())) setReady(true); };
    sw.addEventListener("controllerchange", onChange);
    return () => sw.removeEventListener("controllerchange", onChange);
  }, []);
  if (!ready || hidden) return null;
  return (
    <div className="update-toast" role="status">
      <span>{t("A new version of Blue Strait is ready")}</span>
      <button type="button" className="go" onClick={() => location.reload()}>{t("Reload")}</button>
      <button type="button" className="ghost" onClick={() => setReady(false)}>{t("Later")}</button>
    </div>
  );
}
