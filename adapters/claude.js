// Claude adapter.
// Flow (captured 2026-10-16 from claude.ai/settings/usage, cookies only, no extra headers):
//   1. GET /api/organizations            -> [{ uuid, capabilities: ["chat","claude_pro"], ... }]
//   2. GET /api/organizations/{uuid}/usage
//        -> { limits: [{ kind:"session", group, percent, severity, resets_at, scope, is_active }, ...],
//             five_hour: { utilization, resets_at }, seven_day: {...}, seven_day_opus: null, ... }
// Max (captured 2026-10-24): orgs carry rate_limit_tier "default_claude_max_5x", and limits[] adds
//   { kind:"weekly_scoped", scope:{ model:{ id:null, display_name:"Fable" }, surface:null }, ... }
import { getJson, failed, result, num, isoOrNull } from './common.js';

const ORIGIN = 'https://claude.ai';
const HOST = 'claude.ai';
let org = null; // { uuid, plan } kept in memory only

export async function fetchUsage() {
  const raw = {};
  if (!org) {
    const r = await getJson(ORIGIN, '/api/organizations');
    if (!r.ok) return failed('claude', HOST, r, raw);
    raw.organizations = Array.isArray(r.json)
      ? r.json.map((o) => ({ capabilities: o.capabilities, rate_limit_tier: o.rate_limit_tier }))
      : r.json;
    org = pickOrg(r.json);
    if (!org) return result('claude', { status: 'parse_error', error: 'No chat organization found in /api/organizations.', raw });
  }

  const r = await getJson(ORIGIN, `/api/organizations/${org.uuid}/usage`);
  if (!r.ok) {
    if (r.status === 403 || r.status === 404) org = null; // org may have changed; re-discover next time
    return failed('claude', HOST, r, raw);
  }
  raw.usage = r.json;
  const limits = parseUsage(r.json);
  if (!limits.length) return result('claude', { plan: org.plan, status: 'parse_error', error: 'No limits found in /usage response.', raw });
  return result('claude', { plan: org.plan, limits, raw });
}

export function pickOrg(orgs) {
  if (!Array.isArray(orgs)) return null;
  const chat = orgs.filter((o) => o?.uuid && o.capabilities?.includes('chat'));
  const o = chat.find((x) => x.capabilities.some((c) => /^claude_(max|pro)$/.test(c))) || chat[0];
  if (!o) return null;
  const tier = o.rate_limit_tier?.match(/max_(\d+x)/)?.[1]; // e.g. "default_claude_max_5x"
  const plan = o.capabilities.includes('claude_max') ? (tier ? `Max ${tier}` : 'Max') : o.capabilities.includes('claude_pro') ? 'Pro' : null;
  return { uuid: o.uuid, plan };
}

const LABELS = { session: '5-hour limit', weekly_all: 'Weekly limit', weekly_scoped: 'Weekly limit' };
const titleCase = (s) => s.replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase());
const nameOf = (v) => (typeof v === 'string' ? v : v?.display_name || v?.id || null);
// Max adds per-model weekly limits whose scope is an object: { model: { id, display_name }, surface }.
const scopeName = (s) => (typeof s === 'string' ? s : s && (nameOf(s.model) || nameOf(s.surface)));

export function parseUsage(u) {
  if (Array.isArray(u?.limits) && u.limits.length) {
    return u.limits.map((l) => {
      const scope = scopeName(l.scope);
      return {
        id: l.kind + (scope ? ':' + scope : ''),
        label: (LABELS[l.kind] || titleCase(String(l.kind))) + (scope ? ` (${scope})` : ''),
        percentUsed: num(l.percent),
        used: null,
        max: null,
        resetsAt: isoOrNull(l.resets_at),
      };
    });
  }
  // Older shape: top-level windows like five_hour / seven_day / seven_day_opus with { utilization, resets_at }.
  return Object.entries(u || {})
    .filter(([, v]) => v && typeof v.utilization === 'number')
    .map(([k, v]) => ({ id: k, label: titleCase(k), percentUsed: v.utilization, used: null, max: null, resetsAt: isoOrNull(v.resets_at) }));
}
