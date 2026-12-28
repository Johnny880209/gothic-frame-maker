// Original designs for this site, drawn in code on the standard face (800 x 1000 units, landmarks known exactly).
(() => {
const W = 800, H = 1000, S = 38, Q = 2, L = CANON.map(p => [(400 + p[0] * S) / W, (440 - p[1] * S) / H, -p[2] * S / W]);
const c = i => [L[i][0] * W, L[i][1] * H], eyeL = [520, 340], ir = 24;
for (const x of [800 - eyeL[0], eyeL[0]]) { L.push([x / W, eyeL[1] / H, 0]); for (const [a, b] of [[1, 0], [0, -1], [-1, 0], [0, 1]]) L.push([(x + a * ir) / W, (eyeL[1] + b * ir) / H, 0]); }
const cv = (w = W, h = H, q = Q) => { const t = Object.assign(document.createElement('canvas'), { width: w * q, height: h * q }); t.getContext('2d').scale(q, q); return t; };
const TAU = Math.PI * 2, both = (g, f) => { f(g); g.save(); g.translate(800, 0); g.scale(-1, 1); f(g); g.restore(); };
const fill = (g, d) => g.fill(new Path2D(d)), dot = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
const smoke = (g, x, y, rx, ry, a, col = '0,0,0', rot = 0) => { g.save(); g.translate(x, y); g.rotate(rot); g.scale(1, ry / rx); const q = g.createRadialGradient(0, 0, 0, 0, 0, rx); for (const [o, k] of [[0, 1], [.25, .86], [.5, .52], [.75, .17], [1, 0]]) q.addColorStop(o, `rgba(${col},${a * k})`); g.fillStyle = q; g.fillRect(-rx, -rx, rx * 2, rx * 2); g.restore(); };
// a brush stroke of changing width along any list of points
const ribbon = (g, p, wf) => { const l = [], r = []; p.forEach((q, i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], n = Math.hypot(dx, dy) || 1, h = wf(i / (p.length - 1)) / 2; l.push([q[0] - dy / n * h, q[1] + dx / n * h]); r.unshift([q[0] + dy / n * h, q[1] - dx / n * h]); }); g.beginPath(); [...l, ...r].forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](...q)); g.closePath(); g.fill(); };
const bez = (a, b, d, e, n = 40) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, u = 1 - t; return [0, 1].map(k => u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * d[k] + t * t * t * e[k]); });
const taper = (g, a, b, d, e, w) => ribbon(g, bez(a, b, d, e), t => w * (1 - t) ** .8 + .5), leaf = (g, a, b, d, e, w) => ribbon(g, bez(a, b, d, e), t => w * Math.sin(Math.PI * t) ** .8 + .7);
// a curl: comes in along a line, winds up and ends in a bead
const curl = (g, x, y, r, from, turns, dir, w) => { const p = []; for (let i = 0; i <= 70; i++) { const t = i / 70, a = from + dir * turns * TAU * t, k = r * (1 - t * .86); p.push([x + Math.cos(a) * k, y + Math.sin(a) * k]); } ribbon(g, p, t => w * (.55 + .45 * Math.sin(Math.PI * Math.min(1, t * 1.15)))); dot(g, ...p[70], w * .72); return p[0]; };
const lash = (g, base, n, len, lean, w, a = 0, b = 1) => { for (let i = 0; i < n; i++) { const t = a + (b - a) * i / (n - 1), p = base(t), l = len(t), an = lean(t); taper(g, p, [p[0] + Math.cos(an) * l * .35, p[1] + Math.sin(an) * l * .45], [p[0] + Math.cos(an + .25) * l * .7, p[1] + Math.sin(an + .1) * l * .8], [p[0] + Math.cos(an + .45) * l, p[1] + Math.sin(an + .3) * l], w); } };
const upper = t => bez([471, 340], [492, 322], [536, 320], [571, 336], 20)[Math.round(t * 20)], lower = t => bez([471, 344], [496, 356], [540, 358], [569, 341], 20)[Math.round(t * 20)];
const web = (g, o, arms, rings, w) => { const at = (i, k) => [o[0] + Math.cos(arms[i][0]) * arms[i][1] * k, o[1] + Math.sin(arms[i][0]) * arms[i][1] * k]; arms.forEach((_, i) => ribbon(g, [o, at(i, .5), at(i, 1)], t => w * (1.25 - .7 * t))); rings.forEach((k, n) => { for (let i = 0; i < arms.length - 1; i++) { const a = at(i, k), b = at(i + 1, k), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], q = [m[0] + (o[0] - m[0]) * .2, m[1] + (o[1] - m[1]) * .2]; ribbon(g, bez(a, q, q, b, 14), () => w * (n === rings.length - 1 ? 1 : .75)); } }); };
const pearl = (g, x, y, r) => { const q = g.createRadialGradient(x - r * .35, y - r * .4, r * .05, x, y, r); q.addColorStop(0, '#fff'); q.addColorStop(.35, '#b9b6b8'); q.addColorStop(.8, '#5d595d'); q.addColorStop(1, '#232023'); g.fillStyle = q; dot(g, x, y, r); };
// lips: sharp cupid's bow; the two halves can have their own colour
const LIP_TOP = 'M304 605 C318 588 334 577 350 569 C364 562 377 559 387 562 C393 564 397 568 400 574 C403 568 407 564 413 562 C423 559 436 562 450 569 C466 577 482 588 496 605 C462 600 430 598 400 601 C370 598 338 600 304 605Z', LIP_LOW = 'M304 605 C338 600 370 598 400 601 C430 598 462 600 496 605 C476 634 440 650 400 650 C360 650 324 634 304 605Z';
const lips = (g, top, low = top) => { g.fillStyle = low; fill(g, LIP_LOW); g.fillStyle = top; fill(g, LIP_TOP); }, INK = '#070506';
// eyeliner that hugs the lid, with a tear point and a wing to (x, y)
const liner = (g, x, y, up = 14, tear = 22) => fill(g, `M${471 - tear} ${342 + tear * .95} C${466 - tear * .4} ${344 + tear * .2} 464 345 471 341 C490 ${326 - up * .5} 512 ${324 - up} 534 ${324 - up} C556 ${325 - up} 570 ${330 - up * .6} 584 ${328 - up * .3} C${x - 44} ${y + 38} ${x - 16} ${y + 16} ${x} ${y} C${x - 10} ${y + 44} ${x - 44} ${y + 78} 588 351 C578 352 572 345 568 340 C552 330 536 326 520 326 C500 326 484 332 471 342 C${466 - tear * .2} 350 ${462 - tear * .5} ${344 + tear * .8} ${471 - tear} ${342 + tear * .95}Z`);
const under = (g, w = 7) => ribbon(g, bez([474, 346], [498, 360], [544, 362], [590, 344]), t => w * (.35 + .65 * t));

const D = {
  corvid: { name: 'Corvid', iris: '#a80f18', draw(g) {
    both(g, g => { smoke(g, 548, 298, 122, 52, .66, '0,0,0', -.22); smoke(g, 462, 318, 46, 64, .5); smoke(g, 640, 430, 60, 130, .2, '0,0,0', .3);
      g.fillStyle = INK; liner(g, 682, 246, 18, 30); under(g, 9);
      // feathers under the wing
      taper(g, [606, 346], [632, 346], [660, 332], [686, 300], 13); taper(g, [596, 352], [622, 362], [650, 358], [676, 340], 12); taper(g, [580, 356], [600, 374], [626, 380], [652, 374], 10);
      leaf(g, [440, 292], [482, 224], [566, 200], [662, 214], 13); leaf(g, [452, 282], [500, 238], [560, 226], [612, 232], 5);
      taper(g, [520, 360], [526, 392], [514, 424], [524, 468], 11); taper(g, [540, 362], [550, 388], [548, 402], [556, 424], 7); dot(g, 525, 484, 4.5); dot(g, 557, 438, 3); });
    g.fillStyle = INK; fill(g, 'M400 134 C405 172 412 190 436 200 C412 206 407 222 405 252 L400 312 L395 252 C393 222 388 206 364 200 C388 190 395 172 400 134Z'); both(g, g => { taper(g, [408, 214], [424, 226], [430, 238], [426, 258], 6); dot(g, 446, 200, 3.4); }); dot(g, 400, 120, 4);
    lips(g, INK); taper(g, [400, 640], [400, 662], [400, 680], [400, 704], 11); } },
  arachne: { name: 'Arachne', iris: '#6d6a70', draw(g) {
    both(g, g => { smoke(g, 530, 310, 96, 44, .72, '24,4,10', -.15); smoke(g, 520, 366, 70, 30, .4, '24,4,10');
      g.fillStyle = INK; liner(g, 660, 270, 13, 20); under(g, 7); lash(g, upper, 9, t => 20 + 20 * t, t => -2.1 + t * 1.2, 4.6, .12, .95);
      web(g, [596, 340], [[-.18, 84], [.2, 98], [.58, 112], [.95, 124], [1.33, 130], [1.72, 122], [2.1, 104]], [.34, .55, .77, .98], 2.7);
      [[.58, 112], [.95, 124], [1.33, 130], [1.72, 122]].forEach(([a, r], i) => { const x = 596 + Math.cos(a) * r, y = 340 + Math.sin(a) * r; ribbon(g, [[x, y], [x, y + 9 + i * 4]], () => 1.6); dot(g, x, y + 13 + i * 4, 3.4); });
      leaf(g, [446, 286], [488, 244], [560, 232], [642, 246], 9); web(g, [450, 280], [[-1.42, 74], [-1.05, 80], [-.7, 72], [-.42, 62]], [.42, .68, .95], 2.3); });
    g.fillStyle = INK; ribbon(g, [[400, 96], [400, 176]], () => 1.8); dot(g, 400, 184, 6.5); g.beginPath(); g.ellipse(400, 201, 10, 14, 0, 0, TAU); g.fill(); both(g, g => { for (const [x, y, u, v] of [[430, 170, 438, 152], [436, 186, 448, 178], [436, 204, 448, 216], [428, 216, 434, 240]]) { ribbon(g, bez([404, 188], [416, 180], [424, y - 4], [x, y], 12), () => 2.6); ribbon(g, [[x, y], [u, v]], t => 2.6 - 1.8 * t); } });
    lips(g, INK, '#4d0210'); both(g, g => { g.fillStyle = INK; web(g, [489, 606], [[.1, 34], [.62, 42], [1.15, 42], [1.65, 32]], [.5, .92], 2); }); } },
  scarlet: { name: 'Scarlet', iris: '#c01420', draw(g) {
    both(g, g => { smoke(g, 540, 286, 150, 66, .95, '158,6,18', -.2); smoke(g, 470, 316, 58, 66, .85, '158,6,18'); smoke(g, 540, 372, 96, 38, .62, '158,6,18'); smoke(g, 530, 322, 74, 26, .8, '20,0,4', -.1);
      g.fillStyle = INK; liner(g, 690, 262, 15, 34); taper(g, [590, 350], [626, 354], [660, 344], [690, 318], 15); taper(g, [578, 354], [600, 372], [632, 380], [664, 368], 12); taper(g, [548, 360], [560, 378], [570, 392], [588, 404], 8); taper(g, [510, 358], [512, 376], [506, 388], [496, 402], 7);
      taper(g, [610, 318], [632, 286], [648, 244], [642, 196], 12); lash(g, upper, 8, t => 24 + 14 * t, t => -2.1 + t * 1.1, 5, .15, .9);
      ribbon(g, bez([450, 278], [478, 262], [512, 236], [578, 226]), t => 17 * (1 - t) ** .7 + .6); });
    const q = g.createLinearGradient(0, 600, 0, 650); q.addColorStop(0, '#3c0008'); q.addColorStop(.45, '#a80d18'); q.addColorStop(1, '#8a0812'); lips(g, INK, q); g.fillStyle = INK; both(g, g => dot(g, 505, 604, 4)); } },
  briar: { name: 'Briar', iris: '#5b3a24', draw(g) {
    both(g, g => { smoke(g, 540, 306, 104, 44, .7, '0,0,0', -.18); smoke(g, 650, 400, 46, 90, .22, '0,0,0', .3);
      g.fillStyle = INK; liner(g, 668, 270, 14, 24); under(g, 7);
      lash(g, upper, 6, t => 26 + 10 * t, t => -2 + t * 1.1, 8, .15, .92); lash(g, lower, 5, () => 17, t => 1.9 - t * .9, 6.5, .4, .95);
      // climbing vine: one stem, four curls, thorns
      const stem = bez([560, 372], [548, 420], [612, 430], [590, 500]); ribbon(g, stem, t => 5 - 2 * t);
      const join = (k, a) => { const p = stem[k]; ribbon(g, bez(p, [p[0] + (a[0] - p[0]) * .3, p[1] + 5], [a[0], a[1] + 5], a, 14), () => 4); }; join(9, curl(g, 536, 416, 20, -.4, 1.25, -1, 4.6)); join(13, curl(g, 620, 408, 22, 2.7, 1.3, 1, 4.6)); join(39, curl(g, 566, 496, 24, -.1, 1.3, 1, 4.8)); join(28, curl(g, 622, 478, 17, 2.6, 1.2, 1, 4));
      taper(g, [574, 424], [566, 432], [560, 436], [552, 438], 6); taper(g, [596, 448], [606, 446], [612, 442], [620, 436], 6); dot(g, 566, 530, 4); dot(g, 578, 540, 2.8);
      leaf(g, [452, 280], [500, 256], [560, 250], [634, 262], 8); curl(g, 448, 262, 15, 1.5, 1.2, 1, 4.2); });
    g.fillStyle = INK; fill(g, 'M400 176 C410 194 414 200 408 214 C418 208 430 208 440 216 C428 220 416 226 410 236 C408 250 404 262 400 282 C396 262 392 250 390 236 C384 226 372 220 360 216 C370 208 382 208 392 214 C386 200 390 194 400 176Z'); both(g, g => { curl(g, 424, 254, 13, 3.4, 1.15, 1, 3.6); dot(g, 400 + 14, 292, 2.8); }); dot(g, 400, 300, 3.6);
    lips(g, INK); g.fillStyle = INK; both(g, g => { curl(g, 511, 600, 13, 2.6, 1.15, 1, 4); }); } },
  reliquary: { name: 'Reliquary', iris: '#8a7a5c', draw(g) {
    both(g, g => { smoke(g, 546, 292, 112, 46, .85, '10,6,6', -.2); smoke(g, 452, 326, 30, 86, .42, '84,44,24'); smoke(g, 636, 450, 58, 120, .42, '84,44,24', .45);
      g.fillStyle = INK; fill(g, 'M440 376 C456 352 462 344 471 341 C488 322 516 314 540 318 C566 322 584 326 602 310 C632 286 650 254 668 214 C680 276 664 338 612 360 C592 366 576 352 568 340 C552 330 536 326 520 326 C500 326 484 332 471 342 C462 352 454 366 440 376Z'); under(g, 8);
      ribbon(g, bez([588, 356], [604, 392], [640, 396], [646, 366]), t => 9 - 3 * t); curl(g, 632, 372, 14, .1, 1, -1, 5); taper(g, [530, 360], [534, 384], [528, 402], [532, 432], 10); taper(g, [498, 357], [498, 370], [500, 376], [504, 390], 6);
      dot(g, 446, 262, 11); dot(g, 474, 246, 6.5); dot(g, 494, 238, 4.6); dot(g, 511, 233, 3.4); dot(g, 526, 230, 2.4);
      pearl(g, 668, 190, 5.5); pearl(g, 662, 168, 4.6); pearl(g, 424, 330, 5); pearl(g, 418, 358, 4); pearl(g, 556, 588, 6); pearl(g, 584, 566, 5); pearl(g, 608, 540, 4); });
    const q = g.createRadialGradient(400, 612, 6, 400, 612, 90); q.addColorStop(0, '#7b4527'); q.addColorStop(.5, '#3a1a10'); q.addColorStop(1, '#0a0404'); lips(g, q); pearl(g, 400, 666, 6); g.fillStyle = INK; fill(g, 'M392 682 L408 682 L400 706Z'); } },
  weeper: { name: 'Weeper', iris: '#8fa9b5', draw(g) {
    both(g, g => { smoke(g, 528, 326, 128, 70, 1, '0,0,0', -.12); smoke(g, 522, 340, 90, 46, 1); smoke(g, 548, 398, 62, 80, .45); smoke(g, 470, 330, 44, 54, .5);
      g.fillStyle = INK; under(g, 8); [[482, 418, 5], [494, 500, 9], [507, 446, 5], [520, 588, 11], [534, 476, 6], [546, 542, 9], [560, 432, 5], [574, 486, 7]].forEach(([x, y, w], i) => { const s = i % 2 ? 5 : -4, p = bez([x, 350], [x + s, 350 + (y - 350) * .35], [x - s, 350 + (y - 350) * .7], [x + s * .4, y]); ribbon(g, p, t => w * (.95 - .55 * t) + (i % 3 === 0 ? 1.4 * Math.sin(t * 11) : 0)); g.beginPath(); g.ellipse(x + s * .4, y, w * .42, w * .8, 0, 0, TAU); g.fill(); });
      smoke(g, 612, 262, 70, 26, .35, '0,0,0', -.5); });
    smoke(g, 470, 622, 70, 20, .55, '40,0,8', .22); lips(g, '#120306', '#2a040b'); } },
};

window.DOLL = { lm: L, W, H };
window.DESIGNS = Object.entries(D).map(([id, d]) => { const t = cv(), g = t.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); d.draw(g); return { id, name: d.name, iris: d.iris, canvas: t, lm: L, paper: [1, 1, 1] }; });
})();
