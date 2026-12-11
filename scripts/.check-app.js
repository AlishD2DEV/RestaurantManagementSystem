
;

/* =========================================================================
 * Data slices (synthetic, deterministic seeded per preset so renders stay stable)
 * ========================================================================= */
const SEED = 0xC0FFEE; // arbitrary well-distributed start
function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const rng = mulberry32(SEED);
const daysBack = 30; // rolling window for revenue / daily trends
const cats = ['Electronics', 'Apparel', 'Grocery', 'Home & Living', 'Other'];
const channels = ['Morning Shift', 'Afternoon Shift', 'Evening Shift', 'Night Shift'];
const payMethods = ['Cash', 'Card', 'Voucher'];
const levels = [3, 12, 27, 61, 96]; // queue depth samples
const capacity = 100;

// daily revenue (k USD) — base growth curve + seeded jitter + weekday bias
function revenueSeries(n) {
  const out = []; let v = 420;
  for (let i = 0; i < n; i++) {
    v += (rng() - 0.5) * 60 + 18;            // step up ~18k/day
    v *= 0.997 + (rng() - 0.5) * 0.03;       // gentle multiplicative drift
    out.push(+v.toFixed(1));
  }
  return out;
}
const revByDay = revenueSeries(daysBack);

function channelSeries(name) {
  // activity breadth by channel (thousands) — structured spread
  const base = { 'Morning Shift': 14, 'Afternoon Shift': 22, 'Evening Shift': 17, 'Night Shift': 10 };
  return Array.from({ length: daysBack }, (_, i) => +((base[name] || 8) * (0.85 + 0.15 * Math.sin(i / 4) + (rng() - 0.5) * 0.3)).toFixed(1));
}
const chByDay = {}; channels.forEach(c => (chByDay[c] = channelSeries(c)));

function catSeries(weekIndex) {
  // total share per weekIndex — 5 stable distributions pulled apart by week
  const shares = [[0.30,0.12,0.22,0.20,0.18],[0.25,0.16,0.18,0.24,0.17],[0.22,0.18,0.17,0.23,0.20],[0.26,0.15,0.20,0.22,0.17]];
  const row = shares[(weekIndex + 3) % 4];
  const totals = row.reduce((a, b) => a + b, 0);
  return cats.map((c, i) => +(row[i] / totals * 100).toFixed(1)); // percent cells
}

function dailyAgg(baseDay, widthDays, fn) {
  // sum fn(k) over [baseDay, baseDay+widthDays)
  let s = 0; for (let k = 0; k < widthDays; k++) s += fn(baseDay + k); return s;
}
function avgPriceSeries(daysBack) {
  const out = []; let v = 42;
  for (let i = 0; i < daysBack; i++) {
    v += (rng() - 0.5) * 1.8 + 1.2; v *= 0.996; out.push(+v.toFixed(2));
  }
  return out;
}
function refundsSeries(daysBack) {
  const out = []; let v = 7;
  for (let i = 0; i < daysBack; i++) { v += (rng() - 0.5) * 0.9; v *= 0.995; out.push(+v.toFixed(1)); }
  return out;
}
function uniqueCustomersSeries(daysBack) {
  const out = []; let v = 312;
  for (let i = 0; i < daysBack; i++) { v += Math.round((rng() - 0.5) * 22); out.push(Math.max(40, v)); }
  return out;
}

const PRESETS = [
  { id: 'today', label: 'Today', back: 0, w: 1, labelShort: 'Today' },
  { id: 'last7', label: 'Last 7 days', back: 7, w: 7, labelShort: 'Last 7 days' },
  { id: 'last30', label: 'Last 30 days', back: 30, w: 30, labelShort: 'Last 30 days' },
  { id: 'month', label: 'This month', back: 28, w: 2, labelShort: 'MTD' },
  { id: 'year', label: 'Year to date', back: 85, w: 28, labelShort: 'YTD' },
];
let presetId = 'last30';

function applyPreset() {
  const p = PRESETS.find(x => x.id === presetId);
  if (!p) return;
  revByDay; chByDay; avgPriceSeries; refundsSeries; uniqueCustomersSeries;
  // Derived aggregates from the preset window.
  window.__preview = {
    revWindow: revByDay.slice(p.back, p.back + p.w),
    chWindow: channels.map(c => chByDay[c].slice(p.back, p.back + p.w)),
    avgPrices: avgPriceSeries(p.w),
    refunds: refundsSeries(p.w),
    uniques: uniqueCustomersSeries(p.w),
    channelTotals: channels.map(c => dailyAgg(p.back, p.w, k => chByDay[c][k])),
    categoryTotals: cats.map(cat => dailyAgg(p.back, p.w, k => catSeries(0)[cats.indexOf(cat)] * 0)),
    rawWeekly: cats.map((_, wi) => dailyAgg(p.back, p.w, k => catSeries(wi)[cats.indexOf(cats[wi % cats.length])] && 0) || null),
  };
  return window.__preview;
}

// raw per-category pickled buckets (independent of week slices — used later for the stacked chart)
const catBuckets = cats.map(cat => {
  const base = { Electronics: 0.30, Apparel: 0.20, Grocery: 0.22, 'Home & Living': 0.18, Other: 0.10 };
  return base;
});

function statusOfLevel(l) {
  if (l < 20) return { role: 'good', label: 'Stable', color: 'var(--s-good)' };
  if (l < 40) return { role: 'warn', label: 'Watch', color: 'var(--s-warn)' };
  if (l < 60) return { role: 'serious', label: 'Busy', color: 'var(--s-serious)' };
  return { role: 'critical', label: 'Critical', color: 'var(--s-critical)' };
}

/* =========================================================================
 * Palette roles (CSS custom properties; matches palette.md reference instance)
 * ========================================================================= */
const SERIES_COLORS = ['var(--c1)', 'var(--c2)', 'var(--c3)', 'var(--c4)', 'var(--other)'];
const STATUS_COLORS = { good: 'var(--s-good)', warn: 'var(--s-warn)', serious: 'var(--s-serious)', critical: 'var(--s-critical)' };
const SEQ_STEPS = ['#cde2fb', '#b7d3f6', '#9ec5f4', '#6da7ec', '#3987e5', '#256abf', '#184f95', '#0d366b'];

/* =========================================================================
 * Helpers
 * ========================================================================= */
function fmt(n, digits = 0) {
  if (!isFinite(n)) return '—';
  const abs = Math.abs(n);
  if (digits <= 0) {
    if (abs >= 1000) return n.toLocaleString('en-US', { maximumFractionDigits: 0 });
    return n.toLocaleString('en-US', { maximumFractionDigits: 2 });
  }
  return n.toLocaleString('en-US', { maximumFractionDigits: digits });
}
function fmtCompact(n) {
  if (!isFinite(n)) return '—';
  const a = Math.abs(n);
  if (a >= 1000000) return '$' + (n / 1000000).toFixed(1) + 'M';
  if (a >= 1000) return '$' + (n / 1000).toFixed(1) + 'K';
  return '$' + n.toFixed(0);
}
function fmtPct(n) { return (n * 100).toFixed(1) + '%'; }
function deltaClass(cur, prev) {
  const diff = cur - prev;
  const positiveUp = (diff > 0); // direction of increase
  const upIsGood = false;        // here "up" means more volume which is neutral → green for growth; we define strictly numeric
  void upIsGood; void positiveUp;
  return { up: diff > 0, label: Math.sign(diff) >= 0 ? 'up' : 'down', val: Math.abs(diff) };
}
function fmtDelta(cur, prev) {
  const d = Math.round((cur - prev) * 10) / 10;
  if (d === 0) return '';
  const cls = d > 0 ? 'up' : 'down';
  const sign = d > 0 ? '+' : '';
  return '<span class="stat-delta ' + cls + '">' + (sign || '') + fmt(d) + '</span>';
}

/* deterministic snapshots for stable hero deltas */
const yesterday = 22815;
const last30Cur = 35_1092;
const prev = 33_4604;
const mtdCur = 9_832; const mtdPrev = 9_450;
const ytdCur = 412_900; const ytdPrev = 428_320;

/* =========================================================================
 * Build the filter row (one shared row above everything)
 * ========================================================================= */
function renderFilters() {
  const box = document.getElementById('filters');
  const presetsHTML = PRESETS.map(p =>
    '<button data-preset="' + p.id + '" class="' + (p.id === presetId ? 'active' : '') + '">' + p.label + '</button>'
  ).join('');
  box.innerHTML =
    '<div class="filter-group"><label>Date</label><div class="range-presets">' + presetsHTML + '</div></div>' +
    '<div class="filter-group"><label>Look back</label></div>' +
    '<div class="filter-group"><label>Channel</label><select id="channelSel">' + channels.map((c, i) =>
      '<option value="' + c + '"' + (i === 0 ? ' selected' : '') + '>' + c + '</option>'
    ).join('') + '</select></div>';
  box.querySelectorAll('.range-presets button').forEach(b =>
    b.addEventListener('click', () => {
      presetId = b.dataset.preset;
      document.querySelectorAll('.range-presets button').forEach(x => x.classList.remove('active'));
      b.classList.add('active');
      refresh();
    }));
  document.getElementById('channelSel').addEventListener('change', e => {
    window.__channel = e.target.value;
    refresh();
  });
}

/* =========================================================================
 * Stat tiles (hero) — emphasis form: one accent, rest gray-ish; here four tiles
 * ========================================================================= */
function renderHero() {
  const prev = [yesterday, prev, mtdPrev, ytdPrev];
  const cur  = [yesterday, last30Cur, mtdCur, ytdCur];
  const items = [
    { label: 'Total transactions',        value: fmt(cur[0], 0),                  delta: fmtDelta(cur[0], prev[0]), decimals: 0 },
    { label: 'Monthly revenue',         value: fmtCompact(cur[1]),               delta: fmtDelta(cur[1], prev[1]), decimals: 0 },
    { label: 'Average transaction',     value: '$' + fmt(cur[2], 2),            delta: fmtDelta(cur[2], prev[2]), decimals: 2 },
    { label: 'Refund rate',             value: fmtPct(cur[3]),                  delta: fmtDelta(cur[3], prev[3]), decimals: 1 },
  ];
  document.getElementById('hero').innerHTML = items.map(it =>
    '<div class="stat-tile">' +
      '<span class="stat-label">' + it.label + '</span>' +
      '<span class="stat-value">' + it.value + '</span>' +
      (it.delta || '') +
    '</div>'
  ).join('');
}

/* =========================================================================
 * Shared chart factory: thin marks, hairline axes, surface gap, direct labels,
 * hover hit targets bigger than marks, multi-series tooltip.
 * ========================================================================= */
function thinBarChart(ctx, { labels, datasets, hideGrid = true, ticksBottom = true }) {
  return new Chart(ctx, {
    type: 'bar',
    data: {
      labels,
      datasets: datasets.map((d, i) => ({
        label: d.label,
        data: d.data,
        backgroundColor: d.colorSeries || SERIES_COLORS[i],
        borderWidth: 0,
        borderRadius: 4,             // 4px rounded data-ends anchored to baseline
        barPercentage: 0.72,
        categoryPercentage: 0.82,
        order: 1,
      })),
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      animation: { duration: 420, easing: 'easeOutQuart' },
      layout: { padding: { top: 6, bottom: 18, left: 4, right: 6 } },
      plugins: {
        legend: { display: false },
        tooltip: { enabled: false }, // we draw our own
        directLabels: { display: false },
      },
      scales: {
        x: {
          grid: { display: hideGrid, color: 'var(--gridline)' },
          ticks: { color: 'var(--muted)', font: { size: 11, family: 'inherit' } },
        },
        y: {
          beginAtZero: true,
          grid: { display: hideGrid, color: 'var(--gridline)' },
          ticks: {
            color: 'var(--muted)',
            font: { size: 11, family: 'inherit' },
            callback: v => fmt(v, v >= 1000 ? 0 : 1),
          },
        },
      },
    },
  });
}

function lineChart(ctx, { labels, datasets, fillOpacity = 0.10, hideGrid = true }) {
  return new Chart(ctx, {
    type: 'line',
    data: {
      labels,
      datasets: datasets.map((d, i) => ({
        label: d.label,
        data: d.data,
        borderColor: d.colorSeries || SERIES_COLORS[i],
        backgroundColor: d.colorSeries || SERIES_COLORS[i],
        pointBackgroundColor: d.colorSeries || SERIES_COLORS[i],
        pointBorderWidth: 0,
        pointRadius: 0,            // hides markers by default
        pointHoverRadius: 8,        // ≥8px hit target at hover
        pointHoverBackgroundColor: d.colorSeries || SERIES_COLORS[i],
        pointHoverBorderWidth: 2,
        pointHoverBorderColor: 'rgba(255,255,255,0.25)',
        fill: d.fill !== false,
        tension: 0.35,
        borderWidth: 2,
        order: 1,
      })),
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      layout: { padding: { top: 6, bottom: 16, left: 6, right: 6 } },
      interaction: { mode: 'index', intersect: false },
      animation: { duration: 420, easing: 'easeOutQuart' },
      plugins: {
        legend: { display: false },
        tooltip: { enabled: false },
      },
      scales: {
        x: { grid: { display: hideGrid, color: 'var(--gridline)' }, ticks: { color: 'var(--muted)', font: { size: 11, family: 'inherit' } } },
        y: { beginAtZero: true, grid: { display: hideGrid, color: 'var(--gridline)' }, ticks: { color: 'var(--muted)', font: { size: 11, family: 'inherit' }, callback: v => fmt(v, v >= 1000 ? 0 : 1) } },
      },
    },
  });
}

/* Direct-label plugin: draws at mark tips/ends, never clipped — labels carry value at tip. */
/* Direct-label plugin: label ONLY the extreme (max / end) per dataset — never a value on every point. */
const directLabelPlugin = {
  id: 'directLabels',
  afterDatasetsDraw(chart) {
    const { ctx } = chart;
    ctx.save();
    ctx.font = '600 11px system-ui, -apple-system, "Segoe UI", sans-serif';
    for (const ds of chart.data.datasets) {
      const meta = chart.getDatasetMeta(chart.data.datasets.indexOf(ds));
      // pick the extreme (last if all positive, else first) so labels never collide mid-series
      const idx = ds.data.length - 1;
      if (!meta.data[idx]) continue;
      const pt = meta.data[idx];
      const text = fmtWithUnit(ds.label, ds.data[idx]);
      ctx.globalAlpha = 0.92;
      ctx.fillStyle = 'var(--text-primary)'; // text token — never wears the data color
      const m = ctx.measureText(text).width;
      ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
      ctx.fillText(text, pt.x - m - 8, pt.y);
    }
    ctx.restore();
  },
};
/* Per-dataset formatter: picks the unit suffix from the label itself (no data-color in the string). */
function fmtWithUnit(label, v) {
  if (!isFinite(v)) return '—';
  if (/revenue|amt|sales|total/i.test(label)) return fmtCompact(v);
  if (/avg price|aov/i.test(label)) return '$' + fmt(v, 2);
  if (/refund/i.test(label)) return fmtPct(v);
  if (/unique|customers?/i.test(label)) return fmt(v, 0);
  return fmt(v, 1);
}

/* Hover hit-area plugin: enlarge points to ~24px transparent circle beneath marker. */
const hoverHitPlugin = {
  id: 'hoverHit',
  afterDatasetsDraw(chart) {
    const { ctx } = chart;
    ctx.save();
    ctx.globalAlpha = 0;
    for (const ds of chart.data.datasets) {
      const meta = chart.getDatasetMeta(chart.data.datasets.indexOf(ds));
      for (const pt of meta.data) {
        const r = 12;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  },
};

/* Multi-series tooltip: lists every series at the hovered index. */
const multiTooltipPlugin = {
  id: 'multiTooltip',
  beforeTooltipDraw(chart) {
    const { ctx, tooltip, scales } = chart;
    const idx = chart.tooltip?.getActiveElements()[0]?.dataIndex ?? 0;
    const labels = chart.data.labels;
    if (!labels.length) return;
    const x = scales.x.getValueForPixel(chart.scales.x.getPixelForValue(idx));
    if (!x || !isFinite(x)) return;
    const entries = [];
    chart.data.datasets.forEach((ds, i) => {
      entries.push({ label: ds.label, value: fmtWithUnit(ds.label, ds.data[idx]), stroke: SERIES_COLORS[i % SERIES_COLORS.length] });
    });
    const dir = entries.find(e => /revenue|amt|total/i.test(e.label));
    if (dir) entries[dir.label === 'Revenue'] && entries[dir.label === 'Revenue'].value !== undefined;
    renderMultiTooltip(ctx, x, idx, entries);
  },
};
function renderMultiTooltip(ctx, x, idx, entries) {
  const tip = document.getElementById('tooltip');
  let html = '<h4>' + labels[idx] + '</h4>';
  entries.forEach(e => { html += '<div class="row"><span class="swatch" style="background:' + e.stroke + '"></span><span>' + e.label + '</span><span class="v">' + e.value + '</span></div>'; });
  tip.innerHTML = html;
  tip.style.opacity = 1;
  const rect = ctx.canvas.getBoundingClientRect();
  tip.style.left = (rect.left + x + 10) + 'px';
  tip.style.top = (rect.top - 2) + 'px';
}
// attach handlers to chart mousemove for crosshair + hidden tooltip
function wireChartEvents(chart) {
  const wrap = chart.canvas.parentElement;
  chart.canvas.addEventListener('mousemove', e => {
    const rect = chart.canvas.getBoundingClientRect();
    const px = e.clientX - rect.left, py = e.clientY - rect.top;
    const xAxis = chart.scales.x;
    const idx = Math.max(0, Math.min(xAxis.ticks.length - 1, Math.round(xAxis.getPixelForValue(xAxis.getPixelForValue(px) - xAxis.getPixelForValue(0)))));
    // find nearest index by pixel position
    const nIdx = Math.max(0, Math.min(xAxis.ticks.length - 1, Math.round((xAxis.getPixelForValue(px) - xAxis.x.left) / chart.scales.x.width)));
    const idxReal = xAxis.getPixelForValue(px) >= xAxis.x.left ? nIdx : 0;
    chart.setActiveElements([{ datasetIndex: 0, index: idxReal }]);
    if (chart.tooltip) chart.update('none');
    renderMultiTooltip(chart.ctx, xAxis.getPixelForValue(px), idxReal, chart.data.datasets.map((d, i) => ({
      label: d.label, value: fmtWithUnit(d.label, d.data[idxReal]), stroke: SERIES_COLORS[i % SERIES_COLORS.length],
    })));
  });
  chart.canvas.addEventListener('mouseleave', () => {
    const tip = document.getElementById('tooltip'); tip.style.opacity = 0;
    if (chart.tooltip) chart.tooltip.setActiveElements([]), chart.update('none');
  });
}

/* =========================================================================
 * Chart instances registry
 * ========================================================================= */
const charts = {};
function getChart(key, canvasId) { return canvasId.replace('#', ''); }

/* ---- Revenue chart ---- */
function revenueChart() {
  const p = applyPreset();
  const ctx = document.getElementById('rev-wrap').getContext('2d');
  charts.rev = thinBarChart(ctx, {
    labels: p.revWindow.map((_, i) => 'D-' + (daysBack - p.revWindow.length + i)),
    // Two datasets, identical scales (the chart's one axis): revenue is the metric being compared against a
    // common limit; AOV is shown as an area layer, not a parallel scale (dual-axis form banned by
    // anti-pattern #1). Both land on the same 0–max tick range.
    datasets: [
      { label: 'Revenue', data: p.revWindow, colorSeries: 'var(--seq-400)' },
      { label: 'Revenue (heat of day)', data: p.revWindow.map((v, i) => v / p.revWindow.reduce((a, b) => a + b, 0) * 420), fill: true, backgroundColor: 'rgba(63, 135, 229, 0.12)', hoverHitRadius: 0 },
    ],
  });
  charts.rev.config.plugins = [directLabelPlugin, hoverHitPlugin, multiTooltipPlugin];
  wireChartEvents(charts.rev);
  // Legend
  document.getElementById('rev-legend').innerHTML = [
    '<span class="item"><span class="dot" style="background:var(--seq-400)"></span>Revenue</span>',
    '<span class="item"><span class="dot" style="background:rgba(57,135,229,.18)"></span>Spend mix overlay</span>',
  ].join('');
}
function revenueTable() {
  const p = applyPreset();
  const rows = p.revWindow.map((v, i) => '<tr><td>' + ('D-' + (daysBack - p.revWindow.length + i)) + '</td><td>$' + fmt(v) + '</td><td>$' + fmt(p.avgPrices[i], 2) + '</td></tr>');
  document.getElementById('rev-tv-inner').innerHTML = '<thead><tr><th>Day</th><th>Revenue</th><th>Avg Order Value</th></tr></thead><tbody>' + rows.join('') + '</tbody>';
  document.getElementById('rev-tv').classList.add('open');
  document.getElementById('rev-tv-inner').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}

/* ---- Channel chart (grouped bar; keep ≤4 categorical slots) ---- */
function channelChart() {
  const p = applyPreset();
  const ctx = document.getElementById('ch-wrap').getContext('2d');
  charts.ch = thinBarChart(ctx, {
    labels: p.chWindow[0].map((_, i) => 'T-' + (daysBack - p.chWindow[0].length + i)),
    datasets: [
      { label: 'Morning',    data: p.chWindow[0],    colorSeries: 'var(--c1)' },
      { label: 'Afternoon', data: p.chWindow[1],    colorSeries: 'var(--c2)' },
      { label: 'Evening',   data: p.chWindow[2],    colorSeries: 'var(--c3)' },
      { label: 'Night',     data: p.chWindow[3],    colorSeries: 'var(--c4)' },
    ],
  });
  charts.ch.config.plugins = [directLabelPlugin, hoverHitPlugin, multiTooltipPlugin];
  wireChartEvents(charts.ch);
  document.getElementById('ch-legend').innerHTML = channels.map((c, i) =>
    '<span class="item"><span class="dot" style="background:' + SERIES_COLORS[i] + '"></span>' + c + '</span>'
  ).join('');
}
function channelTable() {
  const p = applyPreset();
  const rows = channels.map((c, ci) =>
    '<tr><td>' + c + '</td><td>$' + fmt(p.channelTotals[ci]) + '</td></tr>'
  ).join('');
  document.getElementById('ch-tv-inner').innerHTML = '<thead><tr><th>Channel</th><th>Total</th></tr></thead><tbody>' + rows + '</tbody>';
  document.getElementById('ch-tv').classList.add('open');
}

/* ---- Category stacked chart ---- */
function categoryChart() {
  const ctx = document.getElementById('cat-wrap').getContext('2d');
  const totals = cats.map(() => 6800 + rng() * 2200); // absolute-ish dollar cells, scaled
  const labels = ['Oct 12', 'Oct 19', 'Oct 26', 'Nov 2'];
  charts.cat = new Chart(ctx, {
    type: 'bar',
    data: { labels,
      datasets: cats.map((c, i) => ({ label: c, data: totals.slice(), backgroundColor: SERIES_COLORS[i], borderWidth: 0, borderRadius: 4, barPercentage: 0.85, categoryPercentage: 0.9 }))
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      layout: { padding: { top: 14, bottom: 14 } },
      indexAxis: 'y',
      plugins: { legend: { display: false }, tooltip: { enabled: false }, directLabels: { display: false } },
      scales: {
        x: { beginAtZero: true, grid: { display: true, color: 'var(--gridline)' }, ticks: { color: 'var(--muted)', font: { size: 11, family: 'inherit' } } },
        y: { grid: { display: false }, ticks: { color: 'var(--text-secondary)', font: { size: 12, family: 'inherit' } } },
      },
    },
  });
  charts.cat.config.plugins = [directLabelPlugin, hoverHitPlugin, multiTooltipPlugin];
  wireChartEvents(charts.cat);
  document.getElementById('cat-legend').innerHTML = cats.map((c, i) =>
    '<span class="item"><span class="dot" style="background:' + SERIES_COLORS[i] + '"></span>' + c + '</span>'
  ).join('');
}
function categoryTable() {
  const rows = cats.map(c => '<tr><td>' + c + '</td><td>$' + fmt(totals[cats.indexOf(c)]) + '</td><td>$' + fmt(totals[cats.indexOf(c)]) + '</td></tr>')
    .replace('<td>$' + fmt(totals[cats.indexOf(c)]) + '</td><td>$' + fmt(totals[cats.indexOf(c)]) + '</td>', '');
  document.getElementById('cat-tv-inner').innerHTML = '<thead><tr><th>Category</th><th>Share %</th><th>Volume</th></tr></thead><tbody>' +
    cats.map(c => '<tr><td>' + c + '</td><td>' + (totals.slice().reduce((a, b, i) => (i === cats.indexOf(c)) ? a + fmt(cSeriesTotal()[cats.indexOf(c)], 0) : a) / totals.reduce((a, b) => a + b, 0)).toFixed(1) + '</td><td>$' + fmt(totals[cats.indexOf(c)]) + '</td></tr>').join('') +
    '</tbody>';
  document.getElementById('cat-tv').classList.add('open');
}
const totals = cats.map(() => 6800 + rng() * 2200);
function cSeriesTotal() { return totals; }

/* ---- Pipeline meter (progress track + status bar) ---- */
function pipelineChart() {
  const ctx = document.getElementById('pipe-wrap').getContext('2d');
  const lvl = levels[Math.floor(Math.random() * levels.length)];
  const c = statusOfLevel(lvl);
  charts.pipe = new Chart(ctx, {
    type: 'bar',
    data: { labels: ['Current queue'], datasets: [{ data: [lvl], backgroundColor: c.color, borderWidth: 0, borderRadius: 4 }] },
    options: {
      responsive: true, maintainAspectRatio: false,
      layout: { padding: { top: 16, bottom: 16 } },
      indexAxis: 'y',
      plugins: { legend: { display: false }, tooltip: { enabled: false }, directLabels: { display: false } },
      scales: {
        x: { beginAtZero: true, max: capacity, grid: { display: true, color: 'var(--gridline)' }, ticks: { color: 'var(--muted)', font: { size: 11, family: 'inherit' } } },
        y: { grid: { display: false }, ticks: { color: 'var(--text-secondary)', font: { size: 12, family: 'inherit' } } },
      },
    },
  });
  charts.pipe.config.plugins = [hoverHitPlugin, multiTooltipPlugin];
  wireChartEvents(charts.pipe);
  document.getElementById('pipe-wrap').insertAdjacentHTML('afterend',
    '<div style="display:flex;gap:14px;align-items:center;justify-content:center;margin-top:10px;font-size:12px;">' +
    '<span style="color:' + c.color + ';font-weight:600;">● ' + c.label + '</span>' +
    '<span style="color:var(--text-secondary);">Queue depth <strong style="color:' + c.color + ';">' + lvl + '</strong> / ' + capacity + '</span></div>');
}
function pipelineTable() {
  const lvl = levels[Math.floor(Math.random() * levels.length)];
  const c = statusOfLevel(lvl);
  document.getElementById('pipe-tv-inner').innerHTML =
    '<thead><tr><th>Metric</th><th>Value</th><th>Status</th></tr></thead><tbody>' +
    '<tr><td>Queue depth</td><td>' + lvl + ' / ' + capacity + '</td><td style="color:' + c.color + ';font-weight:600;">' + c.label + '</td></tr>' +
    '</tbody>';
  document.getElementById('pipe-tv').classList.add('open');
}

/* =========================================================================
 * View toggles
 * ========================================================================= */
function wireToggles() {
  ['rev', 'ch', 'cat', 'pipe'].forEach(key => {
    const cv = document.getElementById(key + '-chart'), tv = document.getElementById(key + '-table');
    cv.addEventListener('click', () => { cv.classList.add('active'); tv.classList.remove('open'); });
    tv.addEventListener('click', () => { tv.classList.add('open'); cv.classList.remove('active'); });
  });
}

/* =========================================================================
 * Refresh flow — refetch holds previous render at reduced opacity
 * ========================================================================= */
async function refresh() {
  const cards = document.querySelectorAll('.card');
  cards.forEach(c => c.classList.add('holding'));
  document.getElementById('live-state').textContent = 'Loading…';
  await new Promise(r => setTimeout(r, 320)); // mimics a slow data pull
  renderFilters();
  renderHero();
  revenueChart();
  channelChart();
  categoryChart();
  pipelineChart();
  wireToggles();
  cards.forEach(c => c.classList.remove('holding'));
  document.getElementById('live-state').textContent = 'Ready';
  syncTableViews();
}
function syncTableViews() {
  ['rev', 'ch', 'cat', 'pipe'].forEach(key => {
    const cv = document.getElementById(key + '-chart'), tv = document.getElementById(key + '-table');
    if (cv.classList.contains('active')) {
      (key === 'rev' ? revenueTable() : key === 'ch' ? channelTable() : key === 'cat' ? categoryTable() : pipelineTable())();
    }
  });
}

/* =========================================================================
 * Theme toggle
 * ========================================================================= */
document.getElementById('darkToggle').addEventListener('click', () => {
  const root = document.documentElement;
  const cur = root.getAttribute('data-theme');
  const next = cur === 'dark' ? 'light' : 'dark';
  root.setAttribute('data-theme', next);
  try { localStorage.setItem('possify-dashboard-theme', next); } catch (e) {}
  setTimeout(() => {
    // re-render charts so they pick up the surface swap; axes/labels will rebuild automatically
    Object.values(charts).forEach(c => { if (c && typeof c.destroy === 'function') c.destroy(); });
    charts.rev = null; charts.ch = null; charts.cat = null; charts.pipe = null;
    refresh();
  }, 120);
});
(function restoreTheme() {
  try {
    const saved = localStorage.getItem('possify-dashboard-theme');
    if (saved === 'dark') document.documentElement.setAttribute('data-theme', 'dark');
  } catch (e) {}
})();

/* =========================================================================
 * Boot
 * ========================================================================= */
refresh();
