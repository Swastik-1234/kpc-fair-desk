// Switching between the desk and the rep app without a page load: one app, two surfaces.
// The URL still changes (/ vs /rep), so links, reload and the Back button all work.
export function navigate(path: string) {
  if (location.pathname + location.search + location.hash === path) return;
  history.pushState(null, "", path);
  dispatchEvent(new Event("fd:path"));
}
export const isRepPath = () => location.pathname.startsWith("/rep");
/** Where the desk was, so "← Desk" lands back on the same page. */
export function rememberDesk() { try { sessionStorage.setItem("fd:deskHash", location.hash || "#/inbox"); } catch { /* ignore */ } }
export function deskHref() { try { return `/${sessionStorage.getItem("fd:deskHash") ?? "#/inbox"}`; } catch { return "/#/inbox"; } }
export function openRep(rep?: string) { rememberDesk(); navigate(`/rep${rep ? `?as=${rep}` : ""}`); }
export function openDesk() { navigate(deskHref()); }
