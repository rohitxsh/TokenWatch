// OpenAI API adapter: "Credit remaining" on platform.openai.com/home (same number as Settings → Billing).
// Flow (captured 2026-11-04). The dashboard's login lives in the page, not in cookies:
//   1. localStorage["oai-auth:onboard"].accessToken (JWT). api.openai.com rejects it directly (401).
//   2. POST https://api.openai.com/v1/dashboard/onboarding/login  Authorization: Bearer <JWT>, body {}
//        -> { user: { session: { sensitive_id: "sess-…" }, orgs: {...} } }   (the page makes this call on every load)
//   3. GET  https://api.openai.com/v1/dashboard/billing/credit_grants  Authorization: Bearer <sess-…>
//        -> { object: "credit_summary", total_granted: 54.0, total_used: 0.0, total_available: 54.0, ... }   (dollars)
// Both tokens stay inside the page: the extension only gets credit_grants back. So this needs an open
// platform.openai.com tab, and the background worker never fetches anything here itself.
import { inTab, tabRes, failed, result, num, usd } from './common.js';

const ORIGIN = 'https://platform.openai.com';
const HOST = 'platform.openai.com';

export async function fetchUsage() {
  const r = tabRes(await inTab(ORIGIN, inPage));
  if (r.noTab) return result('openaiApi', { status: 'unavailable', error: `Needs an open ${HOST} tab: the dashboard login lives in that page. Open one, then refresh.` });
  if (!r.ok) return failed('openaiApi', HOST, r, {});
  const limits = parseUsage(r.json);
  if (!limits.length) return result('openaiApi', { status: 'parse_error', error: 'No total_available in credit_grants response.', raw: r.json });
  return result('openaiApi', { limits, raw: r.json });
}

// Runs in the page via inTab(), so it must not reference anything outside itself.
async function inPage() {
  try {
    let jwt;
    try { jwt = JSON.parse(localStorage.getItem('oai-auth:onboard'))?.accessToken; } catch {}
    if (!jwt) return { status: 401 }; // signed out
    // shortcut: logs in on every refresh like a page load does; cache the sess- key in sessionStorage if OpenAI starts rate-limiting it.
    const login = await fetch('https://api.openai.com/v1/dashboard/onboarding/login', {
      method: 'POST', headers: { Authorization: 'Bearer ' + jwt, 'Content-Type': 'application/json' }, body: '{}',
    });
    if (!login.ok) return { status: login.status };
    const sess = (await login.json())?.user?.session?.sensitive_id;
    if (!sess) return { status: 401 };
    const r = await fetch('https://api.openai.com/v1/dashboard/billing/credit_grants', { headers: { Authorization: 'Bearer ' + sess } });
    return { status: r.status, type: r.headers.get('content-type'), text: await r.text() };
  } catch (e) {
    return { status: 0, error: String(e) };
  }
}

export function parseUsage(g) {
  const left = num(g?.total_available);
  if (left === null) return [];
  const granted = num(g.total_granted), used = num(g.total_used);
  return [{
    id: 'credits',
    label: 'Credit balance',
    percentUsed: granted && used !== null ? Math.round((used / granted) * 1000) / 10 : null,
    used: null,
    max: null,
    resetsAt: null,
    text: granted ? `${usd(left)} left of ${usd(granted)}` : `${usd(left)} left`,
  }];
}
