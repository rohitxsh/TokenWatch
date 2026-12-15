// Run: node --test tests/
// Samples are trimmed copies of real responses captured 2026-10-16.
import test from 'node:test';
import assert from 'node:assert/strict';
import { parseUsage as parseClaude, pickOrg } from '../adapters/claude.js';
import { parseUsage as parseChatgpt } from '../adapters/chatgpt.js';
import { parseUsage as parseGemini, unwrapRpc } from '../adapters/gemini.js';
import { toRes, tabRes, inTab } from '../adapters/common.js';
import { parseUsage as parseClaudeApi, pickApiOrg } from '../adapters/claude-api.js';
import { parseUsage as parseOpenaiApi } from '../adapters/openai-api.js';
import { parseUsage as parseDeepseekApi } from '../adapters/deepseek-api.js';

test('claude: limits[] array', () => {
  const limits = parseClaude({
    five_hour: { utilization: 11, resets_at: '2026-10-16T19:00:00.356917+00:00' },
    seven_day_opus: null,
    limits: [
      { kind: 'session', group: 'session', percent: 11, severity: 'normal', resets_at: '2026-10-16T19:00:00.356917+00:00', scope: null, is_active: true },
      { kind: 'weekly_all', group: 'weekly', percent: 5, severity: 'normal', resets_at: '2026-10-20T23:00:00.356936+00:00', scope: null, is_active: false },
    ],
  });
  assert.deepEqual(limits, [
    { id: 'session', label: '5-hour limit', percentUsed: 11, used: null, max: null, resetsAt: '2026-10-16T19:00:00.356Z' },
    { id: 'weekly_all', label: 'Weekly limit', percentUsed: 5, used: null, max: null, resetsAt: '2026-10-20T23:00:00.356Z' },
  ]);
});

test('claude: Max per-model weekly_scoped limit (captured 2026-10-24)', () => {
  const limits = parseClaude({
    seven_day: { utilization: 2, resets_at: '2026-10-27T23:00:00.121198+00:00' },
    limits: [
      { kind: 'session', group: 'session', percent: 18, severity: 'normal', resets_at: '2026-10-24T20:10:00.143171+00:00', scope: null, is_active: true },
      { kind: 'weekly_all', group: 'weekly', percent: 2, severity: 'normal', resets_at: '2026-10-27T23:00:00.143202+00:00', scope: null, is_active: false },
      { kind: 'weekly_scoped', group: 'weekly', percent: 0, severity: 'normal', resets_at: '2026-10-27T23:00:00+00:00', scope: { model: { id: null, display_name: 'Fable' }, surface: null }, is_active: false },
    ],
  });
  assert.deepEqual(limits.map((l) => [l.id, l.label, l.percentUsed]), [
    ['session', '5-hour limit', 18],
    ['weekly_all', 'Weekly limit', 2],
    ['weekly_scoped:Fable', 'Weekly limit (Fable)', 0],
  ]);
});

test('claude: falls back to top-level windows, ignores nulls', () => {
  const limits = parseClaude({ five_hour: { utilization: 40, resets_at: null }, seven_day: { utilization: 3, resets_at: '2026-10-20T23:00:00Z' }, seven_day_opus: null });
  assert.deepEqual(limits.map((l) => [l.id, l.percentUsed]), [['five_hour', 40], ['seven_day', 3]]);
  assert.deepEqual(parseClaude({ limits: [], tangelo: null }), []);
});

test('claude: org + plan', () => {
  assert.deepEqual(pickOrg([{ uuid: 'a', capabilities: ['api'] }, { uuid: 'b', capabilities: ['chat', 'claude_pro'] }]), { uuid: 'b', plan: 'Pro' });
  assert.equal(pickOrg([{ uuid: 'c', capabilities: ['chat', 'claude_max'] }]).plan, 'Max');
  assert.equal(pickOrg([{ uuid: 'c', capabilities: ['chat', 'claude_max'], rate_limit_tier: 'default_claude_max_5x' }]).plan, 'Max 5x');
  assert.equal(pickOrg({ error: 'x' }), null);
});

test('chatgpt: wham usage (Plan limits page)', () => {
  const limits = parseChatgpt({
    plan_type: 'plus',
    rate_limit: {
      allowed: false, limit_reached: true,
      primary_window: { used_percent: 100, limit_window_seconds: 18000, reset_after_seconds: 2975, reset_at: 1792178503 },
      secondary_window: { used_percent: 26, limit_window_seconds: 604800, reset_after_seconds: 509119, reset_at: 1792684646 },
    },
  });
  assert.deepEqual(limits.map((l) => [l.id, l.label, l.percentUsed]), [
    ['primary', '5-hour limit', 100],
    ['secondary', 'Weekly limit', 26],
  ]);
  assert.equal(limits[0].resetsAt, new Date(1792178503000).toISOString());
  assert.deepEqual(parseChatgpt({ rate_limit: null }), []);
});

test('chatgpt: Pro has only a weekly primary window (captured 2026-10-24)', () => {
  const limits = parseChatgpt({
    plan_type: 'prolite',
    rate_limit: {
      allowed: true, limit_reached: false,
      primary_window: { used_percent: 0, limit_window_seconds: 604800, reset_after_seconds: 538065, reset_at: 1793395816 },
      secondary_window: null,
    },
    additional_rate_limits: null,
  });
  assert.deepEqual(limits.map((l) => [l.id, l.label, l.percentUsed]), [['primary', 'Weekly limit', 0]]);
});

test('gemini: batchexecute jSf9Qc', () => {
  const body = ")]}'\n\n202\n" + JSON.stringify([
    ['wrb.fr', 'jSf9Qc', '[2,[[41465,0.14299671,2,[[1792696109,536930000]]],[2213,0.08,1,[[1792188509,536830000]]]],false]', null, null, null, 'generic'],
    ['di', 136], ['af.httprm', 135, '0', 11],
  ]) + '\n25\n[["e",4,null,null,143]]\n';
  const limits = parseGemini(unwrapRpc(body));
  assert.deepEqual(limits.map((l) => [l.id, l.label, l.percentUsed]), [
    ['kind_1', 'Current limit', 8],
    ['kind_2', 'Weekly limit', 14.3],
  ]);
  assert.equal(limits[0].resetsAt, new Date(1792188509000).toISOString());
  assert.equal(unwrapRpc(")]}'\n\n25\n[[\"e\",4,null,null,143]]\n"), undefined);
  assert.deepEqual(parseGemini(undefined), []);
});

test('common: toRes detects JSON and Cloudflare', () => {
  assert.equal(toRes(200, 'application/json', '{"a":1}').ok, true);
  assert.equal(toRes(403, 'text/html', '<title>Just a moment...</title>').cloudflare, true);
  assert.equal(toRes(200, 'text/html', '<html>').ok, false);
  assert.equal(toRes(200, 'text/html', '<x>"SNlM0e":"tok"</x>', (t) => t.match(/"SNlM0e":"([^"]+)"/)?.[1] ?? null).json, 'tok');
});

test('claude api: spend vs own limit + credit balance (captured 2026-11-04)', () => {
  const rows = parseClaudeApi(
    { amount: 4068, resets_at: '2026-12-01T00:00:00Z' },
    { spend_limits: [{ id: 'x', limit_usd: 10000, limit_action: 'notify_and_pause', type: 'self_selected_spend_limit' }], enforced_limit_usd: 50000 },
    { amount: 5576, currency: 'USD', balance: { money: null, credits: { amount_minor: 5576, exponent: 2 } } },
  );
  assert.deepEqual(rows.map((l) => [l.id, l.label, l.percentUsed, l.text]), [
    ['spend', 'Monthly spend', 40.7, '$40.68 of $100'],
    ['credits', 'Credit balance', null, '$55.76 left'],
  ]);
  assert.equal(rows[0].resetsAt, '2026-12-01T00:00:00.000Z');
});

test('claude api: falls back to tier cap, then to plain spend; picks the api org', () => {
  assert.equal(parseClaudeApi({ amount: 2500 }, { spend_limits: [], enforced_limit_usd: 50000 }, null)[0].percentUsed, 5);
  assert.deepEqual(parseClaudeApi({ amount: 2500 }, null, null).map((l) => [l.percentUsed, l.text]), [[null, '$25']]);
  assert.deepEqual(parseClaudeApi({ error: 'x' }, null, null), []);
  assert.equal(pickApiOrg([{ uuid: 'a', capabilities: ['chat', 'claude_max'] }, { uuid: 'b', capabilities: ['api', 'api_individual'] }]), 'b');
  assert.equal(pickApiOrg([{ uuid: 'a', capabilities: ['chat'] }]), null);
});

test('openai api: credit_grants (captured 2026-11-04)', () => {
  const rows = parseOpenaiApi({
    object: 'credit_summary', total_granted: 54.0, total_used: 0.0, total_available: 54.0, total_paid_available: 0.0,
    grants: { object: 'list', data: [{ object: 'credit_summary', id: 'x', grant_amount: 54.0, used_amount: 0.0, effective_at: 1793460431.768395, expires_at: 1794904116.0 }] },
  });
  assert.deepEqual(rows.map((l) => [l.id, l.label, l.percentUsed, l.text]), [['credits', 'Credit balance', 0, '$54 left of $54']]);
  assert.equal(parseOpenaiApi({ total_granted: 20, total_used: 7.5, total_available: 12.5 })[0].text, '$12.50 left of $20');
  assert.equal(parseOpenaiApi({ total_granted: 20, total_used: 7.5, total_available: 12.5 })[0].percentUsed, 37.5);
  assert.deepEqual(parseOpenaiApi({ error: { message: 'x' } }), []);
});

test('deepseek api: get_user_summary (captured 2026-12-15)', () => {
  const rows = parseDeepseekApi({ code: 0, msg: '', data: { biz_code: 0, biz_msg: '', biz_data: {
    normal_wallets: [{ currency: 'USD', balance: '7.7020570400000000', token_estimation: '0' }],
    bonus_wallets: [{ currency: 'USD', balance: '0', token_estimation: '0' }],
    total_costs: [{ currency: 'USD', amount: '2.2979429600000000' }],
  }, biz_toast: null }, toast: null });
  assert.deepEqual(rows.map((l) => [l.id, l.label, l.percentUsed, l.text]), [
    ['credits', 'Credit balance', null, '$7.70 left'],
    ['cost', 'Total cost', null, '$2.30'],
  ]);
  const cny = parseDeepseekApi({ data: { biz_data: { normal_wallets: [{ currency: 'CNY', balance: '10' }], bonus_wallets: [{ currency: 'CNY', balance: '5.5' }], total_costs: [] } } });
  assert.deepEqual(cny.map((l) => l.text), ['15.50 CNY left']);
  assert.deepEqual(parseDeepseekApi({ code: 40003, msg: 'x', data: null }), []);
});

test('common: inTab skips tabs that fail or return no status; tabRes maps results', async () => {
  const replies = { 1: () => { throw new Error('loading'); }, 2: () => ({ status: 0, error: 'boom' }), 3: () => ({ status: 401 }) };
  globalThis.chrome = {
    tabs: { query: async () => [{ id: 1 }, { id: 2 }, { id: 3 }] },
    scripting: { executeScript: async ({ target }) => [{ result: replies[target.tabId]() }] },
  };
  assert.deepEqual(await inTab('https://x.test', () => {}), { status: 401 });
  assert.equal(tabRes({ status: 401 }).ok, false);
  assert.equal(tabRes({ status: 200, type: 'application/json', text: '{"a":1}' }).json.a, 1);
  chrome.tabs.query = async () => [{ id: 2 }];
  assert.deepEqual(await inTab('https://x.test', () => {}), { status: 0, error: 'boom', noTab: false });
  chrome.tabs.query = async () => [];
  assert.equal(tabRes(await inTab('https://x.test', () => {})).noTab, true);
  delete globalThis.chrome;
});
