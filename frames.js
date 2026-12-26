// Frames are drawn by code, so they fit any aspect ratio without stretching.
// build(W, H) returns layers painted in order: [['i', d], ['b', d], ...]
//   i = ink (the colour picked on the page), b = cut-out (clears the ink under it, so the photo shows).
// To add an SVG frame, push { id, name, viewBox: [w, h], d: '...' } to FRAMES at the end.
(() => {
  const TAU = Math.PI * 2, { sin, cos, PI, min, max, abs, hypot, atan2, round, pow } = Math;
  const clamp = (v, a = 0, b = 1) => min(b, max(a, v)), G = (x, y, cx, cy, rx, ry = rx) => Math.exp(-(((x - cx) / rx) ** 2) - ((y - cy) / ry) ** 2);
  // smooth curve through control points
  const spline = (q, closed = true, k = 6) => {
    const n = q.length, o = [], at = i => closed ? q[(i + n) % n] : q[clamp(i, 0, n - 1)];
    for (let i = 0; i < (closed ? n : n - 1); i++) { const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
      for (let j = 0; j < k; j++) { const t = j / k, f = m => .5 * (2 * b[m] + (c[m] - a[m]) * t + (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * t * t + (3 * b[m] - a[m] - 3 * c[m] + d[m]) * t ** 3); o.push([f(0), f(1)]); } }
    if (!closed) o.push(q[n - 1]); return o;
  };
  const sym = h => h.concat(h.filter(q => q[0] > .01).reverse().map(q => [-q[0], q[1]])); // right half, top to bottom
  const inside = (p, x, y) => { let r = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) r = !r; return r; };

  class Pen {
    constructor(seed) { this.L = []; this.t = [(x, y) => [x, y]]; this.s = seed; }
    rnd(a = 0, b = 1) { this.s = (this.s * 16807) % 2147483647; return a + (b - a) * this.s / 2147483647; }
    with(m, fn) { const p = this.t[this.t.length - 1]; this.t.push((x, y) => p(...m(x, y))); fn(); this.t.pop(); }
    at(x, y, s, fn, r = 0) { const c = cos(r) * abs(s), n = sin(r) * abs(s), f = s < 0 ? -1 : 1; this.with((a, b) => [x + (a * f) * c - b * n, y + (a * f) * n + b * c], fn); }
    mirror(W, fn) { const s = this.s; fn(1); this.s = s; this.with((x, y) => [W - x, y], () => fn(-1)); }
    area(p) { let a = 0; for (let i = 0; i < p.length; i++) { const q = p[(i + 1) % p.length]; a += p[i][0] * q[1] - q[0] * p[i][1]; } return a; }
    add(rings, tone = 'i') {
      const m = this.t[this.t.length - 1]; let c = this.L[this.L.length - 1]; if (!c || c[0] !== tone) this.L.push(c = [tone, []]);
      rings.forEach((r, i) => { r = r.map(q => m(q[0], q[1])); if ((this.area(r) > 0) !== (i === 0)) r.reverse();
        let lx, ly, d = ''; for (const q of r) { const x = q[0].toFixed(1), y = q[1].toFixed(1); if (x === lx && y === ly) continue; d += (d ? 'L' : 'M') + (+x) + ' ' + (+y); lx = x; ly = y; } c[1].push(d + 'Z'); });
    }
    line(pts, w, tone) {
      const L = [], R = [], n = pts.length - 1; if (n < 1) return; if (typeof w !== 'function') { const k = w; w = () => k; }
      for (let i = 0; i <= n; i++) { const a = pts[max(0, i - 1)], b = pts[min(n, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = hypot(dx, dy) || 1, h = w(i / n) / 2;
        L.push([pts[i][0] - dy / l * h, pts[i][1] + dx / l * h]); R.push([pts[i][0] + dy / l * h, pts[i][1] - dx / l * h]); }
      this.add([L.concat(R.reverse())], tone);
    }
    off(pts, d) { const n = pts.length - 1; return pts.map((q, i) => { const a = pts[max(0, i - 1)], b = pts[min(n, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = hypot(dx, dy) || 1, k = typeof d === 'function' ? d(i / n) : d; return [q[0] - dy / l * k, q[1] + dx / l * k]; }); }
    seg(x1, y1, x2, y2, w = 2.5, tone) { this.line([[x1, y1], [(x1 + x2) / 2, (y1 + y2) / 2], [x2, y2]], w, tone); }
    needle(x1, y1, x2, y2, w, tone) { const p = []; for (let i = 0; i <= 5; i++) p.push([x1 + (x2 - x1) * i / 5, y1 + (y2 - y1) * i / 5]); this.line(p, t => w * pow(1 - t, .9) + .4, tone); }
    circle(x, y, r, n) { n = n || max(8, r * 1.3 | 0); const p = []; for (let i = 0; i < n; i++) p.push([x + r * cos(i / n * TAU), y + r * sin(i / n * TAU)]); return p; }
    dot(x, y, r, tone) { this.add([this.circle(x, y, r)], tone); }
    ring(x, y, r, w = 2.5, tone) { this.add([this.circle(x, y, r + w / 2), this.circle(x, y, r - w / 2)], tone); }
    bead(x, y, r) { this.dot(x, y, r + 1.6, 'b'); this.dot(x, y, r); if (r > 2.6) this.line([[x + r * .55, y - r * .1], [x + r * .4, y + r * .42], [x - r * .1, y + r * .6]], r * .28, 'b'); }
    path(fn, n) { const p = []; for (let i = 0; i <= n; i++) p.push(fn(i / n)); return p; }
    arc(fn, w, n = 60, tone) { const p = []; for (let i = 0; i <= n; i++) p.push(fn(i / n)); this.line(p, w, tone); return p; }
    curl(x, y, a, len, turn, tight = 2) { const n = max(9, len / 5 | 0), p = [[x, y]]; for (let i = 1; i <= n; i++) { a += turn * (tight + 1) * pow(i / n, tight) / n; x += cos(a) * len / n; y += sin(a) * len / n; p.push([x, y]); } return p; }
    star(x, y, up, side, down = up, k = .13) {
      const m = min(side, up) * k, tips = [[x, y - up], [x + side, y], [x, y + down], [x - side, y]], w = [[x + m, y - m], [x + m, y + m], [x - m, y + m], [x - m, y - m]], p = [];
      for (let i = 0; i < 4; i++) { const a = tips[i], c = w[i], b = tips[(i + 1) % 4]; for (let t = 0; t < 1; t += .1) { const u = 1 - t, k0 = u ** 4 + u ** 3 * t, k2 = t ** 4 + t ** 3 * u, k1 = 1 - k0 - k2; p.push([k0 * a[0] + k1 * c[0] + k2 * b[0], k0 * a[1] + k1 * c[1] + k2 * b[1]]); } }
      this.line(p.concat([p[0]]), 4, 'b'); this.add([p]);
      if (up > 40) { this.needle(x + m * .2, y, x + m * .2, y + down * .72, m * .55, 'b'); this.needle(x, y + m * .2, x + side * .62, y + m * .2, m * .45, 'b'); }
    }
    /* engraving: parallel lines whose width follows a light function */
    engrave(poly, { a = 0, gap = 5, light, bend = () => 0, step = 4, tone = 'i', top = .92 }) {
      const c = cos(a), n = sin(a); let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9, b = 0;
      for (const [x, y] of poly) { const u = x * c + y * n, v = -x * n + y * c; u0 = min(u0, u); u1 = max(u1, u); v0 = min(v0, v); v1 = max(v1, v); }
      for (const u of [u0, u1]) for (const v of [v0, v1]) b = max(b, abs(bend(u, v)));
      for (let v = v0 - b + gap / 2; v < v1 + b; v += gap) { let run = [], ws = []; const flush = () => { if (run.length > 1) { const w = ws, k = w.length - 1; this.line(run, t => w[round(t * k)], tone); } run = []; ws = []; };
        for (let u = u0; u <= u1; u += step) { const vv = v + bend(u, v), x = u * c - vv * n, y = u * n + vv * c, l = inside(poly, x, y) ? min(top, light(x, y)) : 0; if (l > .09) { run.push([x, y]); ws.push(l * gap); } else flush(); } flush(); }
    }
    shape(p, w = 2.6) { this.add([p], 'b'); this.line(p.concat([p[0], p[1]]), w); }
    // rounded stem, bone or cord with a cut shadow
    tube(pts, w, cut = .3) { const f = typeof w === 'function' ? w : () => w; this.line(pts, t => f(t) + 4.5, 'b'); this.line(pts, f); if (cut) { this.line(this.off(pts, t => f(t) * .2), t => f(t) * cut * sin(PI * clamp(t * 1.04)), 'b'); } }
    leaf(x, y, a, len, wid, turn = 0, o = {}) {
      const c = this.curl(x, y, a, len, turn, 1), n = c.length - 1, teeth = o.teeth ?? 0, prof = t => wid * pow(sin(PI * pow(t, .72)), .85) * (1 + (teeth ? .14 * (1 - ((t * teeth) % 1) * 2) : 0));
      const f = this.off(c, t => prof(t) / 2), g = this.off(c, t => -prof(t) / 2), p = f.concat(g.reverse()); this.line(p.concat([p[0]]), 4, 'b'); this.add([p], 'b');
      this.line(p.concat([p[0]]), o.w || 1.8); const s = o.lit ?? 1, m = max(4, len / 6.5 | 0);
      for (let i = 1; i < m; i++) { const t = i / m, j = min(n - 1, round(t * n)), q = c[j], r = c[j + 1], h = atan2(r[1] - q[1], r[0] - q[0]), l = prof(t) * .5;
        for (const k of [1, -1]) { const e = l * (k === s ? 1.02 : .62), z = h + k * .95; this.needle(q[0] + cos(z) * e, q[1] + sin(z) * e, q[0], q[1], k === s ? len / m * .62 : len / m * .3); } }
      this.line(c, t => (1 - t) * min(3, wid * .1) + .7, 'b');
    }
    // acanthus scroll: lobed leaves on a curling stem
    acanthus(x, y, a, len, turn, size, o = {}) {
      const p = this.curl(x, y, a, len, turn, o.tight ?? 1.5), n = p.length - 1, sd = Math.sign(turn) || 1, k = o.n || max(3, len / 48 | 0);
      for (let i = k; i >= 0; i--) { const t = .06 + .74 * i / k, j = round(t * n), q = p[j], r = p[min(n, j + 1)], h = atan2(r[1] - q[1], r[0] - q[0]), l = size * (1.05 - t * .72) * this.rnd(.88, 1.12);
        this.leaf(q[0], q[1], h - sd * .8, l, l * .36, sd * 2.1, { teeth: l > 60 ? 2 : 0, lit: -sd });
        if (i % 2 === 0) this.leaf(q[0], q[1], h + sd * .75, l * .62, l * .23, -sd * 1.9, { lit: sd }); }
      this.tube(p, t => size * .15 * (1 - t * .72) + 1.4); const e = p[n]; this.bead(e[0], e[1], size * .075 + 1.5); return p;
    }
    vine(x, y, a, len, turn, w, depth = 2, leafy = 0) {
      const p = this.curl(x, y, a, len, turn, 1.6), n = p.length - 1, f = t => w * (.35 + .9 * sin(PI * min(1, t * 1.25 + .12))) * (1 - t * .75) + .7, sd = Math.sign(turn) || 1, h = i => { const q = p[i], r = p[min(n, i + 1)]; return atan2(r[1] - q[1], r[0] - q[0]); };
      if (depth > 0) for (const at of [.2, .42]) { const i = round(at * n), q = p[i], s = at < .3 ? -sd : sd; this.vine(q[0], q[1], h(i) + s * .55, len * this.rnd(.42, .56), s * this.rnd(2.6, 4.2), w * .68, depth - 1, leafy); }
      if (leafy) for (const at of [.12, .3, .52, .7]) { const i = round(at * n), q = p[i], s = at === .3 || at === .7 ? 1 : -1, l = len * .16 * leafy; if (l > 9) this.leaf(q[0], q[1], h(i) + s * .7, l, l * .42, -s * .8, { w: 1.4, lit: s }); }
      this.line(p, t => f(t) + 3.6, 'b');
      for (const at of [.16, .3, .46, .6]) { const i = round(at * n), q = p[i], l = len * this.rnd(.1, .16); this.line(this.curl(q[0], q[1], h(i) - sd * .75, l, sd * .5), t => (1 - t) * w * .95 + .4); }
      this.line(p, f); if (w > 4) this.line(this.off(p.slice(1, n * .7 | 0), t => f(t * .7) * .16), t => f(t * .7) * .26 * sin(PI * t), 'b');
      if (len > 90) { const e = p[n]; this.bead(e[0], e[1], w * .55 + 1.4); }
    }
    // hairline penwork spiral
    hair(x, y, a, len, turn, w = 2.4, kids = 2) { const p = this.curl(x, y, a, len, turn, 1.4), n = p.length - 1; this.line(p, t => w * (.4 + .9 * sin(PI * t)) + .5); this.dot(...p[n], w * .8 + .6);
      for (let i = 0; i < kids; i++) { const j = round((.18 + .5 * i / kids) * n), q = p[j], r = p[j + 1], h = atan2(r[1] - q[1], r[0] - q[0]), s = i % 2 ? 1 : -1; this.hair(q[0], q[1], h + s * .4 * Math.sign(turn), len * this.rnd(.36, .5), -s * Math.sign(turn) * -this.rnd(3.4, 5), w * .72, len > 170 ? kids - 1 : 0); } }
    chain(x1, y1, x2, y2, sag, r = 2.6) { const n = round((hypot(x2 - x1, y2 - y1) + sag * 1.4) / (r * 3.4)); for (let i = 0; i <= n; i++) { const t = i / n; this.dot(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t + sag * 4 * t * (1 - t), i % 6 === 3 ? r * 1.55 : r); } }
    links(x1, y1, x2, y2, sag, r = 6) { const f = t => [x1 + (x2 - x1) * t, y1 + (y2 - y1) * t + sag * 4 * t * (1 - t)], n = round((hypot(x2 - x1, y2 - y1) + sag * 1.3) / (r * 1.75)); for (let i = 0; i < n; i++) { const [x, y] = f((i + .5) / n), q = f((i + 1) / n), a = atan2(q[1] - y, q[0] - x); this.at(x, y, 1, () => { if (i % 2) { this.seg(-r * 1.1, 0, r * 1.1, 0, r * .85, 'b'); this.seg(-r, 0, r, 0, r * .5); } else { const e = k => this.circle(0, 0, 1, 14).map(q => [q[0] * r * 1.25 * k, q[1] * r * .72 * k]); this.add([e(1.25)], 'b'); this.add([e(1), e(.55)]); } }, a); } }
    drip(x, y, len) { let c = 0; while (c < len) { const t = c / len, h = this.rnd(5, 18); this.seg(x, y + c, x + this.rnd(-.7, .7), y + min(len, c + h), 2.8 * (1 - t) + .9); c += h + 2 + t * 9; } }
    ooze(x, y, len, w = 5) { const p = []; for (let i = 0; i <= 8; i++) p.push([x + sin(i * .9 + x) * 1.2, y + len * i / 8]); this.line(p, t => w * (pow(1 - t, 1.6) + .22) + 2.5, 'b'); this.line(p, t => w * (pow(1 - t, 1.6) + .22)); this.bead(x + sin(7.2 + x) * 1.2, y + len, w * .42 + .8); }
    stipple(poly, dens, k = 9) { let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const [x, y] of poly) { x0 = min(x0, x); x1 = max(x1, x); y0 = min(y0, y); y1 = max(y1, y); } for (let y = y0; y < y1; y += k) for (let x = x0; x < x1; x += k) { const a = x + this.rnd(0, k), b = y + this.rnd(0, k), d = dens(a, b); if (this.rnd() < d && inside(poly, a, b)) this.add([this.circle(a, b, .8 + d * 1.3, 6)]); } }
    gem(x, y, rx, ry) {
      const e = (k, n = 32) => this.circle(0, 0, 1, n).map(q => [x + q[0] * rx * k, y + q[1] * ry * k]); this.add([e(1.32)], 'b'); this.add([e(1.24), e(1.1)]);
      if (rx > 12) for (const q of e(1.17, 18)) this.dot(q[0], q[1], rx * .09); this.add([e(.98)]); const o = e(.92, 8), i = e(.5, 8);
      for (let j = 0; j < 8; j++) { const k = (j + 1) % 8, sh = [.2, .62, .85, .7, .4, .12, .05, .1][j]; this.line([o[j], i[j]], rx * .05 + .5, 'b'); if (sh > .15) this.engrave([o[j], o[k], i[k], i[j]], { a: j * PI / 4 + PI / 8, gap: max(2.6, rx * .13), light: () => sh * .8, step: 3, tone: 'b' }); }
      this.line(i.concat([i[0]]), rx * .05 + .5, 'b');
    }

    /* ---- motifs, drawn around 0,0 ---- */
    skull(x, y, s, r = 0) { this.at(x, y, s, () => {
      const out = spline(sym([[0, -132], [46, -127], [82, -104], [102, -66], [105, -26], [97, 4], [90, 24], [99, 42], [95, 60], [79, 74], [70, 98], [63, 124], [49, 149], [27, 162], [0, 164]]));
      const eye = spline([[12, 23], [15, 4], [40, -13], [70, -18], [82, 4], [70, 31], [44, 39], [20, 36]]), nose = spline(sym([[0, 36], [7, 44], [18, 66], [12, 75], [4, 69], [0, 60]]));
      this.line(out.concat([out[0]]), 8, 'b'); this.add([out], 'b'); this.line(out.concat([out[0], out[1]]), t => 3.2 + 1.6 * sin(t * TAU));
      const light = (x, y) => { const X = abs(x), nx = x / 108, ny = (y + 34) / 102, z = Math.sqrt(max(0, 1 - nx * nx - ny * ny)); let l = y < 20 ? .2 + .8 * max(0, -.42 * nx - .5 * ny + .72 * z) : .62 - x * .0022;
        l += .4 * G(X, y, 42, -30, 34, 9) + .45 * G(X, y, 80, 48, 16, 14) + .3 * G(x, y, 0, 14, 9, 26) + .35 * G(x, y, 0, 150, 34, 14);
        return l - .62 * G(X, y, 97, -4, 15, 32) - .75 * G(X, y, 66, 98, 15, 24) - .55 * G(X, y, 43, 10, 40, 30) - .4 * G(x, y, 0, 56, 28, 26) - .4 * G(x, y, 0, 114, 60, 9) - .3 * G(X, y, 0, -8, 12, 9); };
      this.engrave(out, { gap: 4.6, step: 5, bend: (u, v) => (v < 10 ? (10 - v) * .0000165 * u * u : -(v - 10) * .000006 * u * u) * 1, light });
      // sutures, cracks
      let c = [[0, -131]]; for (let i = 1; i < 13; i++) c.push([(i % 2 ? 3 : -3) + sin(i) * 2, -131 + i * 6]); this.line(c, t => 2.2 * (1 - t) + .6, 'b'); this.line([[58, -112], [50, -92], [56, -80], [46, -62], [50, -50]], t => 3 * (1 - t) + .6, 'b'); this.line([[50, -92], [40, -84], [36, -72]], t => 2 * (1 - t) + .5, 'b');
      for (const m of [1, -1]) this.with((a, b) => [a * m, b], () => { this.add([eye], 'b'); this.line(eye.slice(6, 26), t => 3.4 * sin(PI * t) + .4); this.line(eye.slice(30, 44), t => 2.2 * sin(PI * t) + .3); this.engrave(eye, { a: .5, gap: 5, light: (x, y) => .5 * G(x, y, 48, 38, 26, 9), step: 3 });
        for (let i = 0; i < 6; i++) this.needle(62 + i * 5, 66 + i * 1.2 - i * i * .7, 60 + i * 2.5, 84 + i * 3, 2.4, 'b'); });
      this.add([nose], 'b'); this.seg(0, 48, 0, 72, t => 2.6 * t + .5); this.line(nose.slice(4, 16), 1.6);
      this.add([spline(sym([[0, 90], [36, 88], [47, 98], [48, 114], [44, 130], [24, 139], [0, 141]]))], 'b');
      const tx = [0, 13, 25, 35.5, 43]; for (const m of [1, -1]) for (let i = 0; i < 4; i++) for (const up of [1, 0]) { const a = tx[i] + .8, b = tx[i + 1] - .8, q = i * 1.4, t = up ? [[a + 1, 92 + q * .4], [b - 1, 92 + q * .5], [b, 104 + q * .2], [b - 1, 113 - q * .4], [a + 1, 114 - q * .4], [a, 104]] : [[a, 118 - q * .5], [b, 117.5 - q * .6], [b - .5, 128 - q], [b - 2, 136 - q * 1.6], [a + 2, 137 - q * 1.4], [a + .5, 128 - q]];
        this.add([spline(t, true, 3).map(p => [p[0] * m, p[1]])]); this.seg((b - 2) * m, up ? 95 : 121, (b - 2.4) * m, up ? 106 : 131, 1.3, 'b'); }
    }, r); }
    bone(x1, y1, x2, y2, w = 20) { const l = hypot(x2 - x1, y2 - y1); this.at(x1, y1, 1, () => {
      const k = w * .62, h = w * .34, e = (d) => [[k * 1.5, -h * 1.06], [k * .75, -k * 1.2], [-k * .3, -k * 1.15], [-k * .62, -k * .5], [-k * .12, 0], [-k * .55, k * .55], [-k * .2, k * 1.1], [k * .8, k * 1.12], [k * 1.6, h * 1.05]].map(q => [d ? l - q[0] : q[0], q[1]]);
      const a = e(0), b = e(1), p = spline([...a, [l * .5, h * .8], ...b.reverse(), [l * .5, -h * .85]], true, 5); this.line(p.concat([p[0]]), 6, 'b'); this.add([p], 'b'); this.line(p.concat([p[0], p[1]]), w * .09 + .9);
      this.engrave(p, { gap: w * .19, step: 5, light: (x, y) => .98 - (y / w + .35) * 1.15 - .35 * G(min(x, l - x), y, k * 1.6, 0, k * .7, w) + .16 * sin(x * .21 + y) });
      for (let i = 0; i < l / 38; i++) { const x = this.rnd(k * 2, l - k * 3); this.seg(x, this.rnd(-h, h) * .6, x + this.rnd(8, 22), this.rnd(-h, h) * .6, 1.2, 'b'); }
    }, atan2(y2 - y1, x2 - x1)); }
    vertebra(x, y, s) { this.at(x, y, s, () => { for (const m of [1, -1]) this.with((a, b) => [a * m, b], () => this.tube(spline([[8, -2], [20, -7], [31, 1]], false), t => 9 * (1 - t) + 4)); const p = spline(sym([[0, -17], [13, -18], [17, -13], [12, -2], [13, 9], [18, 14], [12, 19], [0, 17]])); this.shape(p, 2.6); this.engrave(p, { gap: 3.6, step: 3, a: PI / 2, light: (x, y) => .85 - x * .032 - .5 * G(x, y, 0, -2, 20, 5) }); this.line([[-6, 3], [0, 7], [6, 3]], 2, 'b'); }); }
    rose(x, y, r, rot = 0) { this.at(x, y, r / 50, () => {
      const petal = (a, d, w, h) => this.at(cos(a) * d, sin(a) * d, 1, () => { const p = spline([[-h * .55, 0], [-h * .3, -w * .42], [h * .18, -w * .56], [h * .48, -w * .3], [h * .42, -w * .06], [h * .54, w * .2], [h * .26, w * .54], [-h * .28, w * .44]]);
        this.line(p.concat([p[0]]), 4.5, 'b'); this.shape(p, 2.4); const n = 11; for (let i = 0; i < n; i++) { const t = -1 + 2 * (i + .5) / n, e = h * (.34 - .12 * t * t), sx = -h * .42; this.needle(e, t * w * .46, sx + (e - sx) * this.rnd(.12, .4), t * w * .27, w / n * .8); }
        this.line(spline([[h * .3, -w * .44], [h * .3, -w * .2], [h * .22, 0], [h * .32, w * .2], [h * .16, w * .44]], false), t => 2.6 * sin(PI * t) + .4, 'b'); }, a);
      for (let i = 0; i < 5; i++) petal(rot + i * TAU / 5, 30, 46, 42); for (let i = 0; i < 5; i++) petal(rot + .62 + i * TAU / 5, 20, 36, 34); for (let i = 0; i < 4; i++) petal(rot + .2 + i * TAU / 4, 11, 25, 25);
      this.dot(0, 0, 11, 'b'); this.arc(t => { const a = rot + t * 13, q = 1 + t * 11; return [cos(a) * q, sin(a) * q]; }, t => 1.4 + 1.8 * t, 50); }); }
    sprig(x, y, a, len, n = 3) { const p = this.curl(x, y, a, len, .5, 1); this.tube(p, t => 4.5 * (1 - t) + 1.2, 0); for (let i = 0; i < n; i++) { const q = p[round((.3 + .6 * i / n) * (p.length - 1))]; for (const s of [1, -1]) this.leaf(q[0], q[1], a + s * .8, len * .42, len * .2, -s * .5, { teeth: 5, lit: s }); } const e = p[p.length - 1]; this.leaf(e[0] - cos(a) * 6, e[1] - sin(a) * 6, a + .2, len * .5, len * .23, .3, { teeth: 5 }); }
    lily(x, y, s, r = 0) { this.at(x, y, s, () => { // side-on trumpet lily opening to +x
      for (const [a, l, w, t] of [[-1.25, 84, 22, -1.6], [1.25, 84, 22, 1.6], [-.55, 104, 28, -1.1], [.55, 104, 28, 1.1]]) this.leaf(4, 0, a * .55, l, w, t, { w: 2, lit: a < 0 ? -1 : 1 });
      for (let i = -2; i <= 2; i++) { const p = this.curl(20, 0, i * .17, 92 - abs(i) * 9, i * .42, 1); this.line(p, 5, 'b'); this.line(p, t => 1.6 + t * .6); const e = p[p.length - 1]; this.at(e[0], e[1], 1, () => { this.add([this.circle(0, 0, 1, 12).map(q => [q[0] * 3.4 + 1, q[1] * 7])]); }, i * .5); }
      this.leaf(0, 0, 0, 92, 32, .12, { w: 2 }); const c = spline([[-26, -5], [-6, -10], [16, -15], [22, 0], [16, 15], [-6, 10], [-26, 5]]); this.shape(c, 2); this.engrave(c, { gap: 4, step: 3, light: (x, y) => .8 - y * .045 }); }, r); }
    wing(s, x, y, r = 0) { this.at(x, y, s, () => { // bat wing spreading to +x, 300 wide
      const wrist = [128, -74], tips = [[306, -22], [262, 66], [186, 98], [104, 92]], root = [10, 46], edge = [];
      const all = [...tips, root]; edge.push([0, 0], ...spline([[0, 0], [52, -30], wrist], false, 8), ...spline([wrist, [226, -72], tips[0]], false, 8)); for (let i = 0; i < 4; i++) { const a = all[i], b = all[i + 1], m = [(a[0] + b[0]) / 2 + (wrist[0] - (a[0] + b[0]) / 2) * .34, (a[1] + b[1]) / 2 + (wrist[1] - (a[1] + b[1]) / 2) * .3]; for (let t = 0; t <= 1; t += .1) { const u = 1 - t; edge.push([u * u * a[0] + 2 * u * t * m[0] + t * t * b[0], u * u * a[1] + 2 * u * t * m[1] + t * t * b[1]]); } }
      this.line(edge.concat([edge[0]]), 6, 'b'); this.shape(edge, 2.6);
      const F = tips.map((q, i) => spline([wrist, [(wrist[0] + q[0]) / 2 + [16, 22, 12, -8][i], (wrist[1] + q[1]) / 2 - [22, 12, 4, 0][i]], q], false, 10)); F.push(spline([wrist, [60, -14], root], false, 10));
      for (let i = 0; i < 4; i++) for (let k = 1; k < 9; k++) { const m = k / 9, p = []; for (let j = 2; j <= 20; j++) { const a = F[i][j], b = F[i + 1][j], q = [a[0] + (b[0] - a[0]) * m, a[1] + (b[1] - a[1]) * m]; if (inside(edge, ...q)) p.push(q); } const sh = pow(abs(m - .42) * 2, 1.2); if (p.length > 3) this.line(p.slice(0, max(4, p.length * (.5 + .5 * sh) | 0)), t => (.6 + 3.1 * sh) * (1 - t * .8) + .3); }
      for (const f of F.slice(0, 4)) { this.line(f, t => 9 * (1 - t) + 3, 'b'); this.line(f, t => 5 * (1 - t) + 1.3); } const arm = spline([[0, 6], [54, -26], wrist], false, 8); this.tube(arm, t => 10 - t * 3); this.line(this.curl(wrist[0], wrist[1], -1.2, 26, 1.4), t => 6 * (1 - t) + .6); this.bead(...wrist, 5);
      for (let i = 1; i < 6; i++) this.needle(20 + i * 16, 50 - i * 12, 26 + i * 15, 24 - i * 13, 2.2); }, r); }
    bat(x, y, s, r = 0) { this.at(x, y, s, () => { for (const m of [1, -1]) this.with((a, b) => [a * m, b], () => this.wing(1, 14, 0)); const b = spline(sym([[0, -40], [7, -44], [15, -66], [20, -42], [18, -22], [24, 0], [22, 34], [12, 62], [5, 76], [0, 68]])); this.line(b.concat([b[0]]), 6, 'b'); this.shape(b, 2.4);
      for (let i = 0; i < 74; i++) { const a = this.rnd(-22, 22), q = this.rnd(-26, 64); if (inside(b, a, q) && inside(b, a * 1.1, q + 9)) this.needle(a, q, a * 1.12, q + 11, 2.6 - a * .045); } for (const m of [1, -1]) { this.add([spline([[m * 4, -31], [m * 9, -35], [m * 11, -30], [m * 7, -28]], true, 3)]); this.needle(m * 13, -46, m * 15, -60, 3); this.needle(m * 3, -19, m * 3.5, -11, 2.6); } this.seg(-5, -20, 5, -20, 1.6); }, r); }
    lathe(half, w = 2.4, gap = 4) { const p = sym(half), m = max(...half.map(q => q[0])); this.line(p.concat([p[0]]), 5, 'b'); this.shape(p, w); this.engrave(p, { a: PI / 2, gap, step: 4, light: x => .86 - pow(abs(x / m + .3), 1.3) * .75 }); for (let i = 1; i < half.length; i++) if (half[i][1] === half[i - 1][1]) this.seg(-max(half[i][0], half[i - 1][0]), half[i][1], max(half[i][0], half[i - 1][0]), half[i][1], w); }
    flame(x, y, s) { this.at(x, y, s, () => { const p = spline([[0, 4], [-8, -4], [-8, -16], [-1, -28], [2, -44], [7, -26], [10, -12], [7, 0]]); this.line(p.concat([p[0]]), 5, 'b'); this.add([p]); this.add([spline([[0, 0], [-3, -7], [1, -18], [4, -7]])], 'b'); for (let i = -4; i <= 4; i++) { const a = -PI / 2 + i * .4; this.needle(cos(a) * 34, -16 + sin(a) * 34, cos(a) * (i % 2 ? 46 : 58), -16 + sin(a) * (i % 2 ? 46 : 58), 2.4); } }); }
    candle(x, y, w, h) { const p = [[-w / 2, 0], [-w / 2, -h + 4], [-w * .3, -h - 2], [w * .1, -h + 3], [w / 2, -h - 3], [w / 2, 0]]; this.at(x, y, 1, () => { this.line(p.concat([p[0]]), 5, 'b'); this.shape(p, 2.2); this.engrave(p, { a: PI / 2, gap: 3.4, step: 5, light: x => .9 - (x / w + .5) * .95 }); for (const [a, l] of [[-.42, .55], [-.12, .32], [.2, .62], [.46, .4]]) this.ooze(a * w, -h + 2, h * l, w * .2); this.seg(0, -h, 1, -h - 8, 2); this.flame(0, -h - 7, w / 24); }); }
    lantern(x, y, s) { this.at(x, y, s, () => {
      for (const m of [1, -1]) this.with((a, b) => [a * m, b], () => { this.vine(16, -46, -.9, 74, 4.6, 5, 0); this.vine(20, 62, .7, 64, -4.6, 5, 0); this.needle(26, -40, 52, -92, 5); this.needle(22, 66, 46, 112, 5); });
      this.star(0, -104, 52, 13, 30); this.ring(0, -160, 7, 3); this.lathe([[0, -92], [5, -90], [6, -78], [14, -72], [14, -72], [10, -66], [20, -52], [34, -44], [34, -38], [0, -38]]);
      const g = sym([[0, -38], [30, -38], [36, 0], [22, 52], [0, 52]]); this.shape(g, 2.6); this.flame(0, 22, .8); for (const m of [1, -1]) for (const k of [.36, .72]) this.line([[30 * k * m, -38], [36 * k * m, 0], [22 * k * m, 52]], 2.4);
      this.line([[-36, 0], [0, 6], [36, 0]], 3); this.lathe([[0, 50], [26, 50], [26, 58], [14, 62], [18, 72], [8, 84], [10, 92], [0, 98]]); this.star(0, 108, 12, 10, 56); for (const m of [-26, -14, 14, 26]) { this.chain(m, 62, m, 88 + (abs(m) < 20 ? 16 : 0), 0, 1.7); this.bead(m, 94 + (abs(m) < 20 ? 16 : 0), 3.4); } }); }
    // jewelled cross; long gives the foot a blade
    cross(x, y, h, long = 1.5) { this.at(x, y, h / 200, () => {
      const F = long * 100; for (let i = 0; i < 4; i++) { const a = PI / 4 + i * PI / 2; this.at(0, 0, 1, () => { this.needle(8, 0, 58, 0, 5); for (const m of [1, -1]) { this.line(this.curl(14, 0, m * .5, 46, m * 4.6, 1), t => 3.2 * (1 - t) + 1); } }, a); }
      const arm = (l, a, foot) => this.at(0, 0, 1, () => { const p = foot ? [[5, -8], [l * .35, -5.5], [l * .5, -9], [l * .56, -5], [l, 0], [l * .56, 5], [l * .5, 9], [l * .35, 5.5], [5, 8]] : [[5, -8], [l * .55, -5], [l * .64, -11], [l * .7, -5], [l * .8, -13], [l * .9, -7], [l * 1.08, 0], [l * .9, 7], [l * .8, 13], [l * .7, 5], [l * .64, 11], [l * .55, 5], [5, 8]];
        this.line(p.concat([p[0]]), 6, 'b'); this.add([p]); this.line([[10, 1.5], [l * .5, 1.5]], 2.2, 'b'); this.engrave(p, { gap: 3.4, a: PI / 2, step: 1.5, light: (x, y) => y > .5 ? .5 : 0, tone: 'b' }); if (!foot) for (const m of [1, -1]) this.bead(l * .8, m * 17, 3.6); }, a);
      arm(66, 0); arm(66, PI); arm(78, -PI / 2); arm(F, PI / 2, 1); this.ring(0, 0, 25, 3); this.ring(0, 0, 30, 1.2); for (let i = 0; i < 16; i++) this.dot(cos(i * PI / 8) * 34, sin(i * PI / 8) * 34, 1.5); this.gem(0, 0, 9, 9); }); }
    web(S, spokes, rings) {
      const A = i => .02 + (PI / 2 - .04) * i / (spokes - 1); for (let i = 0; i < spokes; i++) { const e = i === 0 || i === spokes - 1, l = S * (e ? 1.25 : this.rnd(.84, 1.08)); this.needle(0, 0, cos(A(i)) * l, sin(A(i)) * l, 4.6); }
      for (let r = 1; r <= rings; r++) for (let i = 0; i < spokes - 1; i++) { if (r > rings - 2 && this.rnd() < .22) continue; const d = S * .92 * pow(r / rings, 1.25) * this.rnd(.97, 1.02), a = A(i), b = A(i + 1), c = (a + b) / 2, k = d * .8, f = t => { const u = 1 - t; return [u * u * cos(a) * d + 2 * u * t * cos(c) * k + t * t * cos(b) * d, u * u * sin(a) * d + 2 * u * t * sin(c) * k + t * t * sin(b) * d]; };
        this.arc(f, t => 1.3 + 3.2 * abs(t - .5), 10); if (r > 3) for (let j = 1; j < 6; j++) if (this.rnd() < .5) { const q = f(j / 6); this.dot(q[0], q[1] + 1.5, this.rnd(1.4, 2.8)); } } }
    spider(x, y, s) { this.at(x, y, s, () => {
      for (const m of [1, -1]) for (const [a, kx, ky, ex, ey] of [[-30, 34, -62, 26, -92], [-26, 50, -44, 66, -70], [-20, 48, -4, 68, 28], [-16, 34, 24, 34, 72]]) { const p = []; for (let i = 0; i <= 16; i++) { const t = i / 16, u = 1 - t; p.push([m * (u * u * 6 + 2 * u * t * kx * 1.25 + t * t * ex), u * u * a + 2 * u * t * ky + t * t * ey]); } this.line(p, 7, 'b'); this.line(p, t => 4.8 * (1 - t) + 1.2); for (let i = 2; i < 15; i += 2) this.needle(p[i][0], p[i][1], p[i][0] + m * 4, p[i][1] - 4, 1.2); }
      const b = this.circle(0, 0, 1, 36).map(q => [q[0] * 20, 8 + q[1] * 29]); this.shape(b, 2.4); this.engrave(b, { gap: 3.6, step: 3, bend: (u, v) => u * u * .008, light: (x, y) => .95 - hypot(x + 7, y) * .026 }); this.add([[[-7, -2], [7, -2], [1.5, 8], [7, 18], [-7, 18], [-1.5, 8]]], 'b'); const h = this.circle(0, -25, 11); this.shape(h, 2.2); this.engrave(h, { gap: 3, step: 2, light: x => .8 - x * .06 }); for (const m of [1, -1]) { this.dot(m * 4, -30, 2, 'b'); this.needle(m * 3, -34, m * 5, -43, 3); } }); }
    // one point between two shapes: sharp at both ends, with a cut groove
    blade(x, y, a, len, w, turn = 0, barbs = 0) { const p = this.curl(x, y, a, len, turn, 1.1), n = p.length - 1, f = t => w * pow(sin(PI * pow(t, .5)), 1.25) + .5; this.line(p, t => f(t) + 7, 'b');
      for (let i = 0; i < barbs; i++) { const j = round((.24 + .5 * i / barbs) * n), q = p[j], r = p[j + 1], h = atan2(r[1] - q[1], r[0] - q[0]), s = (i % 2 ? -1 : 1) * (Math.sign(turn) || 1); this.line(this.curl(q[0], q[1], h - s * .5, w * 2.6, s * 1.5, 1), t => w * .62 * (1 - t) + .4); }
      this.line(p, f); if (w > 9) this.line(this.off(p.slice(n * .12 | 0, n * .72 | 0), t => w * .1), t => w * .2 * sin(PI * t) + .2, 'b'); return p; }
    moth(x, y, s) { this.at(x, y, s, () => {
      for (const m of [1, -1]) this.with((a, b) => [a * m, b], () => {
        const hind = spline([[10, 6], [70, 2], [122, 30], [128, 72], [96, 112], [60, 118], [34, 84], [14, 44]]), fore = spline([[8, -18], [60, -62], [136, -104], [204, -112], [210, -92], [178, -40], [142, 6], [92, 26], [40, 20], [10, 10]]);
        const deco = (p, ox, oy, rings, eye, er) => { this.line(p.concat([p[0]]), 8, 'b'); this.shape(p, 3); const S = (k, dx = 0) => p.map(q => [ox + (q[0] - ox) * k + dx, oy + (q[1] - oy) * k]);
          const c = S(.95); for (let i = 0; i < c.length; i++) { const q = c[i], d = hypot(q[0] - ox, q[1] - oy); if (d > 60) this.needle(q[0], q[1], ox + (q[0] - ox) * (1 - 15 / d), oy + (q[1] - oy) * (1 - 15 / d), 4.6); }
          for (const [k, w] of rings) { const r = S(k); r.push(r[0]); this.line(r.map((q, i) => { const z = i % 4 < 2 ? 1.014 : .986; return [ox + (q[0] - ox) * z, oy + (q[1] - oy) * z]; }), w); }
          const inn = S(rings[rings.length - 1][0] - .05); this.engrave(inn, { a: atan2(eye[1] - oy, eye[0] - ox), gap: 5, step: 4, light: (x, y) => { const d = hypot(x - ox, y - oy); return .72 - d * .0032 + .2 * sin(d * .16); } });
          this.dot(...eye, er + 5, 'b'); this.ring(...eye, er, 3); this.ring(...eye, er * .62, 1.6); this.star(...eye, er * .8, er * .55); };
        deco(hind, 12, 20, [[.8, 2.6], [.68, 1.6]], [78, 60], 14); deco(fore, 10, -4, [[.86, 2.6], [.78, 1.4]], [122, -46], 17);
        const an = this.curl(6, -62, -.95, 92, 1.2, 1); this.line(an, 5, 'b'); this.line(an, t => 3 * (1 - t) + 1); for (let i = 3; i < an.length - 1; i += 1) { const l = 15 * sin(PI * i / an.length); this.needle(an[i][0], an[i][1], an[i][0] + l * .9, an[i][1] - l * .1, 1.8); this.needle(an[i][0], an[i][1], an[i][0] - l * .1, an[i][1] - l * .9, 1.8); } });
      const b = spline(sym([[0, 6], [18, 14], [21, 50], [16, 92], [6, 124], [0, 130]])); this.line(b.concat([b[0]]), 8, 'b'); this.shape(b, 2.6); for (let i = 0; i < 8; i++) { const y = 26 + i * 12.5, w = 17 - i * 1.7; this.line([[-w, y], [0, y + 5], [w, y]], t => 6.4 * sin(PI * t) + 1); }
      const h = spline(sym([[0, -72], [12, -66], [15, -52], [30, -40], [34, -14], [24, 10], [0, 16]])); this.line(h.concat([h[0]]), 8, 'b'); this.shape(h, 2.6); for (let i = 0; i < 46; i++) { const a = i / 46 * TAU, q = [cos(a) * 30, -16 + sin(a) * 28]; if (inside(h, q[0] * .9, q[1])) this.needle(q[0], q[1], q[0] * .62, -16 + (q[1] + 16) * .62, 3); } for (const m of [1, -1]) this.dot(m * 9, -60, 3.4); this.skull(0, -18, .19); }); }
    moon(x, y, r, ph) { const d = this.circle(x, y, r, 44), sh = q => ph * r * 1.05 + q * 0; this.dot(x, y, r + 5, 'b'); this.shape(d, 2.2); this.engrave(d, { gap: max(3, r * .1), step: 3, light: (a, b) => { const e = Math.sqrt(max(0, r * r - (b - y) ** 2)), k = (a - x) / (e || 1); return (abs(ph) > 1 ? 1 : ph >= 0 ? k > ph * 2 - 1 : k < ph * 2 + 1) ? .92 - .4 * G(a, b, x - r * .3, y + r * .25, r * .22) - .35 * G(a, b, x + r * .35, y - r * .3, r * .18) : .14; } }); }
    fern(x, y, a, len, turn) { const p = this.curl(x, y, a, len, turn, 1.3), n = p.length - 1; for (let i = n - 1; i > 2; i -= max(1, round(n / 24))) { const q = p[i], r = p[i + 1], h = atan2(r[1] - q[1], r[0] - q[0]), l = len * .2 * pow(1 - i / n, .75) + 5; for (const s of [1, -1]) this.leaf(q[0], q[1], h + s * 1.02, l, l * .3 + 2, -s * .55, { w: 1.3, lit: s }); } this.tube(p, t => 5 * (1 - t) + 1.4, 0); }
    raven(x, y, s, r = 0) { this.at(x, y, s, () => { // perched, facing +x, feet at 0,60
      for (const [a, l] of [[2.36, 120], [2.48, 126], [2.6, 116]]) this.leaf(-62, 34, a, l, 24, .1, { lit: 1 });
      for (const k of [-8, 14]) { this.tube([[k, 40], [k + 3, 52], [k, 62]], 6, .2); for (const d of [-12, 0, 13]) this.line(this.curl(k, 62, d < 0 ? PI - .3 : d ? .3 : .9, 15, d < 0 ? -1 : 1), t => 5 * (1 - t) + .6); }
      const b = spline([[62, -70], [48, -86], [26, -84], [10, -64], [-12, -38], [-46, -6], [-78, 34], [-70, 50], [-24, 52], [18, 44], [42, 14], [46, -22], [52, -46]]); this.line(b.concat([b[0]]), 8, 'b'); this.shape(b, 3); this.engrave(b, { a: 2.35, gap: 4.6, step: 4, light: (x, y) => .2 + .42 * G(x, y, 32, -8, 18, 34) + .5 * G(x, y, 34, -72, 18, 12) - .2 * G(x, y, 10, 40, 40, 14) });
      const k = spline([[56, -74], [78, -72], [98, -60], [108, -44], [90, -50], [58, -52], [52, -62]]); this.line(k.concat([k[0]]), 6, 'b'); this.shape(k, 2.4); this.engrave(k, { a: .35, gap: 3.4, step: 3, light: (x, y) => .95 - (y + 76) * .03 }); this.line([[56, -60], [80, -58], [104, -47]], 2.2, 'b'); this.dot(46, -68, 6.5, 'b'); this.ring(46, -68, 5, 2); this.dot(46, -68, 2.2);
      for (let i = 0; i < 11; i++) this.needle(44 - i * 1.6, -44 + i * 5, 48 - i * 3, -28 + i * 6.4, 4);
      for (let i = 6; i >= 0; i--) this.leaf(-2 - i * 3, -28 + i * 8, 2.42 - i * .035, 118 - i * 5, 22, -.12, { lit: -1 }); for (let i = 4; i >= 0; i--) this.leaf(12 - i * 4, -36 + i * 11, 2.3, 58, 20, .2, { lit: -1 }); for (let i = 3; i >= 0; i--) this.leaf(18 - i * 4, -38 + i * 12, 2.2, 32, 16, .3, { lit: -1 }); }, r); }
    feather(x, y, a, l) { this.leaf(x, y, a, l, l * .24, .5, { teeth: 4, w: 1.6 }); const p = this.curl(x, y, a + PI, l * .2, 0); this.line(p, 2.4); }
    // bare branch; w(t) tapers, twigs fork off both sides
    branch(p, w0, w1, twig = 1) { const n = p.length - 1; for (let i = 3; i < n - 1; i++) if (this.rnd() < .3 * twig) { const q = p[i], r = p[i + 1], h = atan2(r[1] - q[1], r[0] - q[0]), s = this.rnd() < .5 ? 1 : -1, w = w0 + (w1 - w0) * i / n; this.twig(q[0], q[1], h + s * this.rnd(.5, 1), this.rnd(46, 96) * twig, max(3.4, w * .42)); }
      this.line(p, t => w0 + (w1 - w0) * t + 6, 'b'); const f = t => w0 + (w1 - w0) * t + 1.8 * sin(t * 47) + 1.2 * sin(t * 91); this.line(p, f); for (let k = -3; k <= 3; k++) { const o = this.off(p, t => f(t) * k * .13); let i = this.rnd(0, 4) | 0; while (i < n - 3) { const l = this.rnd(3, 9) | 0, sh = k > 0 ? 1 : .55; this.line(o.slice(i, min(n, i + l + 1)), t => (w0 + (w1 - w0) * i / n) * .1 * sh * sin(PI * t) + .3, 'b'); i += l + (this.rnd(1, 4) | 0); } } }
    twig(x, y, a, l, w) { if (l < 11) return; const c = this.curl(x, y, a, l, this.rnd(-.6, .6), .6), e = c[c.length - 1], h = atan2(e[1] - c[c.length - 2][1], e[0] - c[c.length - 2][0]); this.twig(...e, h - this.rnd(.25, .6), l * this.rnd(.6, .8), w * .66); this.twig(...e, h + this.rnd(.25, .65), l * this.rnd(.5, .76), w * .62); if (l > 34) { const m = c[c.length >> 1]; this.twig(m[0], m[1], h + (this.rnd() < .5 ? .8 : -.8), l * .5, w * .5); } if (w > 3) this.line(c, t => w * (1 - t * .34) + 4, 'b'); this.line(c, t => w * (1 - t * .34)); }
    bow(x, y, s) { this.at(x, y, s, () => { for (const m of [1, -1]) this.with((a, b) => [a * m, b], () => {
      const tail = spline([[4, 6], [26, 34], [30, 70], [48, 104], [58, 92], [72, 96], [56, 60], [44, 26], [14, 0]]); this.line(tail.concat([tail[0]]), 7, 'b'); this.shape(tail, 2.4); this.engrave(tail, { a: 1.2, gap: 4.4, step: 4, light: (x, y) => .66 + .34 * sin(x * .13 + y * .02) - .5 * G(x, y, 10, 10, 18) });
      const loop = spline([[6, -6], [40, -34], [86, -42], [104, -14], [90, 18], [46, 16], [8, 8]]); this.line(loop.concat([loop[0]]), 7, 'b'); this.shape(loop, 2.6); this.engrave(loop, { gap: 4.4, step: 4, bend: (u, v) => sin(u * .05) * 5, light: (x, y) => .9 - .8 * G(x, y, 14, 0, 26, 18) - .55 * G(x, y, 68, -6, 26, 9) }); const hole = spline([[52, -8], [74, -18], [92, -10], [78, 4]]); this.shape(hole, 2); });
      const k = spline(sym([[0, -13], [12, -12], [15, 0], [11, 13], [0, 13]])); this.line(k.concat([k[0]]), 6, 'b'); this.shape(k, 2.4); this.engrave(k, { a: PI / 2, gap: 4, step: 3, light: x => .85 - x * .03 }); }); }
    get layers() { return this.L.map(([t, d]) => [t, d.join('')]); }
  }

  /* 1 — Ossuary: skull, bone lintel, spine columns, candles */
  function ossuary(W, H) {
    const p = new Pen(613), cx = W / 2, x0 = 72, top = 214, bot = H - 232;
    p.mirror(W, m => {
      // spine and ribs
      const n = round((bot - top) / 45), dy = (bot - top) / n;
      for (let i = 0; i < n; i++) { const y = top + dy * (i + .5), g = i % 8, L = [44, 66, 82, 88, 82, 62, 0, 0][g]; if (!L) continue;
        p.tube(spline([[x0 + 14, y - 6], [x0 + L * .7, y - 20], [x0 + L, y + 10], [x0 + L * .82, y + 40], [x0 + L * .5, y + 52]], false), t => 11 * (1 - t * .6) + 1.5, .34);
        p.tube(spline([[x0 - 14, y - 6], [x0 - L * .5, y - 14], [x0 - L * .66, y + 12], [x0 - L * .5, y + 36]], false), t => 9 * (1 - t * .6) + 1.5, .34); }
      for (let i = 0; i < n; i++) p.vertebra(x0, top + dy * (i + .5), 1.12);
      // hanging sinew
      for (const [x, l] of [[150, 90], [186, 52], [236, 118], [268, 44], [330, 70], [372, 34]]) p.ooze(x, 78, l * min(1, H / 1300), 6);
      // lintel bones
      p.bone(128, 40, 420, 62, 30); p.bone(108, 92, 452, 48, 34); p.bone(70, 32, 200, 118, 26); p.bone(34, 190, 60, 48, 28);
      p.skull(80, 112, .56, -.12);
      // foot: bones, skulls, candles
      p.bone(150, H - 62, 392, H - 46, 32); p.bone(210, H - 30, 470, H - 58, 28); p.bone(24, H - 196, 150, H - 60, 28); p.candle(58, H - 176, 34, 74); p.candle(108, H - 184, 26, 40);
      p.skull(84, H - 96, .7, .06); p.bone(120, H - 24, 300, H - 82, 24); p.skull(212, H - 62, .4, -.16);
      p.links(300, H - 78, cx, H - 82, 26, 7);
      for (const [x, l] of [[104, 0], [170, 0]]) p.needle(x, H - 18, x + 60, H - 12, 4);
    });
    // centre skull with crossed bones
    p.bone(cx - 190, 22, cx + 176, 176, 34); p.bone(cx + 190, 22, cx - 176, 176, 34);
    for (const [x, l] of [[-58, 74], [-30, 40], [36, 58], [62, 34]]) p.ooze(cx + x, 214, l, 6);
    p.skull(cx, 138, .9); p.star(cx, H - 56, 50, 34, 40); p.gem(cx, H - 56, 15, 20);
    return p.layers;
  }

  /* 2 — Vanitas: baroque leaf scrolls, roses, winged hourglass */
  function vanitas(W, H) {
    const p = new Pen(88), cx = W / 2, k = clamp(H / 1350, .8, 1.15);
    // stippled ground between two rules
    const o = [[30, 30], [W - 30, 30], [W - 30, H - 30], [30, H - 30]]; const inn = (x, y) => min(x, W - x, y, H - y);
    p.stipple(o, (x, y) => { const d = inn(x, y); return d < 104 ? .72 * (1 - d / 112) + .12 : 0; }, 8);
    const rule = (a, w) => { p.seg(a, a, W - a, a, w + 3, 'b'); p.seg(a, H - a, W - a, H - a, w + 3, 'b'); p.seg(a, a, a, H - a, w + 3, 'b'); p.seg(W - a, a, W - a, H - a, w + 3, 'b'); p.seg(a, a, W - a, a, w); p.seg(a, H - a, W - a, H - a, w); p.seg(a, a, a, H - a, w); p.seg(W - a, a, W - a, H - a, w); };
    rule(22, 5); rule(32, 1.8);
    p.mirror(W, () => {
      // sides
      const mid = H * .47; for (const s of [1, -1]) p.with((x, y) => [x, mid + (y - mid) * s], () => { p.acanthus(52, mid + 6, PI / 2 - .12, 330 * k, -4.4, 74); p.hair(66, mid + 60, .7, 130, 4.4, 2.6, 2); });
      p.rose(60, mid, 42, .3);
      // corners
      p.acanthus(60, 70, .1, 400, 4.6, 92); p.acanthus(64, 74, PI / 2 - .1, 330 * k, -4.6, 86); p.hair(120, 120, .8, 170, -4.4, 3, 2); p.rose(74, 78, 52, .1);
      p.acanthus(64, H - 74, -PI / 2 + .1, 300 * k, 4.6, 84); p.acanthus(cx - 130, H - 70, PI + .12, 380, 4.4, 92); p.hair(130, H - 130, -.8, 160, 4.4, 3, 2); p.rose(74, H - 78, 50, .5);
      // garland
      p.chain(cx - 300, 92, cx - 96, 108, 46, 3); p.chain(cx - 300, 92, cx - 96, 108, 74, 2.2); p.bead(cx - 300, 92, 7);
      p.sprig(cx - 150, H - 90, PI + .5, 110); p.sprig(cx - 90, H - 120, -PI / 2 - .7, 96); p.rose(cx - 104, H - 84, 50, .9);
      // hourglass wings
      for (let i = 6; i >= 0; i--) p.leaf(cx - 26, 122 + i * 5, PI + .46 - i * .19, 176 - i * 15, 30, .62, { lit: 1 }); for (let i = 4; i >= 0; i--) p.leaf(cx - 24, 116 + i * 6, PI + .34 - i * .22, 92 - i * 9, 24, .5, { lit: 1 });
    });
    p.rose(cx, H - 96, 74, .2);
    p.at(cx, 134, 1, () => { p.star(0, -78, 26, 14, 20); const g = spline(sym([[0, -56], [30, -56], [32, -34], [5, 0], [32, 34], [30, 56], [0, 56]])); p.shape(g, 3); const sand = spline(sym([[0, 24], [20, 44], [24, 53], [0, 53]])); p.add([sand]); p.add([spline(sym([[0, -26], [22, -26], [14, -12], [0, -2]]))]); p.seg(0, 0, 0, 30, 2);
      p.lathe([[0, -70], [38, -70], [40, -62], [34, -56], [0, -56]]); p.lathe([[0, 56], [34, 56], [40, 62], [38, 70], [0, 70]]); for (const m of [1, -1]) p.tube([[m * 37, -58], [m * 37, 0], [m * 37, 58]], 5, .3); p.star(0, 84, 14, 18, 54); p.bead(0, 142, 4); });
    return p.layers;
  }

  /* 3 — Belladonna: heart locket, lilies, hairline tendrils */
  function belladonna(W, H) {
    const p = new Pen(31), cx = W / 2, a = 34;
    for (const [q, w] of [[a, 4], [a + 11, 1.6]]) { p.seg(q, q, W - q, q, w); p.seg(q, H - q, W - q, H - q, w); p.seg(q, q, q, H - q, w); p.seg(W - q, q, W - q, H - q, w); }
    for (let x = a + 40; x < W - a - 30; x += 22) for (const y of [a + 22, H - a - 22]) p.dot(x, y, 1.9); for (let y = a + 40; y < H - a - 30; y += 22) for (const x of [a + 22, W - a - 22]) p.dot(x, y, 1.9);
    // small corners
    const corner = () => { for (const [b, t] of [[.12, 4.6], [PI / 2 - .12, -4.6]]) { p.vine(16, 16, b, 230, t, 6, 1, 1); p.hair(30, 30, b * .6 + .32, 150, t, 2.8, 2); } p.star(8, 8, 44, 44); p.gem(8, 8, 11, 11); };
    p.at(W - a - 6, H - a - 6, 1, corner, PI); p.at(a + 6, a + 6, 1, corner);
    // lily sprays, opposite corners
    const spray = () => {
      for (const [b, l, t] of [[.16, 560, 2.2], [.5, 470, -2.6], [1.0, 480, 2.4], [1.4, 600, -2.2], [.78, 330, 3.4], [.3, 380, 4.2], [1.25, 380, -4.2]]) p.hair(4, 4, b, l, t, 3.4, 3);
      const L = [[.34, 300, .5, .95], [1.2, 330, -.5, .95], [.78, 190, .15, 1.15], [.1, 420, .35, .7], [1.45, 450, -.35, .72]];
      for (const [b, l, t, s] of L) { const c = p.curl(0, 0, b, l, t, 1), n = c.length - 1, e = c[n], f = c[n - 1]; p.tube(c, q => 7 * (1 - q * .5), .25); for (const [i, m] of [[.3, 1], [.5, -1], [.68, 1]]) { const q = c[round(i * n)]; p.leaf(q[0], q[1], b + m * .7, 74 * s, 20 * s, -m * .9, { lit: m }); } p.lily(e[0] + 18 * cos(b), e[1] + 18 * sin(b), s, atan2(e[1] - f[1], e[0] - f[0])); }
      p.rose(8, 8, 56, .4); };
    p.at(W - a - 24, a + 24, 1, () => p.with((x, y) => [-x, y], spray)); p.at(a + 24, H - a - 24, 1, () => p.with((x, y) => [x, -y], spray));
    // locket
    p.at(cx, 148, 1, () => {
      for (const m of [1, -1]) p.with((x, y) => [x * m, y], () => { p.vine(20, -84, -.1, 210, 4.6, 6, 1, 1); p.hair(60, -30, -.6, 150, 4.6, 3, 3); p.hair(58, 20, .5, 140, -4.8, 3, 3); p.hair(22, 74, .9, 110, -5, 2.8, 2); p.chain(0, 112, 84, 20, 26, 2.2); });
      const h = k => spline(sym([[0, -34], [14, -58], [44, -66], [68, -42], [64, -6], [36, 34], [0, 70]]).map(q => [q[0] * k, q[1] * k])); p.add([h(1.22)], 'b'); p.add([h(1.16), h(1.04)]); for (let i = 0, q = h(1.1); i < q.length; i += 3) p.dot(...q[i], 2, 'b'); p.shape(h(.9), 2.4);
      p.engrave(h(.86), { gap: 4.4, a: .5, bend: (u, v) => u * u * .003, light: (x, y) => .92 - hypot(x + 26, y + 26) * .0092 - .7 * G(x, y, 0, 4, 20, 26) }); p.add([p.circle(0, -8, 11)], 'b'); p.add([[[-6, -4], [6, -4], [13, 30], [-13, 30]]], 'b'); p.ring(0, -8, 12.5, 2);
      p.star(0, -96, 40, 20, 30); p.star(0, 100, 18, 12, 46); p.gem(0, 164, 10, 15); });
    p.star(cx, H - a - 4, 30, 90, 26, .1); p.gem(cx, H - a - 4, 12, 12);
    return p.layers;
  }

  /* 4 — Nocturne: bat-winged moon, blade crosses, ruined skyline */
  function nocturne(W, H) {
    const p = new Pen(1897), cx = W / 2;
    // sky: moon with wings
    p.mirror(W, () => { p.vine(cx - 60, 60, PI + .35, 300, -4.2, 6, 2, .8); p.wing(1.06, cx + 34, 118, -.04); p.chain(cx - 330, 96, cx - 60, 170, 60, 2.4); });
    p.mirror(W, () => { p.vine(60, 40, .1, 250, 4.4, 7, 2, .8); p.vine(48, 60, 1.5, 230, -4.4, 6.5, 2, .8); p.star(46, 44, 60, 60); p.gem(46, 44, 14, 14);
      const y = 318, Y = min(H * .66, H - 420); p.chain(46, 80, 86, y - 104, 26, 2.4); p.with((a, b) => [86 + (a - 86) * .8, b], () => p.cross(86, y, 230, max(1.2, (Y - y) / 115))); p.drip(40, y + 60, H * .16); p.drip(132, y + 60, H * .1); p.vine(92, y + 70, .9, 110, 4.6, 5, 1, .8); });
    p.at(cx, 122, 1, () => { for (let i = 0; i < 24; i++) { const a = i * PI / 12; p.needle(cos(a) * 74, sin(a) * 74, cos(a) * (i % 2 ? 92 : 112), sin(a) * (i % 2 ? 92 : 112), 5); } const d = p.circle(0, 0, 72, 60); p.shape(d, 3);
      p.engrave(d, { gap: 4.4, step: 4, bend: (u, v) => v * u * u * -.00006, light: (x, y) => { const q = hypot(x - 30, y + 8); return (q > 60 ? 1 : .2) - .42 * G(x, y, -46, 20, 13) - .4 * G(x, y, -50, -22, 9) - .35 * G(x, y, -16, 58, 12); } }); p.star(24, 0, 34, 20, 40); });
    p.bat(cx - 210, 330, .3, -.2); p.bat(cx + 250, 292, .22, .25); p.bat(cx + 170, 372, .15, -.1);
    // skyline
    const tower = (x, w, y, base, cap) => { const r = [[x - w / 2, base], [x - w / 2, y], [x + w / 2, y], [x + w / 2, base]]; p.shape(r, 2.4); p.engrave(r, { a: PI / 2, gap: 4, step: 9, light: a => .62 - (a - x) / w * .95 });
      for (let q = y + 14; q < base; q += 15) for (let k = 0; k < w / 16; k++) if (p.rnd() < .5) p.seg(x - w / 2 + p.rnd(2, w - 12), q, x - w / 2 + p.rnd(10, w - 2), q, 1.6, 'b');
      const c = [[x - w * .64, y + 3], [x - w * .1, y - cap * .72], [x, y - cap], [x + w * .1, y - cap * .72], [x + w * .64, y + 3]]; p.shape(c, 2.4); p.engrave(c, { gap: 5, step: 4, light: (a, b) => .8 - (a - x) / w * 1.1 }); p.seg(x, y - cap - 26, x, y - cap + 4, 2.6); p.seg(x - 7, y - cap - 17, x + 7, y - cap - 17, 2.4);
      for (const m of [-1, 1]) p.needle(x + m * w * .55, y, x + m * w * .55, y - cap * .34, 5); if (w > 26) for (let q = y + 20; q < base - 44; q += 62) { const v = min(9, w * .16), z = [[x - v, q + 32], [x - v, q + 10], [x, q - 4], [x + v, q + 10], [x + v, q + 32]]; p.line(z.concat([z[0]]), 5, 'b'); p.add([z]); p.seg(x, q, x, q + 32, 1.8, 'b'); } };
    const tree = (x, y, a, l, w) => { if (l < 9) return; const c = p.curl(x, y, a, l, p.rnd(-.35, .35), .5), e = c[c.length - 1]; tree(...e, a - p.rnd(.2, .6), l * p.rnd(.68, .82), w * .66); tree(...e, a + p.rnd(.2, .6), l * p.rnd(.64, .8), w * .64); if (l > 24) p.line(c, t => w * (1 - t * .32) + 4, 'b'); p.line(c, t => w * (1 - t * .32)); };
    const B = H - 60;
    p.mirror(W, m => {
      for (const [x, w, y, c] of m > 0 ? [[250, 34, 150, 74], [214, 28, 200, 60], [170, 44, 252, 104], [54, 40, 214, 96], [118, 62, 318, 142], [86, 26, 170, 58], [150, 26, 160, 54], [290, 26, 104, 50]] : [[64, 44, 190, 92], [232, 30, 120, 62]]) tower(x, w, B - y, B, c);
      if (m < 0) tree(150, B + 6, -1.62, 78, 17);
    });
    // ground, graves, fence
    const g = [[24, H - 24], [24, B - 4]]; for (let x = 24; x <= W - 24; x += 24) g.push([x, B - 6 + sin(x / 90) * 7 + p.rnd(-3, 3)]); g.push([W - 24, H - 24]); p.shape(g, 3); p.engrave(g, { gap: 5, step: 7, bend: u => sin(u / 90) * 5, light: (x, y) => .68 - (y - B) * .013 + .28 * sin(x * .12 + y) });
    for (let x = 372; x < 724; x += 22) { p.seg(x, B - 56, x, B, 4.4, 'b'); p.seg(x, B - 56, x, B, 2.4); p.star(x, B - 62, 12, 6, 7); } for (const y of [B - 42, B - 10]) p.seg(362, y, 726, y, 2.6);
    for (const [x, s, r, c] of [[340, 1, -.06, 0], [430, .86, .08, 1], [560, 1.12, -.04, 0], [664, .9, .1, 1], [742, 1, -.08, 0], [780, .7, .1, 0]]) p.at(x, B + 10, s, () => { if (c) { p.tube([[0, 0], [0, -40], [0, -78]], 9); p.tube([[-22, -56], [0, -56], [22, -56]], 9); } else { const q = [[-24, 0], [-24, -48], ...p.circle(0, -48, 24, 24).slice(12), [24, -48], [24, 0]]; p.shape(q, 2.6); p.engrave(q, { a: PI / 2, gap: 4, step: 4, light: x => .8 - (x + 24) / 48 * .8 }); p.add([[[-13, -14], [-13, -44], [13, -44], [13, -14]]], 'b'); p.star(0, -32, 14, 9, 16); } for (let i = -4; i < 5; i++) p.needle(i * 7, 4, i * 8 + p.rnd(-4, 4), -p.rnd(8, 18), 2.6); }, r);
    for (const [q, w] of [[20, 4]]) { p.seg(q, H * .62, q, H - q, w); p.seg(W - q, H * .62, W - q, H - q, w); p.seg(q, H - q, W - q, H - q, w); }
    return p.layers;
  }

  /* 5 — Briar: twisted thorn columns with roses */
  function briar(W, H) {
    const p = new Pen(77), m = 58, cx = W / 2;
    p.mirror(W, () => {
      const y0 = 130, y1 = H - 130, turns = max(2, round((y1 - y0) / 170)), amp = 20, f = ph => t => [m + sin(t * turns * PI + ph) * amp, y0 + (y1 - y0) * t], w = t => 7 + 3 * sin(t * 40);
      for (let k = 0; k < turns; k++) for (const ph of [0, PI]) { // weave: alternate which strand passes over
        const g = f((ph + (k % 2) * PI) % TAU), A = max(0, (k - .14) / turns), Z = min(1, (k + 1.14) / turns), pts = []; for (let i = 0; i <= 26; i++) pts.push(g(A + (Z - A) * i / 26));
        for (const o of [.2, .5, .78]) { const q = pts[round(o * 26)], s = Math.sign(q[0] - m) || 1; p.line(p.curl(q[0], q[1], s > 0 ? -.75 : PI + .75, 27, 0), t => 12 * (1 - t) + 3, 'b'); p.line(p.curl(q[0], q[1], s > 0 ? -.75 : PI + .75, 26, .3 * s), t => 8 * (1 - t) + .4); }
        p.tube(pts, w, .34); for (let i = 3; i < 25; i += 4) p.needle(pts[i][0] - 2, pts[i][1], pts[i][0] - 1, pts[i][1] + 13, 1.8, 'b'); }
      for (let k = 1; k < turns; k++) { const y = y0 + (y1 - y0) * k / turns; if (k % 2) { p.leaf(m + 6, y, -.5, 50, 21, .7, { lit: -1 }); p.leaf(m + 6, y, .6, 44, 19, -.7); p.leaf(m - 6, y, PI + .4, 38, 17, .7); p.star(m, y, 30, 20); } else { p.leaf(m + 10, y + 8, .7, 56, 23, -.6); p.leaf(m - 8, y - 8, PI + .8, 40, 18, .5); p.rose(m, y, 27, k); } }
      for (const [cy, s] of [[m, 1], [H - m, -1]]) p.with((x, y) => [x, cy + (y - cy) * s], () => { p.vine(m + 20, cy + 4, .06, 320, 4, 8.5, 2, 1); p.vine(m + 8, cy + 24, 1.3, 230, -4.4, 7, 2, 1); p.hair(m + 40, cy + 40, .78, 190, 4.2, 3, 3); for (const [a, l] of [[.3, 84], [1.3, 84], [.8, 98], [-.6, 60], [2.2, 60]]) p.leaf(m, cy, a, l, l * .4, .4, { teeth: 4 }); p.rose(m, cy, 54, .2); });
      p.vine(cx - 18, 78, PI - .1, 340, -4, 8.5, 2, 1); p.vine(cx - 16, 58, PI + .5, 190, 3.8, 6.5, 1, 1); p.vine(cx - 14, 104, PI - .75, 170, 4.4, 6, 1, 1); p.chain(cx - 160, 100, cx, 146, 60, 2.8); p.chain(cx - 110, 116, cx, 160, 66, 2.2); p.needle(cx, 74, cx - 104, 28, 8); p.needle(cx, 74, cx - 64, 12, 6);
      p.vine(cx - 20, H - 52, PI + .12, 270, 4.2, 6.5, 2, 1); p.vine(cx - 14, H - 66, PI + .8, 130, -4.6, 5, 1, 1);
    });
    p.star(cx, 78, 76, 62, 100, .18); p.gem(cx, 80, 24, 32); p.star(cx, 204, 24, 13, 28); p.gem(cx, 254, 15, 23); p.drip(cx, 290, 90); p.rose(cx, H - 60, 44, .5);
    return p.layers;
  }

  /* 6 — Reliquary: one-sided, hung with lanterns, jewels, chains and wax */
  function reliquary(W, H) {
    const p = new Pen(4242), X = W - 118, J = W * .29;
    p.tube(p.path(t => [40 + t * (W - 100), 118 + sin(t * 9) * 16], 120), t => 5 + 3 * pow(sin(t * 16), 2));
    for (const [x, l] of [[62, 330], [104, 210], [196, 470], [J + 178, 250], [560, 170], [W * .6, 120]]) { p.drip(x, 146, l * min(1, H / 1350)); p.star(x, 124, 36, 14, 28); }
    p.chain(J + 150, 226, W * .66, 150, 170); p.chain(J + 150, 226, W * .76, 160, 130, 2.2); p.links(J - 150, 226, 60, 130, 50, 5);
    for (const [x, a, l, k] of [[70, -.5, 210, -4.4], [150, .5, 160, 4.2], [240, -2.7, 200, 4], [430, -.55, 200, -4.6], [520, .4, 210, 4.4], [600, -2.5, 180, 4.4], [690, -.7, 180, -4.4], [330, -.9, 130, 4.6]]) { p.vine(x, 118 + sin(x / (W - 100) * 9) * 14, a, l, k, 6.5, 2, .8); p.hair(x, 118, -a, l * .7, -k, 2.2, 2); }
    p.at(J, 240, 1.08, () => { p.star(0, -96, 78, 32, 60); for (let i = -7; i <= 7; i++) { const a = -PI / 2 + i * .2, r = i % 2 ? 104 : 80; p.needle(cos(a) * 40, sin(a) * 56, cos(a) * r, sin(a) * (r + 12), 6); }
      for (const s of [1, -1]) p.with((a, b) => [a * s, b], () => { p.vine(32, -14, -.35, 140, 4.4, 6.5, 2, .8); p.vine(30, 22, .5, 120, -4.2, 5.5, 1, .8); p.needle(26, 32, 128, 96, 6); p.needle(34, 0, 150, -6, 6); p.chain(112, -4, 0, 62, 62, 2.4); p.chain(60, 54, 24, 66, 60, 2.2); p.chain(128, 92, 40, 60, 40, 1.8); });
      p.gem(0, 0, 32, 48); p.star(0, 82, 22, 15, 44); for (let i = 0; i < 7; i++) p.dot(0, 126 + i * 9, 2.4); p.gem(0, 212, 12, 19); });
    p.star(W * .5, 118, 74, 28, 90); p.gem(W * .5, 118, 9, 12);
    const bot = H - 230, C = X + 34, wob = y => C + sin((y - 230) / (bot - 260) * 13) * 13; const st = []; for (let y = 210; y < bot - 70; y += 8) st.push([wob(y), y]); p.tube(st, t => 6 + 3 * pow(sin(t * 20), 2));
    for (let y = 292, s = 1; y < bot - 110; y += 98, s = -s) { const x = wob(y); p.vine(x, y + 8, s > 0 ? .7 : PI - .7, s > 0 ? 105 : 190, s > 0 ? 4.8 : -4.4, 6, s > 0 ? 1 : 2, .9); p.vine(x, y - 6, s > 0 ? PI + .5 : -.6, s > 0 ? 130 : 95, s > 0 ? 4.6 : -4.8, 5, 1, .9); p.star(x, y, 38, 19); p.bead(x, y, 6); }
    p.at(X, 150, 1, () => { for (const s of [1, -1]) p.with((x, y) => [x * s, y], () => { p.vine(10, 6, -.5, 235, s > 0 ? -5 : -4.6, 8.5, 2, 1); p.vine(12, 26, .35, 180, 4.6, 7, 2, 1); p.vine(8, -26, -1.2, 130, 4.4, 5.5, 1, 1); p.needle(8, -30, 66, -112, 6); p.needle(8, -30, 30, -132, 5); p.chain(74, 34, 0, 64, 44); }); p.star(0, -14, 128, 62, 112); p.skull(0, -8, .42); p.gem(0, 122, 12, 18); });
    p.cross(C, bot - 10, 250, 1.75);
    const e = 230 + (bot - 230) * .56, I = X - 104; p.links(I, 240, I, e - 178, 0, 6); p.lantern(I, e, 1.08); p.drip(I - 30, e + 128, 130); p.drip(I + 30, e + 128, 90); p.drip(X + 92, 300, 250); p.cross(X + 88, 590, 84, 1.3);
    return p.layers;
  }

  /* 7 — Cathedral: carved arch, tracery, pinnacles */
  function cathedral(W, H) {
    const p = new Pen(9), cx = W / 2, L = 92, top = 112, spring = top + min(H * .42, 530), hw = cx - L, rise = spring - top, R = (hw * hw + rise * rise) / (2 * hw);
    const arch = (i, n = 70) => { const r = R - i, A = Math.acos((R - hw) / r), o = []; for (let k = 0; k <= n; k++) o.push([L + R - r * cos(A * k / n), spring - r * sin(A * k / n)]); return o; };
    p.mirror(W, () => {
      const wall = [[24, 24], [cx + 1, 24], ...arch(-14).reverse(), [L - 14, H - 96], [24, H - 96]]; p.add([wall], 'b'); // masonry
      p.engrave(wall, { gap: 7, step: 6, light: (x, y) => .1 + .24 * G(x, y, 24, 24, 260, 420) + .1 * sin(x * .09) * sin(y * .13) });
      for (const [i, w] of [[-10, 3], [0, 8], [14, 3], [27, 5]]) { p.line(arch(i), w + 4, 'b'); p.line(arch(i), w); p.seg(L + i, spring, L + i, H - 96, w + 4, 'b'); p.seg(L + i, spring - 1, L + i, H - 96, w); }
      const a = arch(7), b = arch(20); for (let k = 1; k < 70; k += 2) { p.seg(...a[k], ...arch(12)[k], 1.8); p.bead(...b[k], 2.6); } for (let y = spring + 10; y < H - 100; y += 13) p.bead(L + 20, y, 2.6);
      const o = arch(-6); for (let i = 6; i < 66; i += 7) { const q = o[i], r = o[i + 1], h = atan2(r[1] - q[1], r[0] - q[0]); p.leaf(q[0], q[1], h - 1.1, 38, 20, 1.6, { lit: 1 }); p.leaf(q[0], q[1], h - .5, 26, 13, 1.2); }
      const foil = (x, y, r) => { p.dot(x, y, r + 4, 'b'); p.ring(x, y, r, 5); p.ring(x, y, r * .86, 1.8); for (let i = 0; i < 24; i++) if (r > 30) p.dot(x + cos(i * PI / 12) * r * .93, y + sin(i * PI / 12) * r * .93, 1.4); for (let i = 0; i < 4; i++) { const b = PI / 4 + i * PI / 2, X = x + cos(b) * r * .42, Y = y + sin(b) * r * .42; p.ring(X, Y, r * .34, 3); if (r > 30) { p.ring(X, Y, r * .22, 1.4); p.star(X, Y, r * .17, r * .17, r * .17, .3); } } p.star(x, y, r * .78, r * .78); if (r > 30) p.rose(x, y, r * .22); };
      foil(116, 114, 70); foil(240, 82, 37); foil(80, 232, 32); foil(312, 66, 21); foil(66, 298, 18); foil(360, 58, 13); foil(398, 50, 9); p.leaf(62, 330, 1.45, 70, 26, .4); p.leaf(424, 46, -.02, 50, 14, .2);
      for (const [q, w] of [[24, 6], [36, 2]]) { p.seg(q, q, cx, q, w); p.seg(q, q, q, H - 96, w); }
      const n = max(1, round((H - 96 - spring) / 190)), h = (H - 96 - spring) / n;
      for (let i = 0; i < n; i++) { const y = spring + i * h, x = 58, z = y + h - 14, s = [[x - 15, z], [x - 15, y + 54], ...p.path(t => [x - 15 * (1 - t * t), y + 54 - 42 * t], 10), ...p.path(t => [x + 15 * (1 - (1 - t) * (1 - t)), y + 12 + 42 * t], 10), [x + 15, z]]; p.shape(s, 3.2); p.engrave(s, { a: PI / 2, gap: 4, step: 6, light: (a, b) => .56 - (a - x) * .03 - .4 * G(a, b, x, y + 90, 10, 60) });
        p.star(x, y + 56, 24, 10); p.seg(x, y + 74, x, z - 30, 2); p.star(x, z - 24, 18, 9, 16); p.seg(30, y, L + 4, y, 9, 'b'); p.seg(30, y, L + 4, y, 4.5); p.seg(34, y + 6, L, y + 6, 1.6); }
      // capital
      p.at(L + 12, spring, 1, () => { for (const q of [-1, -.5, 0, .5, 1]) p.leaf(q * 14, 14, -PI / 2 + q * .7, 40, 15, q * 1.3); p.tube([[-34, -24], [0, -24], [34, -24]], 8, .3); p.tube([[-28, 16], [0, 16], [28, 16]], 6, .3); });
      const pl = [[20, H - 98], [L + 48, H - 98], [L + 40, H - 80], [L + 40, H - 24], [20, H - 24]]; p.shape(pl, 4); p.engrave(pl, { gap: 5, step: 6, light: (x, y) => .55 - (y - H + 98) * .006 }); p.add([[[34, H - 78], [L + 28, H - 78], [L + 28, H - 36], [34, H - 36]]], 'b'); p.seg(34, H - 78, L + 28, H - 78, 2.4); p.star(76, H - 57, 20, 38); p.gem(76, H - 57, 7, 7);
      p.seg(L + 40, H - 28, cx, H - 28, 6); p.seg(L + 40, H - 39, cx, H - 39, 2); p.vine(L + 40, H - 46, -.3, 230, -4.4, 7, 2, 1); p.vine(cx - 30, H - 40, PI + .24, 220, 4.4, 6.5, 2, 1); p.hair(L + 44, H - 60, -.8, 150, 4.4, 2.8, 3);
    });
    p.star(cx, top - 26, 80, 40, 62); p.dot(cx, top - 26, 29, 'b'); p.ring(cx, top - 26, 26, 4); p.rose(cx, top - 26, 22); p.star(cx, top + 74, 30, 19, 72); p.gem(cx, top + 74, 8, 12); p.star(cx, H - 36, 54, 44, 24); p.skull(cx, H - 60, .34);
    return p.layers;
  }

  /* 8 — Widow: dewed webs in every corner, thorn scrolls, spider */
  function widow(W, H) {
    const p = new Pen(1331), m = 34;
    p.mirror(W, f => { for (const s of [1, -1]) p.with((x, y) => [x, s > 0 ? y : H - y], () => {
      const big = f * s > 0, S = min(W, H) * (big ? .4 : .28);
      // interlaced thorn scrolls running out of the webs
      const e = H * .5 - 96, x0 = m + S * 1.06, w = (W / 2 - 50 - x0); for (const ph of [0, PI]) { if (w > 90) p.tube(p.path(t => [x0 - 20 + w * t, m + 22 + sin(t * 9.4 + ph) * 15 * (1 - t * .5)], 40), t => 8 * sin(PI * min(1, t + .16)) * (1 - t * .5) + 1, .3); p.tube(p.path(t => [m + 22 + sin(t * 9.4 + ph) * 15 * (1 - t * .5), m + S * 1.06 - 20 + (e - S) * t], 40), t => 8 * sin(PI * min(1, t + .16)) * (1 - t * .5) + 1, .3); }
      for (const t of [.2, .54, .86]) { if (w > 90) p.vine(x0 + w * t, m + 26, .5, 78, 4.8, 5, 1, 0); p.vine(m + 26, m + S * 1.06 + (e - S) * t, 1.1, 78, -4.8, 5, 1, 0); if (w > 90) p.leaf(x0 + w * t, m + 20, -.5, 34, 13, .8); p.leaf(m + 20, m + S * 1.06 + (e - S) * t, 2.1, 30, 12, -.8); }
      p.at(m - 4, m - 4, 1, () => p.web(S, big ? 9 : 7, big ? 11 : 8));
      if (big) for (const [x, l] of [[96, 190], [170, 120], [40, 250], [236, 70]]) p.drip(m + x, m + 70, l); }); });
    for (const [q, w] of [[m - 8, 5], [m + 3, 1.8]]) { p.seg(q, q, W - q, q, w); p.seg(q, q, q, H - q, w); p.seg(W - q, q, W - q, H - q, w); p.seg(q, H - q, W - q, H - q, w); }
    for (const y of [m + 14, H - m - 14]) { p.star(W / 2, y, 36, 92, 36, .1); p.gem(W / 2, y, 13, 16); } for (const x of [m + 14, W - m - 14]) { p.star(x, H / 2, 98, 38, 98, .1); p.gem(x, H / 2, 13, 18); }
    const sx = W * .72, sy = m + min(270, H * .2); p.seg(sx, m, sx, sy - 34, 2.2); p.spider(sx, sy, 1.3); p.spider(W * .9, H - m - min(W, H) * .13, .5);
    return p.layers;
  }

  /* 9 — Luna: death's-head moth, moon phases, ferns and stars */
  function luna(W, H) {
    const p = new Pen(270), cx = W / 2, a = 30;
    p.mirror(W, () => {
      p.seg(a, 330, a, H - a, 4); p.seg(a + 11, 350, a + 11, H - a - 11, 1.6); p.seg(a, H - a, cx, H - a, 4); p.seg(a + 11, H - a - 11, cx, H - a - 11, 1.6);
      p.arc(t => { const u = 1 - t; return [u * u * a + 2 * u * t * a + t * t * 200, u * u * 330 + 2 * u * t * a + t * t * a]; }, 4, 30); p.arc(t => { const u = 1 - t; return [u * u * (a + 11) + 2 * u * t * (a + 11) + t * t * 212, u * u * 350 + 2 * u * t * (a + 11) + t * t * (a + 11)]; }, 1.6, 30); p.seg(200, a, cx, a, 4); p.seg(212, a + 11, cx, a + 11, 1.6);
      for (const [x, y, r, f] of [[cx - 268, 112, 38, .28], [cx - 362, 162, 31, .55], [cx - 434, 232, 25, .8]]) p.moon(x, y, r, f);
      p.star(cx - 316, 86, 20, 13); p.star(cx - 408, 132, 16, 10); p.star(44, 44, 40, 40); p.gem(44, 44, 9, 9); p.star(80, 312, 26, 14, 40); p.drip(80, 356, 80); p.star(112, 330, 12, 8); p.drip(112, 344, 46);
      // constellations down the sides
      const y0 = 470, y1 = H * .62; if (y1 - y0 > 90) { const c = [[76, 0], [104, .2], [70, .42], [96, .66], [66, 1]].map(q => [q[0], y0 + (y1 - y0) * q[1]]); for (let i = 1; i < 5; i++) for (let j = 1; j < 9; j++) { const t = j / 9; p.dot(c[i - 1][0] + (c[i][0] - c[i - 1][0]) * t, c[i - 1][1] + (c[i][1] - c[i - 1][1]) * t, 1.2); } c.forEach((q, i) => p.star(q[0], q[1], i % 2 ? 15 : 22, i % 2 ? 11 : 15)); }
      for (let i = 0; i < 26; i++) { const x = p.rnd(56, 150), y = p.rnd(400, H * .66); if (p.rnd() < .25) p.star(x, y, 8, 6); else p.dot(x, y, p.rnd(.8, 1.8)); }
      // ferns from the lower corners
      p.fern(66, H - 60, -PI / 2 - .02, 370, .9); p.fern(80, H - 56, -1.15, 330, 1.1); p.fern(90, H - 48, -.62, 330, .8); p.fern(96, H - 40, -.18, 330, -.5); p.rose(66, H - 66, 46, .3); p.rose(134, H - 52, 30, .7);
      p.hair(cx - 60, H - 74, PI + .2, 200, 4.4, 3, 3);
    });
    p.moth(cx, 150, .98); p.chain(cx - 120, 268, cx, 292, 14, 2.2); p.chain(cx + 120, 268, cx, 292, 14, 2.2); p.star(cx, 316, 20, 11, 40);
    // eye
    p.at(cx, H - 78, 1, () => { for (let i = -7; i <= 7; i++) { const b = -PI / 2 + i * .2; p.needle(cos(b) * 58, 8 + sin(b) * 44, cos(b) * (i % 2 ? 84 : 104), 8 + sin(b) * (i % 2 ? 66 : 84), 5); } const e = spline([[-72, 4], [-38, -24], [0, -32], [38, -24], [72, 4], [38, 25], [0, 31], [-38, 25]]); p.line(e.concat([e[0]]), 8, 'b'); p.shape(e, 3.4); p.engrave(e, { gap: 4.4, step: 4, light: (x, y) => .2 + abs(x) * .008 }); const i = p.circle(0, 0, 25, 36); p.shape(i, 3); for (let k = 0; k < 30; k++) { const b = k * PI / 15; p.needle(cos(b) * 23, sin(b) * 23, cos(b) * 12, sin(b) * 12, 3); } p.dot(0, 0, 9.5); p.dot(-3, -3, 3, 'b'); });
    return p.layers;
  }

  /* 10 — Raven: a bare tree leaning over the picture */
  function raven(W, H) {
    const p = new Pen(1845), top = 172;
    const trunk = spline([[96, H + 10], [78, H * .84], [92, H * .66], [58, H * .48], [74, H * .32], [104, top + 96], [210, top + 16], [350, top - 14], [510, top + 14], [680, top - 14], [850, top + 6], [990, top - 24]], false, 12);
    // hanging things behind the bough
    p.links(690, top, 690, top + 100, 0, 6); p.lantern(690, top + 262, 1); p.links(330, top, 330, top + 46, 0, 5); p.cross(330, top + 98, 90, 1.5);
    for (const [x, l] of [[250, 120], [430, 90], [560, 170], [800, 130], [900, 210], [950, 120]]) { p.drip(x, top + 10, l); }
    p.branch(trunk, 62, 9, 1.1); p.branch(spline([[66, H * .5], [118, H * .42], [150, H * .34]], false, 10), 20, 5, .9); p.branch(spline([[86, H * .7], [140, H * .63], [196, H * .61]], false, 10), 18, 4, .9);
    // roots
    for (const [x, y, k] of [[190, H - 22, 1], [270, H - 46, .7], [30, H - 16, .8]]) p.branch(spline([[92, H - 92], [(92 + x) / 2 + 10, H - 48], [x, y]], false, 8), 30 * k, 5, .25);
    p.raven(486, top - 58, .98); p.raven(196, H * .61 - 44, .66);
    // right side: iron railing
    const B = H - 34, R = [[W - 236, 150], [W - 192, 210], [W - 148, 270], [W - 104, 330], [W - 60, 390]]; p.seg(W - 262, B - 40, W - 24, B - 40, 7, 'b'); 
    for (const [x, h] of R) { const y = B - h * min(1.12, H / 1350); p.seg(x, y, x, B, 14, 'b'); p.tube([[x, y], [x, (y + B) / 2], [x, B]], 8, .3); p.star(x, y - 14, 46, 13, 18); p.bead(x, y + 14, 7); p.ring(x, y + 40, 9, 3); for (const s of [1, -1]) p.line(p.curl(x, y + 78, s > 0 ? -.4 : PI + .4, 46, s * 4.6, 1), t => 4 * (1 - t) + 1.4); p.vine(x, B - 90, -PI / 2 + .5, 70, x % 88 ? 4.2 : -4.2, 4, 0, 1); }
    for (const y of [B - 22, B - 66]) p.tube([[W - 264, y], [W - 140, y], [W - 22, y]], 7, .3);
    p.raven(W - 88, B - 390 * min(1.12, H / 1350) - 92, .74);
    // ground
    const g = [[20, H - 14]]; for (let x = 20; x <= W - 20; x += 26) g.push([x, H - 34 + sin(x / 80) * 6 + p.rnd(-3, 3)]); g.push([W - 20, H - 14]); p.shape(g, 2.6); p.engrave(g, { gap: 5, step: 7, light: (x, y) => .6 + .3 * sin(x * .1 + y) });
    for (let i = 0; i < 90; i++) { const x = p.rnd(24, W - 24); p.needle(x, H - 30, x + p.rnd(-9, 9), H - 30 - p.rnd(10, 34), 3); }
    p.skull(330, H - 62, .42, .12); p.skull(262, H - 54, .3, -.2); p.candle(404, H - 30, 24, 56); p.candle(436, H - 30, 18, 34);
    for (const [x, y, a, l] of [[W - 90, H * .36, 2, 74], [W - 150, H * .5, 1.2, 60], [260, H * .3, 1.9, 58], [560, H - 86, .3, 66], [W - 60, H * .22, 2.6, 52]]) p.feather(x, y, a, l);
    return p.layers;
  }

  /* 11 — Mourning: Victorian lace, bows and a cameo */
  function mourning(W, H) {
    const p = new Pen(1861), cx = W / 2, m = 22, c = 172;
    const strip = L => { // lace edging of length L along +x, scallops hanging to +y
      const n = max(2, round(L / 92)), w = L / n, r = w / 2; p.seg(0, 4, L, 4, 5); p.seg(0, 13, L, 13, 1.6); p.seg(0, 42, L, 42, 1.6); p.seg(0, 49, L, 49, 3);
      for (let x = w / 8; x < L; x += w / 4) { const e = k => p.circle(0, 0, 1, 16).map(q => [x + q[0] * 6.4 * k, 27.5 + q[1] * 11 * k]); p.add([e(1), e(.6)]); p.dot(x + w / 8, 20, 2); p.dot(x + w / 8, 35, 2); p.star(x + w / 8, 27.5, 6, 4); }
      for (let i = 0; i < n; i++) { const x = r + i * w, y = 49, A = (R, wd, k = 1) => p.arc(t => [x - cos(PI * t) * R, y + sin(PI * t) * R * k], wd, 26);
        for (let j = 1; j < 14; j++) { const t = PI * j / 14; p.seg(x - cos(t) * r * .56, y + sin(t) * r * .62, x - cos(t) * r * .86, y + sin(t) * r * .95, 1.3); if (j < 13) p.dot(x - cos(t + .11) * r * .72, y + sin(t + .11) * r * .79, 1.9); }
        A(r * .97, 3.4, 1.12); A(r * .86, 1.5, 1.12); A(r * .56, 2.4, 1.12); for (let j = 0; j <= 12; j++) { const t = PI * j / 12; p.ring(x - cos(t) * r * 1.03, y + sin(t) * r * 1.2, 3.6, 1.8); }
        for (let j = 0; j < 5; j++) { const b = PI * (.1 + .2 * j); p.leaf(x, y + 2, b, r * .5, r * .22, 0, { w: 1.3 }); } p.bead(x, y + 3, 4.4); p.bead(x, y + r * 1.24 + 4, 3); if (i) { p.star(i * w, y + 13, 14, 8, 26); } } };
    const corner = () => { // quarter rosette
      for (const [q, w] of [[4, 5], [13, 1.6]]) { p.seg(q, q, c, q, w); p.seg(q, q, q, c, w); } const O = 13, A = (R, w) => p.arc(t => [O + cos(t * PI / 2) * R, O + sin(t * PI / 2) * R], w, 40); for (const [R, w] of [[159, 3.6], [148, 1.5], [112, 2.6], [104, 1.3], [60, 2.4]]) A(R, w);
      for (let i = 1; i < 24; i++) { const a = i * PI / 48; p.seg(O + cos(a) * 113, O + sin(a) * 113, O + cos(a) * 147, O + sin(a) * 147, 1.3); p.dot(O + cos(a + .033) * 130, O + sin(a + .033) * 130, 2.2); } for (let i = 0; i <= 20; i++) { const a = i * PI / 40; p.ring(O + cos(a) * 166, O + sin(a) * 166, 4.4, 2); }
      for (let i = 0; i < 7; i++) { const a = (i + .5) * PI / 14; p.leaf(O + cos(a) * 58, O + sin(a) * 58, a, 48, 17, 0, { w: 1.4 }); if (i) p.dot(O + cos(i * PI / 14) * 86, O + sin(i * PI / 14) * 86, 3); } p.rose(O + 26, O + 26, 38, .4); };
    const L = W - 2 * m - 2 * c, V = H - 2 * m - 2 * c;
    for (const s of [0, 1]) p.with((x, y) => [x, s ? H - y : y], () => { p.at(m + c, m, 1, () => strip(L)); p.at(m, m, 1, corner); p.with((x, y) => [W - x, y], () => p.at(m, m, 1, corner)); });
    for (const s of [0, 1]) p.with((x, y) => [s ? W - m - y : m + y, m + c + x], () => strip(V));
    // cameo and bows
    p.at(cx, 176, 1, () => { const e = (k, n = 44) => p.circle(0, 0, 1, n).map(q => [q[0] * 60 * k, q[1] * 76 * k]); for (let i = 0; i < 22; i++) { const a = i / 22 * TAU; p.leaf(cos(a) * 58, sin(a) * 74, a, 32, 19, .3, { w: 1.5 }); } p.add([e(1.12)], 'b'); p.add([e(1.08), e(.98)]); for (const q of e(1.03, 30)) p.dot(...q, 2, 'b'); p.shape(e(.92), 2); p.engrave(e(.9), { gap: 4.6, step: 4, light: () => .3 }); p.skull(0, 4, .4); p.drip(-20, 112, 60); p.star(0, 118, 14, 9, 50); p.drip(20, 112, 60); });
    p.bow(cx, 74, 1.06); p.bow(cx, H - 96, .92); p.gem(cx, H - 96, 9, 11); for (const x of [m + 60, W - m - 60]) { p.star(x, H / 2, 54, 26); p.gem(x, H / 2, 12, 16); }
    return p.layers;
  }

  /* 12 — Sigil: neo-tribal blades */
  function sigil(W, H) {
    const p = new Pen(1999), cx = W / 2, m = 46, k = min(1, H / 1350);
    p.mirror(W, () => {
      for (const s of [1, -1]) p.with((x, y) => [x, s > 0 ? y : H - y], () => {
        // long edge blades, then hooks curling off the corner
        p.blade(m - 10, m + 6, .03, 470, 21, .12, 3); p.blade(m + 6, m - 10, PI / 2 - .03, 520 * k, 21, -.12, 3); p.blade(m + 20, m + 34, .2, 330, 17, -.75, 2); p.blade(m + 34, m + 20, PI / 2 - .2, 330 * k, 17, .75, 2);
        p.blade(m + 30, m + 24, .4, 230, 20, -2.1, 2); p.blade(m + 24, m + 30, PI / 2 - .4, 230, 20, 2.1, 2); p.blade(m + 24, m + 24, PI / 4, 250, 24, 0, 2);
        for (const a of [PI + .5, 1.5 * PI - .5]) p.blade(m + 14, m + 14, a, 58, 12, 0); p.star(m + 8, m + 8, 74, 74, 74, .1); p.ring(m + 8, m + 8, 20, 3.4); p.gem(m + 8, m + 8, 10, 10);
        p.star(m + 196, m + 196, 20, 20); });
      // side emblem
      const y = H / 2; for (const s of [1, -1]) p.with((a, b) => [a, y + (b - y) * s], () => { p.blade(m + 6, y - 4, -PI / 2 + .04, 270 * k, 20, .1, 3); p.blade(m + 10, y - 6, -PI / 2 + .42, 200 * k, 18, 1.5, 2); p.blade(m + 12, y - 2, -.7, 130, 15, -2.2, 1); p.blade(m + 4, y - 8, -PI / 2 - .3, 120, 10, -.8); }); p.blade(m + 8, y, 0, 150, 17, 0, 2); p.star(m + 6, y, 60, 40); p.gem(m + 6, y, 11, 15);
      // crest and foot
      p.blade(cx - 6, 66, PI + .02, 330, 24, .3, 3); p.blade(cx - 8, 80, PI - .32, 300, 27, 2.1, 3); p.blade(cx - 6, 96, PI - .85, 210, 22, 2.6, 2); p.blade(cx - 8, 58, PI + .42, 190, 16, -2.4, 2); p.blade(cx - 4, 110, PI / 2 + .3, 190, 17, .5, 2); p.blade(cx - 4, 50, PI + 1.1, 62, 10, 0); p.hair(cx - 60, 116, PI - .3, 170, -4.8, 2.6, 2);
      p.blade(cx - 6, H - 62, PI - .02, 330, 22, -.3, 3); p.blade(cx - 8, H - 74, PI + .36, 230, 23, -2.4, 2); p.blade(cx - 6, H - 86, PI + .95, 140, 16, -2.2, 1); p.blade(cx - 4, H - 50, PI - .6, 60, 9, 0);
    });
    p.blade(cx, 40, PI / 2, 300, 30, 0); p.star(cx, 82, 86, 66, 100, .14); p.ring(cx, 82, 28, 4); p.gem(cx, 82, 14, 19); p.star(cx, 366, 18, 11, 34); p.star(cx, H - 66, 90, 60, 56, .14); p.ring(cx, H - 66, 22, 3.4); p.gem(cx, H - 66, 11, 14);
    return p.layers;
  }

  window.FramePen = Pen;
  window.FRAMES = [
    { id: 'nocturne', name: 'Nocturne', build: nocturne },
    { id: 'ossuary', name: 'Ossuary', build: ossuary },
    { id: 'vanitas', name: 'Vanitas', build: vanitas },
    { id: 'belladonna', name: 'Belladonna', build: belladonna },
    { id: 'briar', name: 'Briar', build: briar },
    { id: 'reliquary', name: 'Reliquary', build: reliquary },
    { id: 'cathedral', name: 'Cathedral', build: cathedral },
    { id: 'widow', name: 'Widow', build: widow },
    { id: 'luna', name: 'Luna', build: luna },
    { id: 'raven', name: 'Raven', build: raven },
    { id: 'mourning', name: 'Mourning', build: mourning },
    { id: 'sigil', name: 'Sigil', build: sigil },
  ];
})();
