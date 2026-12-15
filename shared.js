// Shared by background, popup and options.
export const SERVICES = {
  claude: { name: 'Claude', host: 'claude.ai', url: 'https://claude.ai/settings/usage' },
  chatgpt: { name: 'ChatGPT', host: 'chatgpt.com', url: 'https://chatgpt.com/settings/usage?tab=overview' },
  gemini: { name: 'Gemini', host: 'gemini.google.com', url: 'https://gemini.google.com/usage' },
  claudeApi: { name: 'Claude API', host: 'platform.claude.com', url: 'https://platform.claude.com/dashboard' },
  openaiApi: { name: 'OpenAI API', host: 'platform.openai.com', url: 'https://platform.openai.com/settings/organization/billing/overview',
    off: true, note: 'Off by default: only refreshes while a platform.openai.com tab is open, because its dashboard login lives in that page.' },
  deepseekApi: { name: 'DeepSeek API', host: 'platform.deepseek.com', url: 'https://platform.deepseek.com/usage',
    off: true, note: 'Off by default: only refreshes while a platform.deepseek.com tab is open, because its dashboard login lives in that page.' },
};

export const MIN_INTERVAL = 5;
// badgeServices [] = all enabled services; badgeMetrics [] = any limit, else only limits with those labels.
const DEFAULTS = { intervalMin: 15, background: true, badge: true, badgeServices: [], badgeMetrics: [], services: Object.fromEntries(Object.entries(SERVICES).map(([k, v]) => [k, !v.off])) };

export async function getSettings() {
  const { settings: s = {} } = await chrome.storage.local.get('settings');
  // Saved card order, unknown keys dropped and newly added services appended.
  const order = [...new Set([...(s.order || []), ...Object.keys(SERVICES)])].filter((k) => k in SERVICES);
  return { ...DEFAULTS, ...s, services: { ...DEFAULTS.services, ...s.services }, order };
}

// green < 70, amber 70–90, red > 90
export const level = (p) => (p > 90 ? 'crit' : p >= 70 ? 'warn' : 'ok');
export const COLORS = { ok: '#1e8e3e', warn: '#e8a200', crit: '#d93025' };
