/* Leaf & Spore: score card for the "Could you tell them apart?" game, in the Poster brand
   (flat sun yellow, Fraunces 900, ink outlines, hard ink shadows, framed real photos).
   lsTwinCard({score, n, res, pics, w, h}) -> Promise<canvas>
   res: array of true/false per pair (or null to leave the photos unmarked)
   pics: [{src, name}] the deadly half of each pair, in game order */
(function(){
const INK = '#1D1714', CREAM = '#FBF3E2', SUN = '#F2C230', RED = '#CC3B22', OK = '#3F7A4C', NO = '#B4452F';
const load = src => new Promise(r => { const im = new Image(); im.onload = () => r(im); im.onerror = () => r(null); im.src = src; });

/* seeded random so every card of a score looks the same */
function rnd(seed){ let s = seed >>> 0 || 1; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }

function rr(c, x, y, w, h, r){ c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }

/* a filled, ink-outlined rounded box with a hard ink shadow down and to the right */
function box(c, x, y, w, h, r, fill, lw, sh){
  if (sh){ c.fillStyle = INK; rr(c, x + sh, y + sh * 1.15, w, h, r); c.fill(); }
  c.fillStyle = fill; rr(c, x, y, w, h, r); c.fill();
  c.strokeStyle = INK; c.lineWidth = lw; c.lineJoin = 'round'; rr(c, x, y, w, h, r); c.stroke();
}

function coverDraw(c, im, x, y, s){
  if (!im){ c.fillStyle = '#E3D6BD'; c.fillRect(x, y, s, s); return; }
  const r = Math.min(im.naturalWidth, im.naturalHeight), sx = (im.naturalWidth - r) / 2, sy = (im.naturalHeight - r) / 2;
  c.drawImage(im, sx, sy, r, r, x, y, s, s);
}

/* a pill label; returns its width */
function pill(c, text, x, y, font, px, fill, ink, align, lw, sh){
  c.font = font; const tw = c.measureText(text).width, h = px * 1.9, w = tw + px * 1.5;
  const x0 = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
  box(c, x0, y, w, h, h / 2, fill, lw || 3, sh || 0);
  c.fillStyle = ink; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, x0 + w / 2, y + h / 2 + px * 0.04); c.textBaseline = 'alphabetic';
  return w;
}

/* framed photo on a cream card with its name, plus a round right/wrong mark if we know the result */
function print(c, im, name, cx, cy, s, rot, mark, fs){
  const m = Math.round(s * 0.07), cw = s + 2 * m, ch = s + 2 * m + fs * 1.75, rad = s * 0.12;
  c.save(); c.translate(cx, cy); c.rotate(rot);
  box(c, -cw / 2, -s / 2 - m, cw, ch, rad, CREAM, 4, 7);
  c.save(); rr(c, -s / 2, -s / 2, s, s, rad * 0.6); c.clip(); coverDraw(c, im, -s / 2, -s / 2, s); c.restore();
  c.strokeStyle = INK; c.lineWidth = 3; rr(c, -s / 2, -s / 2, s, s, rad * 0.6); c.stroke();
  c.fillStyle = INK; c.textAlign = 'center'; c.textBaseline = 'alphabetic';
  let f = fs; do { c.font = `600 ${f}px InstrumentSans, system-ui, sans-serif`; } while (c.measureText(name).width > s && --f > 12);
  c.fillText(name, 0, s / 2 + fs * 1.42);
  if (mark !== null && mark !== undefined){
    const r = s * 0.17, mx = s / 2 - r * 0.2, my = -s / 2 + r * 0.2;
    c.fillStyle = INK; c.beginPath(); c.arc(mx + 4, my + 5, r, 0, 7); c.fill();
    c.fillStyle = mark ? OK : NO; c.beginPath(); c.arc(mx, my, r, 0, 7); c.fill();
    c.strokeStyle = INK; c.lineWidth = 4; c.beginPath(); c.arc(mx, my, r, 0, 7); c.stroke();
    c.strokeStyle = CREAM; c.lineWidth = r * 0.24; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath();
    if (mark){ c.moveTo(mx - r * .42, my + r * .04); c.lineTo(mx - r * .12, my + r * .34); c.lineTo(mx + r * .44, my - r * .3); }
    else { c.moveTo(mx - r * .32, my - r * .32); c.lineTo(mx + r * .32, my + r * .32); c.moveTo(mx + r * .32, my - r * .32); c.lineTo(mx - r * .32, my + r * .32); }
    c.stroke();
  }
  c.restore();
}

window.lsTwinCard = async function(o){
  const w = o.w || 1080, h = o.h || 1350, wide = w > h, R = rnd(1000 + o.score * 17 + (o.res || []).reduce((a, v, k) => a + (v ? 1 << k : 0), 0));
  try { await Promise.all(['900 100px Fraunces', '600 30px InstrumentSans', '800 30px InstrumentSans'].map(f => document.fonts.load(f))); } catch(e) {}
  const [logo, ...ims] = await Promise.all([load(o.logo || '/logo.svg'), ...o.pics.map(p => load(p.src))]);
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const c = cv.getContext('2d');
  c.fillStyle = SUN; c.fillRect(0, 0, w, h);
  const P = Math.round(Math.min(w, h) * (wide ? 0.075 : 0.07));
  const head = px => `900 ${px}px Fraunces, Georgia, serif`;
  const sans = (wt, px) => `${wt} ${px}px InstrumentSans, system-ui, sans-serif`;
  const track = v => { if (c.letterSpacing !== undefined) c.letterSpacing = v; };
  c.textBaseline = 'alphabetic';

  /* brand line */
  const L = P, top = P, ls = wide ? 60 : 76;
  if (logo) c.drawImage(logo, L, top, ls, ls);
  c.fillStyle = INK; c.font = head(wide ? 32 : 40); c.textAlign = 'left';
  c.fillText('Leaf & Spore', L + ls + 16, top + ls * 0.68);
  /* the tag arrives in capitals ("WEEK OF DEC 14"); the brand sets labels in sentence case */
  const tag = String(o.tag || 'Deadly look-alikes').toLowerCase().replace(/^./, m => m.toUpperCase()).replace(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\b/g, m => m[0].toUpperCase() + m.slice(1));
  const tpx = wide ? 20 : 24;
  c.save(); c.translate(w - P, top + ls / 2); c.rotate(-0.035); pill(c, tag, 0, -tpx * 0.95, sans(800, tpx), tpx, CREAM, INK, 'right', 3, 0); c.restore();

  const n = o.n || 5, pics = o.pics, res = o.res || pics.map(() => null);
  const scoreTxt = `${o.score} of ${n}`;
  if (!wide){
    c.textAlign = 'left'; c.fillStyle = INK;
    c.font = head(58); c.fillText(o.lead || 'I spotted', L, 268);
    track('-6px'); c.font = head(236); c.fillText(scoreTxt, L - 8, 462); track('0px');
    c.font = head(58); c.fillText('deadly look-alikes', L, 540);
    /* photos: 3 over 2 */
    const s = 196, gx = 296, row1 = 712, row2 = 968;
    const pos = [[w / 2 - gx, row1], [w / 2, row1], [w / 2 + gx, row1], [w / 2 - gx / 2, row2], [w / 2 + gx / 2, row2]];
    pics.forEach((p, k) => print(c, ims[k], p.name, pos[k][0], pos[k][1], s, (R() - .5) * 0.07, res[k], 25));
    c.textAlign = 'center'; c.fillStyle = INK; c.font = head(40);
    c.fillText('Could you tell them apart?', w / 2, h - P - 86);
    pill(c, 'leafandspore.com', w / 2, h - P - 56, sans(800, 30), 30, RED, CREAM, 'center', 4, 5);
  } else {
    c.textAlign = 'left'; c.fillStyle = INK;
    c.font = head(42); c.fillText(o.lead || 'I spotted', L, 226);
    track('-4px'); c.font = head(176); c.fillText(scoreTxt, L - 6, 376); track('0px');
    c.font = head(42); c.fillText('deadly look-alikes', L, 438);
    c.font = head(28); c.fillText('Could you tell them apart?', L, h - P - 62);
    pill(c, 'leafandspore.com', L, h - P - 44, sans(800, 23), 23, RED, CREAM, 'left', 3, 4);
    const s = 150, x0 = 778, gx = 186, y1 = 252, y2 = 462;
    const pos = [[x0 - gx / 2, y1], [x0 + gx / 2, y1], [x0 + gx * 1.5, y1], [x0, y2], [x0 + gx, y2]];
    pics.forEach((p, k) => print(c, ims[k], p.name, pos[k][0], pos[k][1], s, (R() - .5) * 0.08, res[k], 18));
  }
  return cv;
};
})();
