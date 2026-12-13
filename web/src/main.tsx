import { StrictMode, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
// Fonts are bundled (no network at a fair): Inter for the UI, JetBrains Mono for numbers, Noto for Indian scripts.
import "@fontsource/inter/400.css";
import "@fontsource/inter/500.css";
import "@fontsource/inter/600.css";
import "@fontsource/inter/700.css";
import "@fontsource/jetbrains-mono/400.css";
import "@fontsource/noto-sans-tamil/500.css";
import "@fontsource/noto-sans-gujarati/500.css";
import "@fontsource/noto-sans-devanagari/500.css";
import "./ds.css";
import Desk from "./desk/Desk.tsx";
import RepApp from "./rep/RepApp.tsx";

// Theme: an explicit choice wins, else follow the OS. Storage can be blocked; never let that break the app.
try { const t = localStorage.getItem("desk:theme"); if (t === "light" || t === "dark") document.documentElement.dataset.theme = t; } catch { /* ignore */ }
try { const s = localStorage.getItem("fd:skin"); if (s) document.documentElement.dataset.skin = s; } catch { /* ignore */ }
// Cards lit by the cursor (Midnight skin): each card knows where the pointer is over it.
addEventListener("pointermove", (e) => {
  const el = (e.target as HTMLElement | null)?.closest?.(".kpi, .panel, .fcard, .lc, .hl") as HTMLElement | null;
  if (!el) return;
  const r = el.getBoundingClientRect();
  el.style.setProperty("--mx", `${e.clientX - r.left}px`); el.style.setProperty("--my", `${e.clientY - r.top}px`);
}, { passive: true });

import { isRepPath } from "./lib/nav.ts";

/** Both surfaces stay mounted once opened, so switching is instant and keeps your place. */
function Root() {
  const [rep, setRep] = useState(isRepPath);
  const [repSeen, setRepSeen] = useState(rep);
  const [deskSeen, setDeskSeen] = useState(!rep);
  useEffect(() => {
    const h = () => { const r = isRepPath(); setRep(r); if (r) setRepSeen(true); else { setDeskSeen(true); dispatchEvent(new HashChangeEvent("hashchange")); } };
    addEventListener("popstate", h); addEventListener("fd:path", h);
    return () => { removeEventListener("popstate", h); removeEventListener("fd:path", h); };
  }, []);
  useEffect(() => { if (rep) document.title = "Rep app · KPC Fair Desk"; }, [rep]);
  // Warm the other surface once the first one is idle, so even the first switch is instant.
  useEffect(() => { const t = setTimeout(() => { setRepSeen(true); setDeskSeen(true); }, 1500); return () => clearTimeout(t); }, []);
  return (
    <>
      {deskSeen ? <div style={{ display: rep ? "none" : "contents" }}><Desk /></div> : null}
      {repSeen ? <div style={{ display: rep ? "contents" : "none" }}><RepApp /></div> : null}
    </>
  );
}
createRoot(document.getElementById("root")!).render(<StrictMode><Root /></StrictMode>);
