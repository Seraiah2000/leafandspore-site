/* Leaf & Spore: score card for the "Could you tell them apart?" game.
   lsTwinCard({score, n, res, pics, w, h}) -> Promise<canvas>
   res: array of true/false per pair (or null to leave the photos unmarked)
   pics: [{src, name}] the deadly half of each pair, in game order */
(function(){
const INK = '#171e19', MUTED = '#4d5d52', PAPER = '#f4f0e7', FOREST = '#21382b', GOLD = '#e39030', OK = '#2f6a3c', NO = '#a8402b';
const load = src => new Promise(r => { const im = new Image(); im.onload = () => r(im); im.onerror = () => r(null); im.src = src; });

/* seeded random so every card of a score looks the same */
function rnd(seed){ let s = seed >>> 0 || 1; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }

function paper(c, w, h, R){
  c.fillStyle = PAPER; c.fillRect(0, 0, w, h);
  /* soft uneven tone, like rag paper */
  for (let k = 0; k < 14; k++){
    const x = R() * w, y = R() * h, r = (0.25 + R() * 0.45) * Math.max(w, h);
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    const a = 0.025 + R() * 0.03;
    g.addColorStop(0, R() < 0.5 ? `rgba(181,140,90,${a})` : `rgba(255,255,255,${a * 1.6})`); g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
  }
  /* fibres and flecks */
  const n = Math.round(w * h / 900);
  for (let k = 0; k < n; k++){
    const x = R() * w, y = R() * h;
    c.fillStyle = R() < 0.7 ? `rgba(80,60,40,${0.04 + R() * 0.07})` : `rgba(255,255,255,${0.2 + R() * 0.3})`;
    if (R() < 0.12){ c.save(); c.translate(x, y); c.rotate(R() * Math.PI); c.fillRect(0, 0, 4 + R() * 9, 0.8); c.restore(); }
    else c.fillRect(x, y, 1 + R() * 1.4, 1 + R() * 1.4);
  }
}

/* a hand-ruled frame: two lines, each a little wobbly */
function frame(c, x, y, w, h, R){
  c.strokeStyle = 'rgba(23,30,25,.78)'; c.lineCap = 'round';
  const line = (x1, y1, x2, y2, lw) => {
    c.lineWidth = lw; c.beginPath(); c.moveTo(x1 + (R() - .5) * 2, y1 + (R() - .5) * 2);
    const steps = 6;
    for (let s = 1; s <= steps; s++){ const t = s / steps; c.lineTo(x1 + (x2 - x1) * t + (R() - .5) * 1.6, y1 + (y2 - y1) * t + (R() - .5) * 1.6); }
    c.stroke();
  };
  const box = (d, lw) => { line(x + d, y + d, x + w - d, y + d, lw); line(x + w - d, y + d, x + w - d, y + h - d, lw); line(x + w - d, y + h - d, x + d, y + h - d, lw); line(x + d, y + h - d, x + d, y + d, lw); };
  box(0, 2.6); box(9, 1.1);
}

function coverDraw(c, im, x, y, s){
  if (!im){ c.fillStyle = '#d8d0c2'; c.fillRect(x, y, s, s); return; }
  const r = Math.min(im.naturalWidth, im.naturalHeight), sx = (im.naturalWidth - r) / 2, sy = (im.naturalHeight - r) / 2;
  c.drawImage(im, sx, sy, r, r, x, y, s, s);
}

/* mounted print with a strip of tape, plus an ink stamp if we know the result */
function print(c, im, name, cx, cy, s, rot, mark, R, fs){
  const m = Math.round(s * 0.06);
  c.save(); c.translate(cx, cy); c.rotate(rot);
  c.shadowColor = 'rgba(43,27,19,.28)'; c.shadowBlur = s * 0.07; c.shadowOffsetY = s * 0.03;
  c.fillStyle = '#fbfaf6'; c.fillRect(-s / 2 - m, -s / 2 - m, s + 2 * m, s + 2 * m + fs * 1.9);
  c.shadowColor = 'transparent';
  coverDraw(c, im, -s / 2, -s / 2, s);
  c.fillStyle = INK; c.font = `600 ${fs}px InstrumentSans, system-ui, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'alphabetic';
  let f = fs; do { c.font = `600 ${f}px InstrumentSans, system-ui, sans-serif`; } while (c.measureText(name).width > s + m && --f > 12);
  c.fillText(name, 0, s / 2 + fs * 1.35);
  /* tape */
  c.save(); c.translate((R() - .5) * s * .2, -s / 2 - m); c.rotate((R() - .5) * 0.25);
  c.fillStyle = 'rgba(232,220,190,.82)'; c.fillRect(-s * 0.2, -s * 0.06, s * 0.4, s * 0.12);
  c.fillStyle = 'rgba(255,255,255,.25)'; c.fillRect(-s * 0.2, -s * 0.06, s * 0.4, s * 0.03);
  c.restore();
  if (mark !== null && mark !== undefined){
    const r = s * 0.2, col = mark ? OK : NO;
    c.save(); c.translate(s / 2 - r * 0.55, s / 2 - r * 0.7); c.rotate(-0.2 + R() * 0.3);
    c.globalAlpha = 0.93;
    c.fillStyle = 'rgba(251,250,246,.9)'; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill();
    c.strokeStyle = col; c.lineWidth = r * 0.13; c.beginPath(); c.arc(0, 0, r * 0.86, 0, 7); c.stroke();
    c.lineWidth = r * 0.04; c.beginPath(); c.arc(0, 0, r * 0.66, 0, 7); c.stroke();
    c.lineWidth = r * 0.17; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath();
    if (mark){ c.moveTo(-r * .32, r * .02); c.lineTo(-r * .08, r * .27); c.lineTo(r * .35, -r * .25); }
    else { c.moveTo(-r * .26, -r * .26); c.lineTo(r * .26, r * .26); c.moveTo(r * .26, -r * .26); c.lineTo(-r * .26, r * .26); }
    c.stroke();
    /* worn ink: knock a few specks out */
    c.beginPath(); c.arc(0, 0, r * 0.95, 0, 7); c.clip();
    c.globalAlpha = 1; c.fillStyle = 'rgba(251,250,246,.75)';
    for (let k = 0; k < 40; k++) c.fillRect((R() - .5) * r * 1.9, (R() - .5) * r * 1.9, 1.5 + R() * 2.5, 1.5 + R() * 2.5);
    c.restore();
  }
  c.restore();
}

function underline(c, x1, x2, y, R){
  c.strokeStyle = GOLD; c.lineWidth = 7; c.lineCap = 'round'; c.globalAlpha = .9;
  c.beginPath(); c.moveTo(x1, y + 2); c.quadraticCurveTo((x1 + x2) / 2, y - 4 + R() * 6, x2, y); c.stroke();
  c.globalAlpha = 1;
}

window.lsTwinCard = async function(o){
  const w = o.w || 1080, h = o.h || 1350, wide = w > h, R = rnd(1000 + o.score * 17 + (o.res || []).reduce((a, v, k) => a + (v ? 1 << k : 0), 0));
  try { await Promise.all(['600 100px Newsreader', 'italic 500 100px Newsreader', '600 30px InstrumentSans', '800 30px InstrumentSans'].map(f => document.fonts.load(f))); } catch(e) {}
  const [logo, ...ims] = await Promise.all([load(o.logo || '/logo.svg'), ...o.pics.map(p => load(p.src))]);
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const c = cv.getContext('2d');
  paper(c, w, h, R);
  const P = Math.round(Math.min(w, h) * (wide ? 0.05 : 0.055));
  frame(c, P, P, w - 2 * P, h - 2 * P, R);
  const serif = (wt, px, it) => `${it ? 'italic ' : ''}${wt} ${px}px Newsreader, Georgia, serif`;
  const sans = (wt, px) => `${wt} ${px}px InstrumentSans, system-ui, sans-serif`;
  c.textBaseline = 'alphabetic';

  /* brand line */
  const L = P + (wide ? 44 : 58), top = P + (wide ? 44 : 58), ls = wide ? 52 : 64;
  if (logo) c.drawImage(logo, L, top, ls, ls);
  c.fillStyle = FOREST; c.font = serif(600, wide ? 30 : 36); c.textAlign = 'left';
  c.fillText('Leaf & Spore', L + ls + 16, top + ls * 0.66);
  c.fillStyle = MUTED; c.font = sans(700, wide ? 17 : 20); c.textAlign = 'right';
  if (c.letterSpacing !== undefined) c.letterSpacing = '3px';
  c.fillText(o.tag || 'DEADLY LOOK-ALIKES', w - L, top + ls * 0.62);
  if (c.letterSpacing !== undefined) c.letterSpacing = '0px';

  const n = o.n || 5, pics = o.pics, res = o.res || pics.map(() => null);
  const scoreTxt = `${o.score} of ${n}`;
  if (!wide){
    c.textAlign = 'left'; c.fillStyle = INK;
    c.font = serif(500, 54, true); c.fillText(o.lead || 'I spotted', L, 272);
    c.font = serif(600, 220); c.fillText(scoreTxt, L - 8, 458);
    c.font = serif(500, 54); c.fillText('deadly look-alikes', L, 530);
    /* prints: 3 over 2 */
    const s = 190, gx = 290, row1 = 704, row2 = 956;
    const pos = [[w / 2 - gx, row1], [w / 2, row1 + 14], [w / 2 + gx, row1 - 6], [w / 2 - gx / 2, row2], [w / 2 + gx / 2, row2 + 10]];
    pics.forEach((p, k) => print(c, ims[k], p.name, pos[k][0], pos[k][1], s, (R() - .5) * 0.09, res[k], R, 25));
    c.textAlign = 'center'; c.fillStyle = INK; c.font = serif(600, 40);
    c.fillText('Could you tell them apart?', w / 2, h - P - 92);
    c.font = sans(800, 32); c.fillStyle = FOREST;
    const url = 'leafandspore.com', uw = c.measureText(url).width;
    c.fillText(url, w / 2, h - P - 42); underline(c, w / 2 - uw / 2, w / 2 + uw / 2, h - P - 31, R);
  } else {
    c.textAlign = 'left'; c.fillStyle = INK;
    c.font = serif(500, 40, true); c.fillText(o.lead || 'I spotted', L, 224);
    c.font = serif(600, 168); c.fillText(scoreTxt, L - 6, 380);
    c.font = serif(500, 40); c.fillText('deadly look-alikes', L, 438);
    c.font = serif(600, 30); c.fillText('Could you tell them apart?', L, h - P - 84);
    c.font = sans(800, 26); c.fillStyle = FOREST;
    const url = 'leafandspore.com', uw = c.measureText(url).width;
    c.fillText(url, L, h - P - 40); underline(c, L, L + uw, h - P - 30, R);
    const s = 150, x0 = 770, gx = 178, y1 = 250, y2 = 452;
    const pos = [[x0 - gx / 2, y1], [x0 + gx / 2 + 4, y1 + 10], [x0 + gx * 1.5 + 6, y1 - 4], [x0, y2], [x0 + gx + 8, y2 + 8]];
    pics.forEach((p, k) => print(c, ims[k], p.name, pos[k][0], pos[k][1], s, (R() - .5) * 0.1, res[k], R, 18));
  }
  return cv;
};
})();
