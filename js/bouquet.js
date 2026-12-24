/*
 * Buket çizim motoru.
 * Aynı preset + seed her zaman aynı buketi üretir; böylece gönderenin
 * önizlemede gördüğü buket, alıcının linkte gördüğü buketle birebir aynıdır.
 */
(function (global) {
  'use strict';

  const NS = 'http://www.w3.org/2000/svg';
  const W = 400;
  const H = 560;
  const GATHER = { x: 200, y: 420 };
  const SPEED = 150;
  const BLOOM_TIME = 1.3;

  // ---------- yardımcılar ----------

  function rngFrom(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function el(tag, attrs, parent) {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }

  const f = (n) => Math.round(n * 100) / 100;

  function hex2rgb(h) {
    h = h.replace('#', '');
    if (h.length === 3) h = h.split('').map((c) => c + c).join('');
    const n = parseInt(h, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  function rgb2hex(r, g, b) {
    return '#' + [r, g, b]
      .map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0'))
      .join('');
  }

  function mix(a, b, t) {
    const A = hex2rgb(a);
    const B = hex2rgb(b);
    return rgb2hex(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t);
  }

  const lighten = (c, t) => mix(c, '#ffffff', t);
  const darken = (c, t) => mix(c, '#000000', t);

  function quad(a, c, b, t) {
    const u = 1 - t;
    return {
      x: u * u * a.x + 2 * u * t * c.x + t * t * b.x,
      y: u * u * a.y + 2 * u * t * c.y + t * t * b.y,
    };
  }

  function quadTangent(a, c, b, t) {
    return {
      x: 2 * (1 - t) * (c.x - a.x) + 2 * t * (b.x - c.x),
      y: 2 * (1 - t) * (c.y - a.y) + 2 * t * (b.y - c.y),
    };
  }

  function quadLen(a, c, b) {
    let len = 0;
    let prev = a;
    for (let i = 1; i <= 16; i++) {
      const p = quad(a, c, b, i / 16);
      len += Math.hypot(p.x - prev.x, p.y - prev.y);
      prev = p;
    }
    return len;
  }

  // ---------- çiçek çizimleri (hepsi 0,0 merkezli) ----------

  function petalPath(w, l) {
    return `M0,0 C${f(-w)},${f(-l * 0.25)} ${f(-w * 0.9)},${f(-l)} 0,${f(-l)} C${f(w * 0.9)},${f(-l)} ${f(w)},${f(-l * 0.25)} 0,0Z`;
  }

  function pointedPetal(w, l) {
    return `M0,0 C${f(-w)},${f(-l * 0.3)} ${f(-w * 0.75)},${f(-l * 0.8)} 0,${f(-l)} C${f(w * 0.75)},${f(-l * 0.8)} ${f(w)},${f(-l * 0.3)} 0,0Z`;
  }

  function drawRose(g, s, c, R, F) {
    const dk = darken(c, 0.25);
    const off = R() * 72;
    for (let i = 0; i < 5; i++) {
      el('path', { d: petalPath(s * 0.62, s), fill: F(c), stroke: dk, 'stroke-width': 0.6, transform: `rotate(${f(off + i * 72)})` }, g);
    }
    for (let i = 0; i < 5; i++) {
      el('path', { d: petalPath(s * 0.5, s * 0.72), fill: F(darken(c, 0.06)), stroke: dk, 'stroke-width': 0.6, transform: `rotate(${f(off + 36 + i * 72)})` }, g);
    }
    el('circle', { r: f(s * 0.42), fill: F(darken(c, 0.1)), stroke: dk, 'stroke-width': 0.6 }, g);
    el('path', {
      d: `M${f(-s * 0.05)},${f(-s * 0.02)} a${f(s * 0.08)},${f(s * 0.08)} 0 1 1 ${f(s * 0.12)},${f(s * 0.05)} M${f(-s * 0.22)},${f(s * 0.05)} a${f(s * 0.2)},${f(s * 0.18)} 0 0 1 ${f(s * 0.3)},${f(-s * 0.24)} M${f(s * 0.25)},${f(-s * 0.05)} a${f(s * 0.22)},${f(s * 0.2)} 0 0 1 ${f(-s * 0.2)},${f(s * 0.3)}`,
      fill: 'none', stroke: darken(c, 0.35), 'stroke-width': 1.1, 'stroke-linecap': 'round',
    }, g);
  }

  function drawPeony(g, s, c, R, F) {
    const layers = [[10, 1], [8, 0.78], [7, 0.56], [5, 0.36]];
    layers.forEach(([n, r], li) => {
      const col = lighten(c, li * 0.08);
      const off = R() * Math.PI * 2;
      for (let i = 0; i < n; i++) {
        const a = off + (i / n) * Math.PI * 2;
        const d = s * r * 0.55;
        el('circle', { cx: f(Math.cos(a) * d), cy: f(Math.sin(a) * d), r: f(s * r * 0.48), fill: F(col), stroke: darken(c, 0.18), 'stroke-width': 0.5 }, g);
      }
    });
    el('circle', { r: f(s * 0.16), fill: lighten(c, 0.4) }, g);
  }

  function drawTulip(g, s, c, R, F) {
    const dk = darken(c, 0.22);
    el('path', {
      d: `M${f(-s * 0.55)},${f(-s * 0.1)} C${f(-s * 0.6)},${f(-s * 0.9)} ${f(-s * 0.2)},${f(-s * 1.05)} 0,${f(-s * 0.75)} C${f(s * 0.2)},${f(-s * 1.05)} ${f(s * 0.6)},${f(-s * 0.9)} ${f(s * 0.55)},${f(-s * 0.1)} C${f(s * 0.5)},${f(s * 0.45)} ${f(-s * 0.5)},${f(s * 0.45)} ${f(-s * 0.55)},${f(-s * 0.1)}Z`,
      fill: F(darken(c, 0.08)), stroke: dk, 'stroke-width': 0.6,
    }, g);
    el('path', {
      d: `M0,${f(s * 0.4)} C${f(-s * 0.45)},${f(s * 0.2)} ${f(-s * 0.35)},${f(-s * 0.7)} 0,${f(-s * 0.95)} C${f(s * 0.35)},${f(-s * 0.7)} ${f(s * 0.45)},${f(s * 0.2)} 0,${f(s * 0.4)}Z`,
      fill: F(lighten(c, 0.1)), stroke: dk, 'stroke-width': 0.6,
    }, g);
  }

  function drawDaisy(g, s, c, R, F) {
    const n = 16;
    for (let i = 0; i < n; i++) {
      el('ellipse', { cx: 0, cy: f(-s * 0.55), rx: f(s * 0.15), ry: f(s * 0.45), fill: c, stroke: darken(c, 0.15), 'stroke-width': 0.5, transform: `rotate(${f((i * 360) / n)})` }, g);
    }
    el('circle', { r: f(s * 0.3), fill: F('#ffc107'), stroke: '#e09b00', 'stroke-width': 0.8 }, g);
  }

  function drawCosmos(g, s, c, R, F) {
    const off = R() * 45;
    for (let i = 0; i < 8; i++) {
      el('path', {
        d: `M0,0 C${f(-s * 0.35)},${f(-s * 0.3)} ${f(-s * 0.4)},${f(-s * 0.9)} ${f(-s * 0.2)},${f(-s)} L0,${f(-s * 0.9)} L${f(s * 0.2)},${f(-s)} C${f(s * 0.4)},${f(-s * 0.9)} ${f(s * 0.35)},${f(-s * 0.3)} 0,0Z`,
        fill: F(c), stroke: darken(c, 0.2), 'stroke-width': 0.5, transform: `rotate(${f(off + i * 45)})`,
      }, g);
    }
    el('circle', { r: f(s * 0.2), fill: F('#fbc02d'), stroke: '#c79100', 'stroke-width': 0.6 }, g);
  }

  function drawSunflower(g, s, c, R, F) {
    for (let layer = 0; layer < 2; layer++) {
      const n = 20;
      const l = s * (layer ? 0.85 : 1);
      const w = s * 0.17;
      const col = layer ? darken(c, 0.08) : c;
      for (let i = 0; i < n; i++) {
        el('path', {
          d: `M0,0 Q${f(w)},${f(-l * 0.5)} 0,${f(-l)} Q${f(-w)},${f(-l * 0.5)} 0,0Z`,
          fill: F(col), stroke: darken(c, 0.2), 'stroke-width': 0.4, transform: `rotate(${f(layer * 9 + (i * 360) / n)})`,
        }, g);
      }
    }
    el('circle', { r: f(s * 0.45), fill: F('#6d4c2f'), stroke: '#3e2a17', 'stroke-width': 0.8 }, g);
    const golden = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < 40; i++) {
      const r = s * 0.4 * Math.sqrt(i / 40);
      el('circle', { cx: f(Math.cos(i * golden) * r), cy: f(Math.sin(i * golden) * r), r: 0.9, fill: i % 2 ? '#3e2a17' : '#9c7a4f' }, g);
    }
  }

  function drawLily(g, s, c, R, F) {
    const vein = darken(c, 0.18);
    for (let i = 0; i < 3; i++) {
      el('path', { d: pointedPetal(s * 0.3, s), fill: F(darken(c, 0.07)), stroke: vein, 'stroke-width': 0.5, transform: `rotate(${60 + i * 120})` }, g);
    }
    for (let i = 0; i < 3; i++) {
      const p = el('g', { transform: `rotate(${i * 120})` }, g);
      el('path', { d: pointedPetal(s * 0.3, s), fill: F(c), stroke: vein, 'stroke-width': 0.5 }, p);
      el('path', { d: `M0,${f(-s * 0.15)} L0,${f(-s * 0.75)}`, stroke: vein, 'stroke-width': 0.8, fill: 'none' }, p);
    }
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.3;
      const x = Math.cos(a) * s * 0.5;
      const y = Math.sin(a) * s * 0.5;
      el('line', { x1: 0, y1: 0, x2: f(x), y2: f(y), stroke: '#9ccc65', 'stroke-width': 0.8 }, g);
      el('ellipse', { cx: f(x), cy: f(y), rx: 1.6, ry: 3.2, fill: '#a0522d', transform: `rotate(${f((a * 180) / Math.PI + 90)} ${f(x)} ${f(y)})` }, g);
    }
  }

  function drawPoppy(g, s, c, R, F) {
    const off = R() * 90;
    for (let i = 0; i < 4; i++) {
      const a = ((off + 45 + i * 90) * Math.PI) / 180;
      el('circle', { cx: f(Math.cos(a) * s * 0.38), cy: f(Math.sin(a) * s * 0.38), r: f(s * 0.55), fill: F(c), stroke: darken(c, 0.2), 'stroke-width': 0.6 }, g);
    }
    el('circle', { r: f(s * 0.24), fill: '#1b1b1b' }, g);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      el('circle', { cx: f(Math.cos(a) * s * 0.32), cy: f(Math.sin(a) * s * 0.32), r: 1.4, fill: '#222' }, g);
    }
    el('circle', { r: f(s * 0.1), fill: '#556b2f' }, g);
  }

  function drawLavender(g, s, c) {
    el('path', { d: `M0,0 L0,${f(-s)}`, stroke: '#6b8f4e', 'stroke-width': 1, fill: 'none' }, g);
    const n = 9;
    for (let i = 0; i < n; i++) {
      const y = -i * s * 0.11 - s * 0.05;
      const sz = 1 - (i / n) * 0.5;
      const col = i % 2 ? lighten(c, 0.15) : c;
      el('ellipse', { cx: f(-s * 0.09 * sz), cy: f(y), rx: f(s * 0.08 * sz), ry: f(s * 0.12 * sz), fill: col, transform: `rotate(-25 ${f(-s * 0.09 * sz)} ${f(y)})` }, g);
      el('ellipse', { cx: f(s * 0.09 * sz), cy: f(y), rx: f(s * 0.08 * sz), ry: f(s * 0.12 * sz), fill: col, transform: `rotate(25 ${f(s * 0.09 * sz)} ${f(y)})` }, g);
    }
  }

  function drawGyps(g, s, c, R) {
    for (let i = 0; i < 14; i++) {
      const a = R() * Math.PI * 2;
      const d = s * Math.sqrt(R());
      const x = Math.cos(a) * d;
      const y = Math.sin(a) * d;
      el('line', { x1: 0, y1: 0, x2: f(x), y2: f(y), stroke: '#8bab6a', 'stroke-width': 0.5 }, g);
      el('circle', { cx: f(x), cy: f(y), r: f(s * (0.09 + R() * 0.04)), fill: c, stroke: '#e3e3e3', 'stroke-width': 0.3 }, g);
    }
  }

  const TYPES = {
    rose: { size: [24, 30], coll: 0.95, draw: drawRose },
    peony: { size: [28, 34], coll: 0.95, draw: drawPeony },
    tulip: { size: [20, 25], coll: 0.9, orient: true, draw: drawTulip },
    daisy: { size: [20, 26], coll: 0.95, draw: drawDaisy },
    cosmos: { size: [21, 26], coll: 0.95, draw: drawCosmos },
    sunflower: { size: [30, 36], coll: 0.95, draw: drawSunflower },
    lily: { size: [28, 34], coll: 0.9, draw: drawLily },
    poppy: { size: [24, 29], coll: 0.95, draw: drawPoppy },
    lavender: { size: [30, 38], coll: 0.4, orient: true, filler: true, draw: drawLavender },
    gyps: { size: [18, 24], coll: 0.5, filler: true, draw: drawGyps },
  };

  // ---------- hazır buketler ----------

  const WHITE = ['#ffffff'];

  const PRESETS = [
    {
      id: 'ask', name: 'Aşk Bahçesi', desc: 'Kırmızı güller, pembe şakayıklar ve cipsofilalar',
      mix: [
        { type: 'rose', colors: ['#c8102e', '#e0234e', '#a50d2a'], w: 5 },
        { type: 'peony', colors: ['#f7a1c4', '#f48fb1'], w: 3 },
        { type: 'gyps', colors: WHITE, w: 3 },
      ],
      wrap: '#f3e1d6', ribbon: '#c8102e', bg: ['#fff0f3', '#ffd9e3'],
    },
    {
      id: 'gunisigi', name: 'Gün Işığı', desc: 'Ayçiçekleri, papatyalar ve sarı laleler',
      mix: [
        { type: 'sunflower', colors: ['#ffc107', '#ffb300'], w: 4 },
        { type: 'daisy', colors: WHITE, w: 4 },
        { type: 'tulip', colors: ['#ffd54f', '#ffca28', '#ff9800'], w: 3 },
        { type: 'gyps', colors: WHITE, w: 1 },
      ],
      wrap: '#dfe9f5', ribbon: '#3f6fb5', bg: ['#fffbe6', '#ffecb3'],
    },
    {
      id: 'bahar', name: 'Bahar Şenliği', desc: 'Rengarenk laleler, papatyalar ve lavantalar',
      mix: [
        { type: 'tulip', colors: ['#e53935', '#ff7043', '#fdd835', '#ec407a', '#ab47bc', '#ffffff'], w: 6 },
        { type: 'daisy', colors: WHITE, w: 2 },
        { type: 'lavender', colors: ['#8e6bbf', '#7e57c2'], w: 2 },
      ],
      wrap: '#f6f0e1', ribbon: '#7cb342', bg: ['#f3fbe9', '#dcf0c8'],
    },
    {
      id: 'lavanta', name: 'Lavanta Rüyası', desc: 'Lavantalar, beyaz güller ve lila şakayıklar',
      mix: [
        { type: 'lavender', colors: ['#8e6bbf', '#7e57c2', '#9575cd'], w: 5 },
        { type: 'rose', colors: ['#fafafa', '#f3e5f5'], w: 3 },
        { type: 'peony', colors: ['#d1c4e9', '#e1bee7'], w: 3 },
        { type: 'gyps', colors: WHITE, w: 2 },
      ],
      wrap: '#ece6f5', ribbon: '#7e57c2', bg: ['#f6f1fd', '#e4d9f7'],
    },
    {
      id: 'gokkusagi', name: 'Gökkuşağı', desc: 'Her renkten, her türden dolu dolu bir buket', count: 30,
      mix: [
        { type: 'rose', colors: ['#e53935', '#fb8c00', '#fdd835'], w: 3 },
        { type: 'tulip', colors: ['#8e24aa', '#1e88e5', '#ec407a'], w: 3 },
        { type: 'cosmos', colors: ['#ff4081', '#ffffff', '#ff80ab'], w: 2 },
        { type: 'daisy', colors: WHITE, w: 2 },
        { type: 'sunflower', colors: ['#ffc107'], w: 1 },
        { type: 'lily', colors: ['#ff7043', '#f48fb1'], w: 2 },
        { type: 'lavender', colors: ['#7e57c2'], w: 1 },
        { type: 'gyps', colors: WHITE, w: 1 },
      ],
      wrap: '#fdf6e3', ribbon: '#ff4081', bg: ['#fff4f8', '#e3f2fd'],
    },
    {
      id: 'beyaz', name: 'Zarif Beyaz', desc: 'Beyaz lilyumlar, güller ve cipsofila bulutu',
      mix: [
        { type: 'lily', colors: ['#ffffff', '#fff8f0'], w: 4 },
        { type: 'rose', colors: ['#ffffff', '#fffaf0'], w: 3 },
        { type: 'gyps', colors: WHITE, w: 4 },
        { type: 'daisy', colors: WHITE, w: 1 },
      ],
      wrap: '#e7efe4', ribbon: '#b89b5e', bg: ['#f7f7f2', '#e6ece1'],
    },
    {
      id: 'pastel', name: 'Pastel Masal', desc: 'Pastel şakayıklar, güller ve kozmoslar',
      mix: [
        { type: 'peony', colors: ['#f8bbd0', '#ffe0b2', '#fce4ec'], w: 4 },
        { type: 'rose', colors: ['#ffccbc', '#f8bbd0'], w: 3 },
        { type: 'cosmos', colors: ['#f3e5f5', '#ffd1dc'], w: 3 },
        { type: 'gyps', colors: WHITE, w: 2 },
      ],
      wrap: '#fff3f0', ribbon: '#f48fb1', bg: ['#fff7f5', '#fde4ec'],
    },
    {
      id: 'kir', name: 'Kır Çiçekleri', desc: 'Gelincikler, kozmoslar, papatyalar ve lavantalar',
      mix: [
        { type: 'poppy', colors: ['#e53935', '#ff5722', '#ff7043'], w: 4 },
        { type: 'cosmos', colors: ['#ec407a', '#ba68c8', '#ffffff'], w: 3 },
        { type: 'daisy', colors: WHITE, w: 3 },
        { type: 'lavender', colors: ['#7e57c2'], w: 2 },
      ],
      wrap: '#efe2c8', ribbon: '#6d4c41', bg: ['#fdf8ee', '#f1e4cc'],
    },
  ];

  function getPreset(id) {
    return PRESETS.find((p) => p.id === id) || null;
  }

  // ---------- animasyon stilleri ----------

  const CSS = `
.bq-grow{animation-name:bq-grow;animation-fill-mode:both;animation-timing-function:cubic-bezier(.45,.05,.55,.95)}
@keyframes bq-grow{to{stroke-dashoffset:0}}
.bq-pop{animation:bq-pop .7s cubic-bezier(.3,1.4,.5,1) both}
@keyframes bq-pop{from{transform:scale(0);opacity:0}to{transform:scale(1);opacity:1}}
.bq-bloom{animation:bq-bloom ${BLOOM_TIME}s cubic-bezier(.25,1.25,.4,1) both}
@keyframes bq-bloom{0%{transform:scale(0) rotate(-70deg);opacity:0}40%{opacity:1}100%{transform:scale(1) rotate(0);opacity:1}}
.bq-fade{animation:bq-fade 1.4s ease-out both}
@keyframes bq-fade{from{opacity:0;transform:translateY(24px)}to{opacity:1;transform:none}}
.bq-sway{transform-origin:200px 560px;animation:bq-sway 7s ease-in-out infinite}
@keyframes bq-sway{0%,100%{transform:rotate(0)}25%{transform:rotate(1deg)}75%{transform:rotate(-1deg)}}
`;

  let cssInjected = false;
  function injectCSS() {
    if (cssInjected) return;
    const s = document.createElement('style');
    s.textContent = CSS;
    document.head.appendChild(s);
    cssInjected = true;
  }

  let uidCounter = 0;

  // ---------- ana çizim ----------

  function render(container, preset, opts) {
    opts = opts || {};
    if (typeof preset === 'string') preset = getPreset(preset) || PRESETS[0];
    injectCSS();

    const animate = opts.animate !== false;
    const D0 = opts.delay || 0;
    const R = rngFrom(opts.seed == null ? 1 : opts.seed);
    const uid = 'bq' + ++uidCounter;

    const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, class: 'bouquet-svg', role: 'img', 'aria-label': preset.name });
    const defs = el('defs', {}, svg);
    const gradCache = {};
    const F = (c) => {
      if (!gradCache[c]) {
        const id = uid + 'g' + Object.keys(gradCache).length;
        const g = el('radialGradient', { id, cx: '45%', cy: '40%', r: '65%' }, defs);
        el('stop', { offset: '0%', 'stop-color': lighten(c, 0.35) }, g);
        el('stop', { offset: '65%', 'stop-color': c }, g);
        el('stop', { offset: '100%', 'stop-color': darken(c, 0.12) }, g);
        gradCache[c] = `url(#${id})`;
      }
      return gradCache[c];
    };

    const root = el('g', {}, svg);
    const gBack = el('g', {}, root);
    const gStems = el('g', {}, root);
    const gLeaves = el('g', {}, root);
    const gFlowers = el('g', {}, root);
    const gFront = el('g', {}, root);

    const stemColors = ['#4b7a36', '#58893f', '#3f6b2e'];
    const leafColors = ['#5f9a46', '#4f8a3c', '#6fae52'];
    let maxT = D0;
    let maxStemT = D0;

    // --- çiçek başları ---
    const fullness = Number(opts.fullness) || 1;
    const total = Math.max(10, Math.round((preset.count || 26) * fullness));
    const spread = 1 + Math.max(0, fullness - 1) * 0.12;
    const weightSum = preset.mix.reduce((s, m) => s + m.w, 0);
    const pick = () => {
      let r = R() * weightSum;
      for (const m of preset.mix) if ((r -= m.w) <= 0) return m;
      return preset.mix[0];
    };

    const heads = [];
    for (let i = 0; i < total; i++) {
      const m = i < preset.mix.length ? preset.mix[i] : pick();
      const spec = TYPES[m.type];
      const size = spec.size[0] + R() * (spec.size[1] - spec.size[0]);
      heads.push({ type: m.type, spec, color: m.colors[Math.floor(R() * m.colors.length)], size, rad: size * spec.coll });
    }

    // Kubbe şeklinde, birbirine en uzak adayı seçerek yerleştir.
    heads.sort((a, b) => b.rad - a.rad);
    const placed = [];
    for (const h of heads) {
      let best = null;
      let bestScore = -Infinity;
      for (let k = 0; k < 30; k++) {
        const th = -Math.PI - 0.35 + R() * (Math.PI + 0.7);
        const r = Math.sqrt(R());
        const p = { x: 200 + Math.cos(th) * r * 150 * spread, y: 250 + Math.sin(th) * r * 165 * spread };
        let score = Infinity;
        for (const q of placed) {
          const d = Math.hypot(p.x - q.x, p.y - q.y) - (h.rad + q.rad);
          if (d < score) score = d;
        }
        if (score > bestScore) {
          bestScore = score;
          best = p;
        }
      }
      h.x = best.x;
      h.y = best.y;
      placed.push(h);
    }

    // Çizim sırası: dolgu çiçekleri arkada, alttakiler önde.
    heads
      .slice()
      .sort((a, b) => (b.spec.filler ? 1 : 0) - (a.spec.filler ? 1 : 0) || a.y - b.y)
      .forEach((h) => (h.node = el('g', {}, gFlowers)));

    // --- dallar ---
    function leaf(p, rot, s, t) {
      const o = el('g', { transform: `translate(${f(p.x)},${f(p.y)}) rotate(${f(rot)})` }, gLeaves);
      const g = el('g', {}, o);
      const col = leafColors[Math.floor(R() * leafColors.length)];
      el('path', {
        d: `M0,0 C${f(s * 0.45)},${f(-s * 0.3)} ${f(s * 0.35)},${f(-s * 0.85)} 0,${f(-s)} C${f(-s * 0.35)},${f(-s * 0.85)} ${f(-s * 0.45)},${f(-s * 0.3)} 0,0Z`,
        fill: F(col),
      }, g);
      el('path', { d: `M0,0 L0,${f(-s * 0.9)}`, stroke: darken(col, 0.2), 'stroke-width': 0.6, fill: 'none' }, g);
      if (animate) {
        g.classList.add('bq-pop');
        g.style.animationDelay = f(t) + 's';
      }
    }

    function edge(a, b, w, t0, leafy) {
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const len = Math.hypot(dx, dy) || 1;
      const bend = (R() - 0.5) * len * 0.35;
      const c = { x: (a.x + b.x) / 2 - (dy / len) * bend, y: (a.y + b.y) / 2 + (dx / len) * bend };
      const L = quadLen(a, c, b);
      const dur = L / SPEED;
      const p = el('path', {
        d: `M${f(a.x)},${f(a.y)} Q${f(c.x)},${f(c.y)} ${f(b.x)},${f(b.y)}`,
        fill: 'none', stroke: stemColors[Math.floor(R() * stemColors.length)],
        'stroke-width': f(w), 'stroke-linecap': 'round',
      }, gStems);
      if (animate) {
        p.setAttribute('stroke-dasharray', f(L + 1));
        p.setAttribute('stroke-dashoffset', f(L + 1));
        p.classList.add('bq-grow');
        p.style.animationDuration = f(dur) + 's';
        p.style.animationDelay = f(t0) + 's';
      }
      if (leafy) {
        const n = R() < 0.6 ? 1 : 2;
        for (let i = 0; i < n; i++) {
          const t = 0.3 + R() * 0.5;
          const pt = quad(a, c, b, t);
          const tg = quadTangent(a, c, b, t);
          const ang = (Math.atan2(tg.y, tg.x) * 180) / Math.PI;
          const side = R() < 0.5 ? -1 : 1;
          leaf(pt, ang + 90 + side * (40 + R() * 25), 9 + R() * 7, t0 + dur * t);
        }
      }
      const t1 = t0 + dur;
      if (t1 > maxStemT) maxStemT = t1;
      return { t1, ang: Math.atan2(b.y - c.y, b.x - c.x) };
    }

    function bloom(h, t, ang) {
      const rot = h.spec.orient ? (ang * 180) / Math.PI + 90 + (R() - 0.5) * 10 : R() * 360;
      h.node.setAttribute('transform', `translate(${f(h.x)},${f(h.y)}) rotate(${f(rot)})`);
      const g = el('g', {}, h.node);
      h.spec.draw(g, h.size, h.color, R, F);
      if (animate) {
        g.classList.add('bq-bloom');
        g.style.animationDelay = f(t) + 's';
      }
      if (t + BLOOM_TIME > maxT) maxT = t + BLOOM_TIME;
    }

    // Yukarı yön 0 kabul edilen açı (sol negatif, sağ pozitif).
    const upAngle = (n, p) => Math.atan2(p.x - n.x, n.y - p.y);

    function build(node, hs, depth, t0) {
      const w = Math.max(1.3, 4.2 - depth * 0.8);
      if (hs.length === 1) {
        const r = edge(node, hs[0], w, t0, depth <= 4);
        bloom(hs[0], r.t1, r.ang);
        return;
      }
      hs.sort((p, q) => upAngle(node, p) - upAngle(node, q));
      const k = hs.length >= 7 && R() < 0.6 ? 3 : 2;
      let start = 0;
      for (let i = 0; i < k; i++) {
        const remaining = hs.length - start;
        const left = k - i;
        const size = i === k - 1
          ? remaining
          : Math.max(1, Math.min(remaining - (left - 1), Math.round(remaining / left + (R() - 0.5) * 2)));
        const group = hs.slice(start, start + size);
        start += size;
        if (group.length === 1) {
          build(node, group, depth + 1, t0);
          continue;
        }
        const cx = group.reduce((s, h) => s + h.x, 0) / group.length;
        const cy = group.reduce((s, h) => s + h.y, 0) / group.length;
        const fr = 0.3 + R() * 0.2;
        const b = { x: node.x + (cx - node.x) * fr, y: node.y + (cy - node.y) * fr };
        const r = edge(node, b, w, t0, true);
        build(b, group, depth + 1, r.t1);
      }
    }

    let trunkEnd = D0;
    for (let i = 0; i < 4; i++) {
      const r = edge({ x: 200 + (i - 1.5) * 5, y: H + 5 }, { x: GATHER.x + (i - 1.5) * 2, y: GATHER.y }, 5.5, D0, false);
      trunkEnd = Math.max(trunkEnd, r.t1);
    }
    build(GATHER, heads.slice(), 1, trunkEnd);

    // --- ambalaj ve kurdele ---
    const wrap = preset.wrap;
    const wrapDark = darken(wrap, 0.18);
    const tWrap = Math.max(maxStemT, maxT - 0.8);

    const back = el('g', {}, gBack);
    el('path', {
      d: 'M175,560 L30,255 Q60,215 95,245 Q130,200 165,238 Q200,195 235,238 Q270,200 305,245 Q340,215 370,255 L225,560Z',
      fill: F(wrap), stroke: wrapDark, 'stroke-width': 1,
    }, back);
    el('path', { d: 'M200,560 L95,245 M200,560 L165,238 M200,560 L235,238 M200,560 L305,245', stroke: wrapDark, 'stroke-width': 0.6, opacity: 0.5, fill: 'none' }, back);

    const front = el('g', {}, gFront);
    el('path', { d: 'M168,560 L110,372 Q150,392 200,380 Q250,392 290,372 L232,560Z', fill: wrap, stroke: wrapDark, 'stroke-width': 1 }, front);
    el('path', { d: 'M110,372 L168,560 L200,560 L158,388Z', fill: lighten(wrap, 0.35), opacity: 0.8 }, front);
    el('path', { d: 'M290,372 L232,560 L215,560 L255,386Z', fill: darken(wrap, 0.06), opacity: 0.8 }, front);
    el('path', { d: 'M200,382 L200,560', stroke: wrapDark, 'stroke-width': 0.6, opacity: 0.5, fill: 'none' }, front);

    const ribbon = preset.ribbon;
    const ribbonDark = darken(ribbon, 0.25);
    el('path', { d: 'M136,447 Q200,458 264,447 L268,463 Q200,474 132,463Z', fill: ribbon, stroke: ribbonDark, 'stroke-width': 0.8 }, front);
    const bowO = el('g', { transform: 'translate(200,460)' }, front);
    const bow = el('g', {}, bowO);
    el('path', { d: 'M0,2 L-18,47 L-8,42 L-2,54 L3,4Z', fill: ribbon, stroke: ribbonDark, 'stroke-width': 0.8 }, bow);
    el('path', { d: 'M0,2 L18,47 L8,42 L2,54 L-3,4Z', fill: darken(ribbon, 0.08), stroke: ribbonDark, 'stroke-width': 0.8 }, bow);
    el('path', { d: 'M0,0 C-30,-28 -50,-13 -40,7 C-32,20 -10,10 0,0Z', fill: F(ribbon), stroke: ribbonDark, 'stroke-width': 0.8 }, bow);
    el('path', { d: 'M0,0 C30,-28 50,-13 40,7 C32,20 10,10 0,0Z', fill: F(ribbon), stroke: ribbonDark, 'stroke-width': 0.8 }, bow);
    el('circle', { r: 7, fill: F(ribbon), stroke: ribbonDark, 'stroke-width': 0.8 }, bow);

    let duration = tWrap + 0.6 + 0.7;
    if (animate) {
      back.classList.add('bq-fade');
      back.style.animationDelay = f(tWrap) + 's';
      front.classList.add('bq-fade');
      front.style.animationDelay = f(tWrap) + 's';
      bow.classList.add('bq-pop');
      bow.style.animationDelay = f(tWrap + 0.6) + 's';
      root.classList.add('bq-sway');
      root.style.animationDelay = f(duration) + 's';
    }

    container.appendChild(svg);
    return { svg, duration: animate ? duration : 0 };
  }

  // ---------- ortak şablonlar ve fontlar ----------

  const TEMPLATES = [
    '{ad} seni çok seviyor, yüzünü güldürmek ve seni mutlu etmek için bu çiçeği gönderdi.',
    '{ad} bugün seni düşündü ve gününü güzelleştirmek için bu buketi gönderdi.',
    '{ad} sana tüm sevgisini ve en güzel dileklerini bu çiçeklerle iletiyor.',
    'Doğum günün kutlu olsun! 🎂 {ad}, yeni yaşının ilk gülümsemesi olsun diye bu çiçekleri gönderdi.',
    '{ad} gönlünü almak ve özür dilemek için bu çiçekleri gönderdi. 🤍',
    'Geçmiş olsun! {ad} bir an önce iyileşmen dileğiyle bu çiçekleri gönderdi.',
    '{ad} sana "iyi ki varsın" demek için bu çiçekleri gönderdi.',
  ];

  const FONTS = [
    { id: 'script', name: 'El Yazısı', css: "'Dancing Script', cursive" },
    { id: 'serif', name: 'Zarif', css: "'Playfair Display', Georgia, serif" },
    { id: 'hand', name: 'Samimi', css: "'Caveat', cursive" },
    { id: 'modern', name: 'Modern', css: "'Nunito', system-ui, sans-serif" },
  ];

  const FULLNESS_LEVELS = [0.75, 1, 1.45, 1.95];
  const MUSIC_IDS = ['none', 'piano', 'musicbox', 'harp', 'sunset', 'spring'];

  function fillTemplate(tpl, name) {
    return tpl.replace(/\{ad\}/g, name);
  }

  // ---------- link verisi (kısa format + eski JSON uyumluluğu) ----------

  function b64Encode(str) {
    const bytes = new TextEncoder().encode(str);
    let bin = '';
    bytes.forEach((b) => (bin += String.fromCharCode(b)));
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function b64Decode(str) {
    str = str.replace(/-/g, '+').replace(/_/g, '/');
    while (str.length % 4) str += '=';
    const bin = atob(str);
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    return new TextDecoder().decode(bytes);
  }

  function encode(obj) {
    const bIdx = Math.max(0, PRESETS.findIndex((p) => p.id === obj.b));
    const dIdx = Math.max(0, FULLNESS_LEVELS.indexOf(obj.d || 1));
    const fnIdx = Math.max(0, FONTS.findIndex((fn) => fn.id === (obj.fn || 'script')));
    const muIdx = Math.max(0, MUSIC_IDS.indexOf(obj.mu || 'none'));
    const seed36 = (obj.s >>> 0).toString(36);
    const meta = [bIdx, dIdx, fnIdx, obj.c ? 'c' : obj.ti, seed36, muIdx].join('.');
    const parts = [meta, obj.f || '', obj.t || ''];
    if (obj.c) parts.push(obj.m || '');
    return b64Encode(parts.join('\t'));
  }

  function decode(str) {
    const raw = b64Decode(str);
    if (raw.startsWith('{')) return JSON.parse(raw);
    const parts = raw.split('\t');
    const [bIdx, dIdx, fnIdx, tpl, seed36, muIdx] = parts[0].split('.');
    const preset = PRESETS[Number(bIdx)] || PRESETS[0];
    const from = parts[1] || '';
    const to = parts[2] || '';
    const custom = tpl === 'c';
    const message = custom ? (parts[3] || '') : fillTemplate(TEMPLATES[Number(tpl)] || TEMPLATES[0], from);
    return {
      f: from,
      t: to,
      m: message,
      b: preset.id,
      s: parseInt(seed36, 36) || 1,
      d: FULLNESS_LEVELS[Number(dIdx)] || 1,
      fn: (FONTS[Number(fnIdx)] || FONTS[0]).id,
      mu: MUSIC_IDS[Number(muIdx)] || 'none',
      c: custom ? 1 : 0,
    };
  }

  global.Flowers = { PRESETS, TEMPLATES, FONTS, FULLNESS_LEVELS, fillTemplate, getPreset, render, encode, decode };
})(window);
