'use strict';
// Small line chart: one y-axis, crosshair with tooltip, arrow-key support.
const DAY = 86400000;
const dayNumber = iso => Date.parse(iso + 'T00:00:00Z') / DAY;

function svg(tag, attrs = {}, text) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  if (text !== undefined) node.textContent = text;
  return node;
}

function niceTicks(min, max, count) {
  const raw = (max - min) / count, mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 5, 10].map(m => m * mag).find(s => s >= raw);
  const ticks = [];
  for (let i = Math.floor(min / step); i <= Math.ceil(max / step); i++) ticks.push(+(i * step).toFixed(6));
  return ticks;
}

/**
 * series: [{ name, color, points: [{ date, value }] }], points sorted by date.
 * options: { unit, signed, height, marker } - marker is a date to highlight.
 */
function drawChart(box, series, { unit, signed = false, height = 300, marker = null }) {
  box.replaceChildren();
  series = series.filter(s => s.points.length);
  if (!series.length) return false;
  const format = v => (signed ? fmtSigned(v) : fmt(v));
  const width = Math.max(box.clientWidth, 260);
  const nameEnds = series.length > 1 && series.length <= 4 && width > 480;
  const pad = { top: 14, right: nameEnds ? 96 : 18, bottom: 28, left: 44 };

  const dates = [...new Set(series.flatMap(s => s.points.map(p => p.date)))].sort();
  const values = series.flatMap(s => s.points.map(p => p.value));
  let x0 = dayNumber(dates[0]), x1 = dayNumber(dates.at(-1));
  if (x1 - x0 < 6) { x0 -= 3; x1 += 3; }
  let lo = Math.min(...values), hi = Math.max(...values);
  if (hi - lo < 2) { lo -= 1; hi += 1; }
  const ticks = niceTicks(lo, hi, 4);
  lo = ticks[0]; hi = ticks.at(-1);
  const x = iso => pad.left + (dayNumber(iso) - x0) / (x1 - x0) * (width - pad.left - pad.right);
  const y = v => pad.top + (hi - v) / (hi - lo) * (height - pad.top - pad.bottom);

  const root = svg('svg', { viewBox: `0 0 ${width} ${height}`, width, height, tabindex: 0, role: 'img', 'aria-label': t('chartHelp'), class: 'chart' });
  for (const v of ticks) {
    root.append(svg('line', { x1: pad.left, x2: width - pad.right, y1: y(v), y2: y(v), class: signed && v === 0 ? 'axis' : 'grid' }),
      svg('text', { x: pad.left - 8, y: y(v) + 4, 'text-anchor': 'end' }, format(v)));
  }
  const xCount = Math.max(2, Math.min(5, Math.floor((width - pad.left - pad.right) / 110)));
  const longSpan = x1 - x0 > 300;
  const seen = new Set();
  for (let i = 0; i <= xCount; i++) {
    const iso = new Date(Math.round(x0 + (x1 - x0) * i / xCount) * DAY).toISOString().slice(0, 10);
    const label = fmtDate(iso, longSpan ? { year: 'numeric', month: 'short' } : { month: 'short', day: 'numeric' });
    if (seen.has(label)) continue;
    seen.add(label);
    root.append(svg('text', { x: x(iso), y: height - 8, 'text-anchor': i === 0 ? 'start' : i === xCount ? 'end' : 'middle' }, label));
  }

  const ends = series.map(s => y(s.points.at(-1).value)).sort((a, b) => a - b);
  const roomy = ends.every((v, i) => i === 0 || v - ends[i - 1] >= 15);
  for (const s of series) {
    const d = s.points.map((p, i) => `${i ? 'L' : 'M'}${x(p.date).toFixed(1)} ${y(p.value).toFixed(1)}`).join('');
    const path = svg('path', { d, class: 'line' });
    path.style.stroke = s.color;
    root.append(path);
    const shown = s.points.length <= 12 ? s.points : [s.points.at(-1)];
    for (const p of shown) root.append(dot(p, s, 4));
    if (nameEnds && roomy) {
      const end = s.points.at(-1), name = s.name.length > 11 ? s.name.slice(0, 10) + '…' : s.name;
      root.append(svg('text', { x: x(end.date) + 10, y: y(end.value) + 4, class: 'end-label' }, name));
    }
  }
  function dot(p, s, r) {
    const c = svg('circle', { cx: x(p.date), cy: y(p.value), r, class: 'dot' });
    c.style.fill = s.color;
    return c;
  }

  const cross = svg('g');
  root.append(cross);
  const tip = document.createElement('div');
  tip.className = 'tooltip';
  tip.hidden = true;
  box.append(root, tip);

  // The latest value on or before the date, so every person appears in the tooltip.
  const valueAt = (s, date) => s.points.findLast(p => p.date <= date);
  function mark(date) {
    cross.replaceChildren(svg('line', { x1: x(date), x2: x(date), y1: pad.top, y2: height - pad.bottom, class: 'crosshair' }));
    for (const s of series) {
      const p = valueAt(s, date);
      if (p) cross.append(dot(p, s, 6));
    }
  }
  let active = -1;
  function show(index) {
    active = Math.max(0, Math.min(dates.length - 1, index));
    const date = dates[active];
    mark(date);
    const title = document.createElement('div');
    title.className = 'tip-date';
    title.textContent = fmtDate(date);
    tip.replaceChildren(title);
    for (const s of series) {
      const p = valueAt(s, date);
      if (!p) continue;
      const row = document.createElement('div'), key = document.createElement('i'), value = document.createElement('b'), name = document.createElement('span');
      key.style.background = s.color;
      value.textContent = `${format(p.value)} ${unit}`;
      name.textContent = p.date === date ? s.name : `${s.name} (${fmtDate(p.date, { month: 'short', day: 'numeric' })})`;
      row.append(key, value, name);
      tip.append(row);
    }
    tip.hidden = false;
    const px = x(date), left = px + 14 + tip.offsetWidth > width ? px - 14 - tip.offsetWidth : px + 14;
    tip.style.left = Math.max(0, left) + 'px';
  }
  function hide() {
    active = -1;
    tip.hidden = true;
    cross.replaceChildren();
    if (marker) mark(marker);
  }
  function point(e) {
    const px = (e.clientX - root.getBoundingClientRect().left) * width / root.getBoundingClientRect().width;
    let best = 0;
    dates.forEach((d, i) => { if (Math.abs(x(d) - px) < Math.abs(x(dates[best]) - px)) best = i; });
    show(best);
  }
  root.addEventListener('pointermove', point);
  root.addEventListener('pointerdown', point);
  root.addEventListener('pointerleave', hide);
  root.addEventListener('blur', hide);
  root.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft') show(active < 0 ? dates.length - 1 : active - 1);
    else if (e.key === 'ArrowRight') show(active < 0 ? 0 : active + 1);
    else if (e.key === 'Escape') hide();
    else return;
    e.preventDefault();
  });
  hide();
  return true;
}
