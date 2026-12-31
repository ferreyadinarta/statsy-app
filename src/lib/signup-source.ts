const KEY = "statsy-entry";

// Runs on every page: remembers how this visit began, a campaign name or the first page seen.
// public/landing/index.html carries its own copy.
export const ENTRY_SCRIPT = `try{sessionStorage.getItem("${KEY}")||sessionStorage.setItem("${KEY}",new URLSearchParams(location.search).get("utm_source")||(location.pathname!="/"?location.pathname:document.referrer?new URL(document.referrer).hostname:"/"))}catch(e){}`;

const AUTH_PAGES = ["/signup", "/login"];

export function signupSource(): string {
  const campaign = new URLSearchParams(window.location.search).get("utm_source");
  if (campaign) return campaign;
  try {
    const entry = sessionStorage.getItem(KEY);
    if (entry && !AUTH_PAGES.includes(entry)) return entry;
  } catch { /* storage is blocked */ }
  try {
    const from = new URL(document.referrer);
    return from.host === window.location.host ? from.pathname : from.hostname;
  } catch {
    return "direct";
  }
}
