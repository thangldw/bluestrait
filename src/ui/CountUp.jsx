import { useEffect, useState } from "react";

// A number that counts up from zero when it appears (instantly with reduced motion).
export function CountUp({ value, ms = 900, reduced = false }) {
  const [shown, setShown] = useState(reduced ? value : 0);
  useEffect(() => {
    if (reduced || typeof requestAnimationFrame !== "function") { setShown(value); return undefined; }
    let raf = 0; const t0 = performance.now();
    const tick = (now) => { const k = Math.min(1, (now - t0) / ms); setShown(Math.round(value * (1 - Math.pow(1 - k, 3)))); if (k < 1) raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, ms, reduced]);
  return <>{shown.toLocaleString("en-US")}</>;
}
