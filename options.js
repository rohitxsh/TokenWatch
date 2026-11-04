import { getSettings, MIN_INTERVAL, SERVICES } from './shared.js';

const $ = (id) => document.getElementById(id);
const s = await getSettings();
$('background').checked = s.background;
$('intervalMin').value = s.intervalMin;
$('badge').checked = s.badge;

const btn = (text, label, onclick) => Object.assign(document.createElement('button'), { type: 'button', textContent: text, ariaLabel: label, title: label, onclick });

function move(row, dir) {
  const other = dir < 0 ? row.previousElementSibling : row.nextElementSibling;
  if (!other) return;
  dir < 0 ? other.before(row) : other.after(row);
  row.querySelector(dir < 0 ? '.up' : '.down').focus(); // keep keyboard focus on the moved row
  save();
}

for (const key of s.order) {
  const svc = SERVICES[key];
  const box = Object.assign(document.createElement('input'), { type: 'checkbox', id: 'svc-' + key, checked: s.services[key] });
  const label = document.createElement('label');
  label.append(box, ` ${svc.name} (${svc.host})`);
  const row = Object.assign(document.createElement('div'), { className: 'svc' });
  row.dataset.key = key;
  const up = btn('↑', `Move ${svc.name} up`, () => move(row, -1));
  const down = btn('↓', `Move ${svc.name} down`, () => move(row, 1));
  up.className = 'up';
  down.className = 'down';
  row.append(label, up, down);
  $('services').append(row);
  if (svc.note) { // inside the label so each row stays one element for reordering
    label.append(Object.assign(document.createElement('div'), { className: 'hint', id: 'note-' + key, textContent: svc.note }));
    box.setAttribute('aria-describedby', 'note-' + key);
  }
}

const check = (name, value, label, checked) => {
  const l = document.createElement('label');
  l.append(Object.assign(document.createElement('input'), { type: 'checkbox', name, value, checked }), ' ' + label);
  return l;
};
const ticked = (name) => [...document.querySelectorAll(`input[name=${name}]:checked`)].map((i) => i.value);

for (const key of s.order) $('badgeServices').append(check('badgeService', key, SERVICES[key].name, s.badgeServices.includes(key)));

// Metrics are matched by label, so "Weekly limit" means every ticked provider's weekly limit.
// Choices come from the last fetched results (the limits a provider reports vary by plan), from the ticked
// providers, or all enabled ones when none is ticked. A ticked metric with no data yet stays listed so it isn't lost.
async function fillMetrics(keep) {
  const picked = ticked('badgeService');
  const keys = picked.length ? picked : s.order.filter((k) => $('svc-' + k).checked);
  const stored = await chrome.storage.local.get(keys.map((k) => 'result:' + k));
  const labels = [...new Set(Object.values(stored).flatMap((r) => (r?.limits || []).filter((l) => typeof l.percentUsed === 'number').map((l) => l.label)))];
  const extra = keep.filter((l) => !labels.includes(l));
  $('badgeMetrics').replaceChildren(
    ...labels.map((l) => check('badgeMetric', l, l, keep.includes(l))),
    ...extra.map((l) => check('badgeMetric', l, `${l} (not in the latest data)`, true)),
  );
  if (!labels.length && !extra.length) $('badgeMetrics').append(Object.assign(document.createElement('span'), { className: 'hint', textContent: 'Appear once a provider has been fetched.' }));
}
await fillMetrics(s.badgeMetrics);

async function save() {
  const interval = Math.max(MIN_INTERVAL, Math.round(Number($('intervalMin').value) || 15));
  $('intervalMin').value = interval;
  const order = [...$('services').children].map((r) => r.dataset.key);
  await chrome.storage.local.set({
    settings: {
      background: $('background').checked,
      intervalMin: interval,
      badge: $('badge').checked,
      badgeServices: ticked('badgeService'),
      badgeMetrics: ticked('badgeMetric'),
      order,
      services: Object.fromEntries(order.map((k) => [k, $('svc-' + k).checked])),
    },
  });
  $('status').textContent = 'Saved.';
}

// One delegated listener, since the metric checkboxes are rebuilt. Provider or service changes refill the metrics first.
document.addEventListener('change', async (e) => {
  if (e.target.name === 'badgeService' || e.target.id?.startsWith('svc-')) await fillMetrics(ticked('badgeMetric'));
  save();
});
