// DeepSeek API adapter: balance and total cost from platform.deepseek.com/usage. Flow (captured 2026-12-15):
//   localStorage["userToken"] = { value: "<token>", __version }. Cookies alone get an empty HTTP 202.
//   GET /api/v0/users/get_user_summary  Authorization: Bearer <token>  (cookies too)
//     -> { code: 0, data: { biz_code: 0, biz_data: {
//          normal_wallets: [{ currency: "USD", balance: "7.70…" }],   topped-up balance (decimal strings)
//          bonus_wallets:  [{ currency: "USD", balance: "0" }],        granted balance
//          total_costs:    [{ currency: "USD", amount: "2.29…" }] } } }
// The token stays inside the page like OpenAI's, so this needs an open platform.deepseek.com tab.
import { inTab, tabRes, failed, result, usd } from './common.js';

const ORIGIN = 'https://platform.deepseek.com';
const HOST = 'platform.deepseek.com';

export async function fetchUsage() {
  const r = tabRes(await inTab(ORIGIN, inPage));
  if (r.noTab) return result('deepseekApi', { status: 'unavailable', error: `Needs an open ${HOST} tab: the dashboard login lives in that page. Open one, then refresh.` });
  if (!r.ok) return failed('deepseekApi', HOST, r, {});
  const limits = parseUsage(r.json);
  if (!limits.length) return result('deepseekApi', { status: 'parse_error', error: r.json?.msg || r.json?.data?.biz_msg || 'No wallets in get_user_summary response.', raw: r.json });
  return result('deepseekApi', { limits, raw: r.json });
}

// Runs in the page via inTab(), so it must not reference anything outside itself.
async function inPage() {
  try {
    let token;
    try { token = JSON.parse(localStorage.getItem('userToken'))?.value; } catch {}
    if (!token) return { status: 401 }; // signed out
    const r = await fetch('/api/v0/users/get_user_summary', { credentials: 'include', headers: { Authorization: 'Bearer ' + token } });
    return { status: r.status, type: r.headers.get('content-type'), text: await r.text() };
  } catch (e) {
    return { status: 0, error: String(e) };
  }
}

const money = (n, cur) => (cur === 'USD' ? usd(n) : `${n.toFixed(2)} ${cur}`);

// Sums the entries per currency: { USD: 7.7, ... }.
function byCurrency(list, field) {
  const out = {};
  for (const w of Array.isArray(list) ? list : []) {
    const v = Number(w?.[field]);
    if (w?.currency && Number.isFinite(v)) out[w.currency] = (out[w.currency] || 0) + v;
  }
  return out;
}

export function parseUsage(j) {
  const d = j?.data?.biz_data;
  if (!d) return [];
  const row = (id, label, text) => ({ id, label, percentUsed: null, used: null, max: null, resetsAt: null, text });
  // Topped-up plus granted, like the other consoles' "Credit balance".
  const bal = byCurrency([...(d.normal_wallets || []), ...(d.bonus_wallets || [])], 'balance');
  const cost = byCurrency(d.total_costs, 'amount');
  const rows = [];
  if (Object.keys(bal).length) rows.push(row('credits', 'Credit balance', Object.entries(bal).map(([c, v]) => money(v, c) + ' left').join(' · ')));
  if (Object.keys(cost).length) rows.push(row('cost', 'Total cost', Object.entries(cost).map(([c, v]) => money(v, c)).join(' · ')));
  return rows;
}
