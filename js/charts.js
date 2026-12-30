// Kleine SVG-Diagramme ohne Bibliothek. Farben aus CSS-Variablen (Slot 1/2 der
// validierten Standardpalette), Text immer in Text-Farben, Tooltip beim Hover/Tippen.

const NS = 'http://www.w3.org/2000/svg';

function el(name, attrs = {}, parent) {
  const n = document.createElementNS(NS, name);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  if (parent) parent.appendChild(n);
  return n;
}

function tooltip(host) {
  let tip = host.querySelector('.chart-tip');
  if (!tip) {
    tip = document.createElement('div');
    tip.className = 'chart-tip';
    tip.hidden = true;
    host.appendChild(tip);
  }
  return {
    show(html, x, y) {
      tip.innerHTML = html;
      tip.hidden = false;
      const w = host.clientWidth;
      tip.style.left = `${Math.min(Math.max(x, 60), w - 60)}px`;
      tip.style.top = `${y}px`;
    },
    hide() { tip.hidden = true; },
  };
}

function niceMax(v) {
  if (v <= 0) return 1;
  const p = 10 ** Math.floor(Math.log10(v));
  return Math.ceil(v / p) * p;
}

/**
 * Liniendiagramm für eine Reihe (z. B. Ø Schlaf oder bestes Gewicht).
 * points: [{ label, value, tip }]
 */
export function lineChart(host, points, { yMin = 0, yMax, unit = '', height = 180, ticks = 4 } = {}) {
  host.innerHTML = '';
  host.classList.add('chart');
  if (!points.length) { host.innerHTML = '<p class="muted">Noch keine Daten.</p>'; return; }
  const W = Math.max(host.clientWidth || 320, 260), H = height;
  const m = { t: 14, r: 16, b: 26, l: 34 };
  const max = yMax ?? niceMax(Math.max(...points.map((p) => p.value)));
  const x = (i) => m.l + (points.length === 1 ? (W - m.l - m.r) / 2 : (i * (W - m.l - m.r)) / (points.length - 1));
  const y = (v) => m.t + (1 - (v - yMin) / (max - yMin)) * (H - m.t - m.b);
  const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, role: 'img' }, host);

  for (let i = 0; i <= ticks; i++) {
    const v = yMin + ((max - yMin) * i) / ticks;
    el('line', { x1: m.l, x2: W - m.r, y1: y(v), y2: y(v), class: 'grid' }, svg);
    const t = el('text', { x: m.l - 6, y: y(v) + 4, 'text-anchor': 'end', class: 'axis' }, svg);
    const r = max - yMin >= 8 ? Math.round(v) : Math.round(v * 10) / 10;
    t.textContent = r.toLocaleString('de-DE');
  }
  const step = Math.ceil(points.length / 6);
  points.forEach((p, i) => {
    if (i % step && i !== points.length - 1) return;
    const t = el('text', { x: x(i), y: H - 8, 'text-anchor': 'middle', class: 'axis' }, svg);
    t.textContent = p.label;
  });

  if (points.length > 1) {
    el('path', {
      d: points.map((p, i) => `${i ? 'L' : 'M'}${x(i)},${y(p.value)}`).join(' '),
      class: 'line s1',
    }, svg);
  }
  const tip = tooltip(host);
  const cross = el('line', { y1: m.t, y2: H - m.b, class: 'crosshair', visibility: 'hidden' }, svg);
  points.forEach((p, i) => {
    el('circle', { cx: x(i), cy: y(p.value), r: 4, class: 'dot s1' }, svg);
  });
  const last = points[points.length - 1];
  const lbl = el('text', { x: x(points.length - 1), y: y(last.value) - 9, 'text-anchor': 'middle', class: 'value' }, svg);
  lbl.textContent = `${String(last.value).replace('.', ',')}${unit}`;

  const hit = el('rect', { x: m.l, y: 0, width: W - m.l - m.r, height: H, fill: 'transparent' }, svg);
  const move = (ev) => {
    const r = svg.getBoundingClientRect();
    const px = ((ev.clientX - r.left) / r.width) * W;
    let best = 0;
    points.forEach((_, i) => { if (Math.abs(x(i) - px) < Math.abs(x(best) - px)) best = i; });
    cross.setAttribute('x1', x(best)); cross.setAttribute('x2', x(best));
    cross.setAttribute('visibility', 'visible');
    const p = points[best];
    tip.show(p.tip || `<b>${p.label}</b><br>${String(p.value).replace('.', ',')}${unit}`, (x(best) / W) * r.width, (y(p.value) / H) * r.height);
  };
  hit.addEventListener('pointermove', move);
  hit.addEventListener('pointerdown', move);
  hit.addEventListener('pointerleave', () => { tip.hide(); cross.setAttribute('visibility', 'hidden'); });
}

/**
 * Gruppierte Säulen für zwei Reihen (Gym, Boxen).
 * groups: [{ label, values: [a, b], tip }]; series: ['Gym', 'Boxen']
 */
export function groupedBars(host, groups, series, { height = 180 } = {}) {
  host.innerHTML = '';
  host.classList.add('chart');
  if (!groups.length) { host.innerHTML = '<p class="muted">Noch keine Daten.</p>'; return; }
  const legend = document.createElement('div');
  legend.className = 'legend';
  legend.innerHTML = series.map((s, i) => `<span><i class="sw s${i + 1}"></i>${s}</span>`).join('');
  host.appendChild(legend);

  const W = Math.max(host.clientWidth || 320, 260), H = height;
  const m = { t: 16, r: 10, b: 26, l: 26 };
  const max = Math.max(4, ...groups.flatMap((g) => g.values));
  const gw = (W - m.l - m.r) / groups.length;
  const bw = Math.min(18, (gw - 10) / 2);
  const y = (v) => m.t + (1 - v / max) * (H - m.t - m.b);
  const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, role: 'img' }, host);
  for (let v = 0; v <= max; v += max > 8 ? 2 : 1) {
    el('line', { x1: m.l, x2: W - m.r, y1: y(v), y2: y(v), class: 'grid' }, svg);
    const t = el('text', { x: m.l - 6, y: y(v) + 4, 'text-anchor': 'end', class: 'axis' }, svg);
    t.textContent = v;
  }
  const tip = tooltip(host);
  groups.forEach((g, gi) => {
    const cx = m.l + gw * gi + gw / 2;
    g.values.forEach((v, si) => {
      const bx = cx + (si === 0 ? -bw - 1 : 1);
      if (v > 0) {
        const top = y(v), base = y(0), r = Math.min(4, bw / 2, base - top);
        el('path', {
          d: `M${bx},${base} V${top + r} Q${bx},${top} ${bx + r},${top} H${bx + bw - r} Q${bx + bw},${top} ${bx + bw},${top + r} V${base} Z`,
          class: `bar s${si + 1}`,
        }, svg);
      }
    });
    const t = el('text', { x: cx, y: H - 8, 'text-anchor': 'middle', class: 'axis' }, svg);
    t.textContent = g.label;
    const hit = el('rect', { x: cx - gw / 2, y: 0, width: gw, height: H, fill: 'transparent' }, svg);
    const show = () => {
      const r = svg.getBoundingClientRect();
      tip.show(g.tip || `<b>${g.label}</b><br>${series.map((s, i) => `${s}: ${g.values[i]}`).join('<br>')}`,
        (cx / W) * r.width, (y(Math.max(...g.values)) / H) * r.height);
    };
    hit.addEventListener('pointerenter', show);
    hit.addEventListener('pointerdown', show);
    hit.addEventListener('pointerleave', () => tip.hide());
  });
}
