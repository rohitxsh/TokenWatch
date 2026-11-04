// Fetch helpers shared by the adapters.

// Request origin+path as JSON (GET unless `init` says otherwise). Tries the service worker first; if that fails for any
// reason (SameSite cookies, Cloudflare, missing page headers), re-runs the same
// fetch inside an already-open tab of that site (MAIN world). Never opens tabs.
// `valid(json)` lets a caller treat a 200 as a failure (e.g. a session response without a token).
// `parse(text, contentType)` turns the body into `json` (undefined = unparseable); defaults to JSON.
export async function getJson(origin, path, init = {}, valid = () => true, parse = parseJson) {
  let res;
  try {
    const r = await fetch(origin + path, { ...init, credentials: 'include' });
    res = check(toRes(r.status, r.headers.get('content-type'), await r.text(), parse), valid);
  } catch (e) {
    res = { status: 0, ok: false, error: String(e?.message || e) };
  }
  if (res.ok) return res;

  const t = await inTab(origin, async (p, i) => {
    try {
      const r = await fetch(p, { ...i, credentials: 'include' });
      return { status: r.status, type: r.headers.get('content-type'), text: await r.text() };
    } catch (e) {
      return { status: 0, error: String(e) };
    }
  }, [path, init]);
  if (t.status) return { ...check(tabRes(t, parse), valid), viaTab: true };
  return { ...res, noTab: t.noTab };
}

// Run `func(...args)` in each open tab of `origin` (MAIN world) until one returns `{ status, ... }` with a non-zero status.
// For providers whose login lives in the page (e.g. a token in localStorage): `func` reads it and makes the calls there,
// so the token never leaves the tab and only `func`'s return value comes back. `func` is serialized by executeScript,
// so it must be self-contained. Never opens tabs. Returns `{ status: 0, noTab }` when no tab answered.
export async function inTab(origin, func, args = []) {
  let tabs = [];
  try { tabs = await chrome.tabs.query({ url: origin + '/*', discarded: false }); } catch {}
  let last = null;
  for (const tab of tabs) {
    try {
      const [{ result }] = await chrome.scripting.executeScript({ target: { tabId: tab.id }, world: 'MAIN', args, func });
      if (result?.status) return result;
      last = result?.error || last;
    } catch {} // tab still loading, crashed, or on an error page: try the next one
  }
  return { status: 0, error: last || (tabs.length ? 'no open tab responded' : 'no open tab'), noTab: !tabs.length };
}

// Turn an inTab() result `{ status, type, text }` into the same shape getJson() returns.
export const tabRes = (t, parse = parseJson) => (t.status ? toRes(t.status, t.type, t.text, parse) : { status: 0, ok: false, error: t.error, noTab: t.noTab });

const check = (res, valid) => ({ ...res, ok: res.ok && !!valid(res.json) });

const parseJson = (text, type) => (/json/i.test(type || '') ? JSON.parse(text) : undefined);

export function toRes(status, type, text, parse = parseJson) {
  let json;
  try { json = parse(text || '', type || ''); } catch {}
  return {
    status,
    json,
    ok: status >= 200 && status < 300 && json !== undefined,
    cloudflare: json === undefined && /cf-chl|challenge-platform|Just a moment/i.test(text || ''),
  };
}

export function result(service, fields) {
  return { service, plan: null, limits: [], fetchedAt: new Date().toISOString(), status: 'ok', error: null, ...fields };
}

// Turn a failed getJson() response into a normalized result.
export function failed(service, host, r, raw) {
  const hint = r.noTab ? ` Open a ${host} tab, then refresh.` : '';
  const out = (status, error) => result(service, { status, error, raw });
  if (r.cloudflare) return out('unavailable', `Blocked by a Cloudflare check.${hint || ` Reload your ${host} tab, complete any check, then refresh.`}`);
  if (r.status === 401 || r.status === 403) return out('logged_out', `HTTP ${r.status} from ${host}.${hint}`);
  if (r.status === 429) return out('unavailable', `Rate limited by ${host} (HTTP 429). Backing off.`);
  if (r.status === 0) return out('unavailable', `Network error: ${r.error}.${hint}`);
  if (r.status >= 200 && r.status < 300) return out('parse_error', `${host} returned a response that couldn't be parsed.`);
  return out('unavailable', `HTTP ${r.status} from ${host}.${hint}`);
}

// shortcut: formats as USD, which is all both API consoles show; add Intl currency if a non-USD org shows up.
export const usd = (dollars) => '$' + dollars.toFixed(2).replace(/\.00$/, '');
export const num = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : null);
export const isoOrNull = (v) => (v && !Number.isNaN(Date.parse(v)) ? new Date(v).toISOString() : null);
