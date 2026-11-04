// Claude API (Console) adapter: "Spend this month" on platform.claude.com/dashboard and the credit balance on
// platform.claude.com/settings/billing. Flow (captured 2026-11-04, cookies only; all money in cents):
//   1. GET /api/organizations                     -> [{ uuid, capabilities: ["api","api_individual",...], billing_type: "prepaid" }, ...]
//   2. GET /api/organizations/{uuid}/current_spend -> { amount: 4068, resets_at: "2026-12-01T00:00:00Z" }   ($40.68)
//      GET /api/organizations/{uuid}/spend_limits  -> { spend_limits: [{ limit_usd: 10000, type: "self_selected_spend_limit" }],
//                                                       enforced_limit_usd: 50000 }   ($100 own limit, $500 tier cap)
//      GET /api/organizations/{uuid}/prepaid/credits -> { amount: 5576, currency: "USD", ... }   ($55.76)
import { getJson, failed, result, num, isoOrNull, usd as dollars } from './common.js';

const ORIGIN = 'https://platform.claude.com';
const HOST = 'platform.claude.com';
let orgId = null; // memory only

export async function fetchUsage() {
  const raw = {};
  if (!orgId) {
    const r = await getJson(ORIGIN, '/api/organizations');
    if (!r.ok) return failed('claudeApi', HOST, r, raw);
    raw.organizations = Array.isArray(r.json) ? r.json.map((o) => ({ capabilities: o.capabilities, billing_type: o.billing_type })) : r.json;
    orgId = pickApiOrg(r.json);
    if (!orgId) return result('claudeApi', { status: 'parse_error', error: 'No API organization found in /api/organizations.', raw });
  }

  const base = `/api/organizations/${orgId}`;
  const [spend, limits, credits] = await Promise.all(['/current_spend', '/spend_limits', '/prepaid/credits'].map((p) => getJson(ORIGIN, base + p)));
  if (!spend.ok) {
    if (spend.status === 403 || spend.status === 404) orgId = null; // org may have changed; re-discover next time
    return failed('claudeApi', HOST, spend, raw);
  }
  // Limits and credits are extras: an invoiced org may have no prepaid balance, so their failures are ignored.
  raw.usage = { current_spend: spend.json, spend_limits: limits.ok ? limits.json : null, credits: credits.ok ? { amount: credits.json?.amount, currency: credits.json?.currency } : null };
  const rows = parseUsage(spend.json, limits.ok ? limits.json : null, credits.ok ? credits.json : null);
  if (!rows.length) return result('claudeApi', { status: 'parse_error', error: 'No amount in /current_spend response.', raw });
  return result('claudeApi', { limits: rows, raw });
}

export function pickApiOrg(orgs) {
  return Array.isArray(orgs) ? orgs.find((o) => o?.uuid && o.capabilities?.includes('api'))?.uuid ?? null : null;
}

const usd = (cents) => dollars(cents / 100);

export function parseUsage(spend, limits, credits) {
  const used = num(spend?.amount);
  if (used === null) return [];
  // The dashboard bar uses the org's own limit; the tier cap (enforced_limit_usd) applies when none is set.
  const own = (limits?.spend_limits || []).map((l) => num(l?.limit_usd)).filter((v) => v > 0);
  const max = own.length ? Math.min(...own) : num(limits?.enforced_limit_usd) || null;
  const rows = [{
    id: 'spend',
    label: 'Monthly spend',
    percentUsed: max ? Math.round((used / max) * 1000) / 10 : null,
    used: null,
    max: null,
    resetsAt: isoOrNull(spend.resets_at),
    text: max ? `${usd(used)} of ${usd(max)}` : usd(used),
  }];
  const balance = num(credits?.amount);
  if (balance !== null) rows.push({ id: 'credits', label: 'Credit balance', percentUsed: null, used: null, max: null, resetsAt: null, text: usd(balance) + ' left' });
  return rows;
}
