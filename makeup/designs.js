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
  vesper: { name: 'Vesper', iris: '#b8741a', draw(g) {
    both(g, g => { smoke(g, 548, 270, 150, 74, .5, '0,0,0', -.25); smoke(g, 450, 366, 22, 110, .26, '0,0,0', .06); smoke(g, 640, 500, 50, 124, .34, '0,0,0', .5); smoke(g, 520, 360, 70, 24, .5);
      // an open bat wing: knuckle above the brow, tip at the temple, scallops back to the eye
      g.fillStyle = INK; const wing = new Path2D('M448 372 C452 344 446 306 440 268 C462 250 508 214 556 176 C560 188 566 196 576 200 C614 190 656 192 694 212 C668 232 656 254 658 286 C638 278 622 284 616 304 C628 318 640 334 646 358 C628 350 612 352 604 366 C598 372 594 380 592 392 C584 376 572 368 558 368 C552 374 550 382 550 392 C542 378 530 370 516 368 C510 372 508 378 507 386 C498 372 484 362 472 352 C462 354 454 362 448 372Z M471 342 C488 354 500 357 520 357 C542 357 558 351 569 340 C554 328 538 324 520 324 C500 324 484 331 471 342Z'); g.fill(wing, 'evenodd');
      // the finger bones are left as bare skin
      g.save(); g.clip(wing, 'evenodd'); g.fillStyle = '#fff'; const k = [560, 202]; [[[620, 214], [664, 208], [694, 212]], [[600, 232], [634, 254], [658, 286]], [[584, 250], [604, 274], [616, 304]]].forEach(([a, b, e]) => ribbon(g, bez(k, a, b, e), t => 4.6 - 2.6 * t)); ribbon(g, bez([462, 272], [488, 262], [530, 232], [552, 206]), t => 3.6 * Math.sin(Math.PI * t) + .8); g.restore();
      g.fillStyle = INK; taper(g, [556, 178], [554, 166], [560, 156], [570, 150], 8); lash(g, upper, 7, t => 14 + 12 * t, t => -2 + t, 4, .2, .9); });
    // a thin moon with three falling drops
    g.fillStyle = INK; dot(g, 400, 176, 38); g.fillStyle = '#fff'; dot(g, 400, 160, 34); g.fillStyle = INK; for (const [y, h] of [[228, 9], [252, 7], [271, 5]]) fill(g, `M400 ${y - h} L${400 + h * .5} ${y} L400 ${y + h * 1.3} L${400 - h * .5} ${y}Z`);
    const q = g.createLinearGradient(0, 566, 0, 650); q.addColorStop(0, '#0a0405'); q.addColorStop(.5, '#2c0508'); q.addColorStop(1, '#5a0a10'); lips(g, INK, q); g.fillStyle = INK; both(g, g => { taper(g, [440, 640], [441, 654], [440, 664], [436, 684], 9); smoke(g, 492, 624, 40, 16, .4, '0,0,0', -.3); }); } },
  porcelain: { name: 'Porcelain', iris: '#7d5bb5', draw(g) {
    const crack = (p, w, n = 0) => { const q = []; for (let i = 0; i < p.length - 1; i++) { const [a, b] = [p[i], p[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.max(1, Math.round(l / 17)); for (let j = 0; j < m; j++) { const t = j / m, s = j ? ((Math.sin((i * 7 + j * 13 + n) * 12.9898) * 43758.5453) % 1) * 5.5 : 0; q.push([a[0] + (b[0] - a[0]) * t - (b[1] - a[1]) / l * s, a[1] + (b[1] - a[1]) * t + (b[0] - a[0]) / l * s]); } } q.push(p[p.length - 1]); ribbon(g, q, t => w * (1 - t) ** .7 + .7); };
    both(g, g => { smoke(g, 532, 286, 122, 66, .95, '84,36,132', -.12); smoke(g, 470, 322, 46, 56, .55, '84,36,132'); smoke(g, 530, 378, 92, 40, .62, '84,36,132'); smoke(g, 528, 318, 72, 26, .75, '16,4,26'); smoke(g, 596, 486, 74, 52, .3, '150,40,96', -.2);
      g.fillStyle = INK; liner(g, 640, 292, 13, 12); under(g, 6); lash(g, upper, 8, t => 28 + 12 * t, t => -2.15 + t * 1.15, 6, .08, .95);
      // painted doll lashes, set apart below the eye
      [[486, 366, 1.86, 30], [506, 371, 1.68, 40], [528, 373, 1.5, 47], [551, 370, 1.3, 44], [573, 362, 1.1, 36]].forEach(([x, y, a, l]) => { const e = [x + Math.cos(a) * l, y + Math.sin(a) * l]; taper(g, [x, y], [x + (e[0] - x) * .3, y + l * .3], [x + (e[0] - x) * .7, y + l * .66], e, 7); });
      leaf(g, [452, 252], [486, 204], [556, 186], [628, 222], 8); });
    // the broken temple: a missing piece, its inner edge, and cracks running from it
    g.fillStyle = '#1c0f26'; fill(g, 'M574 96 L612 118 L650 160 L664 204 L640 196 L622 206 L606 178 L588 170 L592 140Z'); g.fillStyle = INK; fill(g, 'M584 106 L612 124 L646 164 L656 194 L640 186 L624 194 L612 170 L598 162 L602 138Z');
    crack([[590, 170], [560, 184], [548, 214], [520, 236], [512, 270]], 5.5, 3); crack([[549, 212], [566, 232], [560, 256]], 3.4, 5); crack([[592, 140], [548, 132], [506, 146], [462, 138], [434, 164], [424, 200], [398, 226], [402, 262]], 5, 9); crack([[424, 200], [446, 214], [452, 238]], 3, 7); crack([[508, 146], [494, 172], [470, 186]], 3, 2); crack([[624, 204], [640, 244], [632, 282], [656, 322], [650, 372]], 5, 11); crack([[634, 282], [612, 302]], 3, 4);
    // and one from the other cheek to the mouth
    crack([[132, 508], [176, 500], [204, 524], [244, 526], [272, 566], [300, 590]], 6, 7); crack([[204, 524], [212, 560], [238, 590], [234, 622]], 4, 1); crack([[244, 526], [262, 500], [256, 470]], 3.4, 8); crack([[176, 500], [186, 470], [172, 444]], 3.2, 6);
    const q = g.createLinearGradient(0, 562, 0, 652); q.addColorStop(0, '#1a0626'); q.addColorStop(.55, '#4b1a6b'); q.addColorStop(1, '#2a0c3e');
    lips(g, INK, q); both(g, g => { dot(g, 566, 446, 3.6); dot(g, 582, 456, 2.5); }); } },
};

window.DOLL = { lm: L, W, H };
window.DESIGNS = Object.entries(D).map(([id, d]) => { const t = cv(), g = t.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); d.draw(g); return { id, name: d.name, iris: d.iris, canvas: t, lm: L, paper: [1, 1, 1] }; });
})();
