{
const C = window.COURSE, L = C.lessons;
const OFFL = { state: 'off', n: 0, total: 0 };
/* text color on a colored banner: white, or dark green when white would be hard to read */
function inkOn(hex) {
  const lum = h => { const c = [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16) / 255).map(v => v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4)); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; };
  const L0 = lum(hex); return (1.05 / (L0 + .05)) >= 4.5 ? '#ffffff' : '#14201a';
}
let ORDER = [];
const REVIEW_UNIT = { title: 'Daily review', color: '#59a966', dark: '#3b7f45', lessons: ['__review'], level: 'Review' };
const TWIN_UNIT = { title: 'Look-alikes', color: '#b5523b', dark: '#8a3a28', lessons: ['__twins'], level: 'Review' };
const unitOf = id => id === '__review' ? REVIEW_UNIT : id === '__twins' ? TWIN_UNIT : C.units.find(u => u.lessons.includes(id));
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
/* names: keep hyphenated words whole at line ends (no "jack-o’-" / "lantern" split) */
/* Dec 29 polish: a genus named alone in brackets, "(Gyromitra)" or "(Hydnellum, Sarcodon)", is Latin too, so italic like "(Genus species)" */
const GENERA = 'Gyromitra|Suillus|Peniophora|Cortinarius|Hydnellum|Sarcodon';
const escName = s => esc(s).replace(/\(((?:[A-Z][a-z]+|[A-Z]\.) [a-z]+)\)/g, '(<i class="lt">$1</i>)').replace(new RegExp(`\\(((?:${GENERA})(?:, (?:${GENERA}))*)\\)`, 'g'), '(<i class="lt">$1</i>)').replace(/[^\s-]+(?:-[^\s-]+)+/g, m => `<span style="white-space:nowrap">${m}</span>`);
const andList = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
/* lesson names inside a sentence: "The golden rules, how mushrooms live and myths that poison people" */
const lcName = t => /^(Pacific|Western|Eastern|American|Caesar’s|Smith’s|Zeller’s|Douglas|Hygrophorus)\b/.test(t) ? t : t.charAt(0).toLowerCase() + t.slice(1);
/* Subtitles (Dec 20 polish): italic only for Latin names; dot-joined lists and capitalised tree lists read as sentences */
const isLatin = (l, s) => l.kind === 'species' || /^[A-Z][a-z]+ and [A-Z][a-z]+$/.test(s || '');
const subLine = (l, s) => { s = String(s || ''); if (s.includes(' \u00b7 ')) return andList(s.split(' \u00b7 ').map((x, i) => i ? lcName(x) : x));
  if (l.kind !== 'tree' || !s.includes(', ')) return s; const a = s.split(', ').map((x, i) => i && !/^(American|California|Pacific|Sitka|Monterey|Bishop|Jeffrey|Engelmann|Gambel|Douglas)\b/.test(x) ? x.charAt(0).toLowerCase() + x.slice(1) : x);
  return / (and|or) /.test(a[a.length - 1]) ? a.join(', ') : andList(a); };
/* Dec 28 polish, third run: a plain subtitle keeps each tree or item whole at a line end ("California black / oak" split on phones) */
const subHTML = (l, s) => { const t = subLine(l, s); if (isLatin(l, s)) return esc(t); return t.split(/(, | and )/).map((x, i) => i % 2 || x.length > 30 ? esc(x) : `<span class="nw">${esc(x)}</span>`).join(''); };
const flameTo = n => { const f = $('#streak'); if (!f || f.textContent === String(n)) return; f.textContent = n; f.parentNode.classList.remove('bump'); void f.offsetWidth; f.parentNode.classList.add('bump'); };
const nameList = a => { const x = andList(a.map(t => lcName(t).replace(' head and comb', ' head or comb'))); return x.charAt(0).toUpperCase() + x.slice(1); };
const NUMW = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
const capW = n => { const w = NUMW[n]; return w ? w[0].toUpperCase() + w.slice(1) : String(n); };   /* Jan 2 polish: "Five cards today", "Three lessons are starting to fade" at the start of a line */
const KEY = 'ls_course_v1';
/* Preview mode (every lesson open) is for drafting only: available off leafandspore.com, or with ?preview in the address */
const PREVIEW_OK = location.hostname !== 'leafandspore.com' || /[?&]preview/.test(location.search);
let S = (() => { try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.done) return s; } catch (e) {} return null; })() || { done: {}, xp: 0, streak: 0, last: null, preview: PREVIEW_OK, snd: true };
if (!PREVIEW_OK) S.preview = false;
if (S.region && !('onb' in S)) S.onb = 1; /* people who started before the new onboarding */
if (!S.days && S.last) S.days = Array.from({ length: Math.min(S.streak || 1, 40) }, (_, i) => { const d = new Date(S.last); d.setDate(d.getDate() - i); return d.getTime(); }).reverse(); /* and before the week strip */
if (!S.best) S.best = S.streak || 0;
/* Safety agreement: asked once before the first lesson (or at sign up). Kept on this device under its own key so
   "Reset progress" doesn't clear it, and copied into the course record so it saves to the account too. */
const SAFE_KEY = 'ls_safety_v1';
const SAFE_V = 2;   /* bump to ask everyone to agree again after an important change to the terms (v2: Dec 16 2026 terms) */
const safeOk = s => !!(s && s.at && (s.v || 1) >= SAFE_V);
const safeGet = () => { try { const s = JSON.parse(localStorage.getItem(SAFE_KEY)); if (safeOk(s)) return s; } catch (e) {} return null; };
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
const REGIONS = C.regions || [{ id: 'pac', name: 'Pacific Coast', units: C.units }];
const regionOf = id => REGIONS.find(r => r.id === id);
function setRegion(id) { const r = regionOf(id) || REGIONS[0]; const changed = S.region !== r.id; S.region = r.id; save(); if (changed && window.lsT) lsT('region/' + r.id, r.name); C.units = r.units; ORDER = C.units.flatMap(u => u.lessons); if (changed && typeof saveOffline === 'function' && OFFL.state !== 'off') saveOffline(); }
if (S.region) setRegion(S.region); else { C.units = REGIONS[0].units; ORDER = C.units.flatMap(u => u.lessons); }
/* ---------- works without signal: save the region's lessons and photos on the phone ---------- */
function regionFiles(r) {
  const t = JSON.stringify(r) + r.units.flatMap(u => u.lessons).map(id => JSON.stringify(L[id] || '')).join('');
  return [...new Set(t.match(/img\/[A-Za-z0-9_\/.\-]+\.(?:jpg|webp|png|svg)/g) || [])];
}
function saveOffline() {
  if (!('serviceWorker' in navigator) || !S.region) return;
  navigator.serviceWorker.ready.then(reg => {
    const r = regionOf(S.region), files = regionFiles(r);
    OFFL.state = 'saving'; OFFL.n = 0; OFFL.total = files.length; OFFL.region = r.id; offlineNote();
    reg.active && reg.active.postMessage({ type: 'save-region', region: r.id, files });
  }).catch(() => {});
}
function offlineNote() {
  const el = document.getElementById('offnote'); if (!el) return;
  const r = regionOf(S.region);
  el.textContent = OFFL.state === 'saved' ? `Saved on this phone: the ${r.name} course works without signal.`
    : OFFL.state === 'saving' ? `Saving the ${r.name} course for use without signal… ${Math.round(100 * OFFL.n / Math.max(1, OFFL.total))}%`
    : 'Add Leaf & Spore to your home screen to use it without signal.';
}
try {
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('sw.js').then(() => saveOffline()).catch(() => {});
    navigator.serviceWorker.addEventListener('message', e => {
      const d = e.data || {}; if (d.type !== 'saved' || d.region !== S.region) return;
      OFFL.n = d.n; OFFL.total = d.total; OFFL.state = d.n >= d.total ? 'saved' : 'saving'; offlineNote();
    });
  }
} catch (e) {}
const today = () => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); };
/* ---------- spores, streak, rain days and the week's total: every way of earning goes through earn() ---------- */
const DAY = 864e5;
const dayGap = (a, b) => Math.round((a - b) / DAY); /* rounded, so clock changes don't break a streak */
/* the week starts Monday (UTC, so a shared board agrees everywhere) */
const weekId = () => { const d = new Date(); return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - (d.getUTCDay() + 6) % 7)).toISOString().slice(0, 10); };
/* the streak as it stands right now: 0 once a day has been missed with no rain day to cover it */
function streakNow() {
  if (!S.last) return 0; const g = dayGap(today(), S.last);
  return g <= 1 || (g === 2 && S.frz > 0) ? S.streak : 0;
}
const weekXP = () => (S.wk && S.wk.k === weekId() ? S.wk.xp : 0);
function earn(n) {
  const t = today(), out = { rain: false, used: false };
  if (S.last !== t) {
    const g = S.last ? dayGap(t, S.last) : 0;
    if (g === 1) S.streak = (S.streak || 0) + 1;
    else if (g === 2 && S.frz > 0) { S.frz--; S.streak++; S.rain = [...(S.rain || []), t - DAY].slice(-10); out.used = true; }
    else S.streak = 1;
    S.last = t; S.days = [...(S.days || []), t].slice(-40);
    if (S.streak % 7 === 0 && (S.frz || 0) < 2) { S.frz = (S.frz || 0) + 1; out.rain = true; }
  }
  S.best = Math.max(S.best || 0, S.streak);
  S.xp += n;
  const k = weekId(); if (!S.wk || S.wk.k !== k) S.wk = { k, xp: 0 }; S.wk.xp += n; S.bwk = Math.max(S.bwk || 0, S.wk.xp);
  save(); return out;
}
const SKIP = { some: ['Beginner'], pro: ['Beginner', 'Intermediate'] };
const basicsDone = () => (C.units[0] ? C.units[0].lessons.every(id => S.done[id]) : true);
const isOpen = id => S.preview || ORDER.indexOf(id) === 0 || !!S.done[ORDER[ORDER.indexOf(id) - 1]]
  || (!!SKIP[S.level] && basicsDone() && SKIP[S.level].includes((unitOf(id) || {}).level));
const nextUp = () => ORDER.find(id => !S.done[id]) || ORDER[0];
const app = $('#app'), dock = $('#dock');

/* ---------- sound, buzz, bursts (from the sample) ---------- */
let AC = null;
function sfx(kind) {
  if (!S.snd) return;
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    const seq = { ok: [[660, .07], [880, .12]], combo: [[660, .06], [880, .06], [1175, .14]], no: [[220, .16], [180, .2]], flip: [[520, .05]], win: [[523, .1], [659, .1], [784, .1], [1047, .3]] }[kind] || [];
    let t = AC.currentTime;
    for (const [f, d] of seq) { const o = AC.createOscillator(), g = AC.createGain(); o.type = kind === 'no' ? 'square' : 'triangle'; o.frequency.value = f;
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.12, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + d);
      o.connect(g).connect(AC.destination); o.start(t); o.stop(t + d + .02); t += d * .9; }
  } catch (e) {}
}
const buzz = ms => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} };
function burst(x, y, n = 14) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const cols = ['#e59d43', '#ff9f43', '#67c477', '#ede5d6'];
  for (let i = 0; i < n; i++) {
    const d = document.createElement('i'); d.className = 'burst'; d.style.background = cols[i % 4]; d.style.left = x + 'px'; d.style.top = y + 'px';
    const a = Math.random() * Math.PI * 2, v = 40 + Math.random() * 70, s = .5 + Math.random();
    document.body.append(d);
    d.animate([{ transform: 'translate(-50%,-50%) scale(' + s + ')', opacity: 1 }, { transform: `translate(${Math.cos(a) * v - 5}px,${Math.sin(a) * v + 30}px) scale(0)`, opacity: 0 }], { duration: 650 + Math.random() * 300, easing: 'cubic-bezier(.2,.7,.4,1)' }).onfinish = () => d.remove();
  }
}
function toast(t) { let el = $('#toast'); if (!el) { el = document.createElement('div'); el.id = 'toast'; el.className = 'toast'; document.body.append(el); } el.textContent = t; el.classList.add('on'); clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('on'), 2200); }

/* ---------- home: the course map ---------- */
const LOCK = '<svg viewBox="0 0 24 24"><path d="M7 11V8a5 5 0 0 1 10 0v3M6 11h12v9H6z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/></svg>';
const TICK = '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
let tab = 'course';
/* Cards tab: one group per unit, with "part 2" units folded into the unit before them (Dec 19 polish) */
/* Dec 23 polish: inside its own group a review card drops the group name ("Review", "Review, part 2"); the aria-label keeps the full title */
function cardName(l, gt) { const m = l.kind === 'review' && l.title.indexOf(gt) === 0 && /^(?:, part (\d+))?: review$/i.exec(l.title.slice(gt.length)); return m ? 'Review' + (m[1] ? ', part ' + m[1] : '') : l.title; }
/* Cards tab picture. A general tree lesson (no round photo of its own) whose picture is already on another card in the region
   shows the first photo from its own steps that no other card uses (Pacific “Conifer or hardwood?” had the oak lesson’s photo). */
function cardPic(l) { const img = l.stk || l.round || l.hero; if (l.kind !== 'tree' || l.round || l.stk) return img;
  const shown = id => { const o = L[id], of = o.kind === 'find' && L[o.of || id.replace('+find', '')]; return of && of.stk && /^img\/(trees|inat\/tree_x)/.test(o.round || '') ? of.stk : o.stk || o.round || o.hero; };
  const used = new Set(ORDER.filter(id => L[id] !== l).map(shown)); if (!used.has(img)) return img;
  return (JSON.stringify(l.steps || []).match(/img\/[^"]+?\.jpe?g/g) || []).find(p => !used.has(p)) || img; }
function cardGroups() { const gs = []; C.units.forEach(u => { const m = /^(.*), part \d+$/.exec(u.title), last = gs[gs.length - 1]; if (m && last && last.title === m[1]) last.ids.push(...u.lessons); else gs.push({ title: u.title, ids: [...u.lessons] }); }); return gs; }
function home() {
  if (!S.region || !S.onb) { if (!S.region && !/[?&]go\b/.test(location.search)) welcome(); else if (!S.region) pickRegion(true); else pickLevel(); return; }
  dock.hidden = true; app.classList.add('home'); document.body.classList.remove('celebrating'); document.title = 'Leaf & Spore course';
  const doneN = ORDER.filter(id => S.done[id]).length, nx = nextUp();
  const cards = ORDER.filter(id => S.done[id]);
  app.innerHTML = `
  <header class="mtop">
    <div class="brand"><img src="img/mark.png" alt="">Leaf &amp; Spore</div>
    <button class="regchip" id="regchip" aria-label="Region: ${esc(regionOf(S.region).name)}. Change region">${esc(regionOf(S.region).short || regionOf(S.region).name)}<svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
    <button class="pill flame${S.last === today() ? '' : ' cold'}" data-you aria-label="Day streak: ${streakNow()}. See your progress"><svg><use href="#i-fire"/></svg>${streakNow()}</button>
    <button class="pill sp" data-you aria-label="Spores earned: ${S.xp}. See your progress"><svg><use href="#i-spore"/></svg>${S.xp.toLocaleString()}</button>
  </header>
  <div class="mscroll" id="mscroll">${tab === 'field' ? '<div id="field"></div>' : tab === 'you' ? '<div id="you"></div>' : tab === 'course' ? `${reviewCard()}${twinCard()}${foundingCard(doneN)}<div id="lsinstall"></div><p class="draftnote">${doneN} of ${ORDER.length} lessons done</p><div id="units"></div>
    <div class="settings">${PREVIEW_OK ? `<label class="pv"><input type="checkbox" id="pv" ${S.preview ? 'checked' : ''}> <span><b>Preview: open every lesson</b><br><small>Turn off to play in order, the way learners will.</small></span></label>` : ''}
    <button class="reset" id="chreg">Change region (${esc(regionOf(S.region).name)})</button>
    <div id="wkbox">${S.subbed ? `<p class="draftnote">You signed up for the weekly email.</p>` : `<button class="reset" id="wk">Get the weekly email for your region</button>`}</div>
    <button class="reset" id="rs">Reset progress</button>
    <div class="acct" id="acct"></div>
    <p class="draftnote cfoot"><a href="../">Leaf &amp; Spore home</a><a href="../terms/">Terms</a><a href="../privacy/">Privacy</a></p></div>` : `
    <h2 class="ctitle">Your cards</h2><p class="draftnote">${cards.length} of ${ORDER.length} collected${cards.length ? '' : '. Finish a lesson to collect its card.'}</p>
    ${cardGroups().map(g => { const n = g.ids.filter(id => S.done[id]).length; return `<section class="bgroup"><h3 class="bhead">${esc(g.title)}<small${n === g.ids.length ? ' class="all"' : ''}>${n === g.ids.length ? 'All ' + n : n + ' of ' + g.ids.length}</small></h3><div class="binder">${g.ids.map(id => { const l = L[id], img = cardPic(l), got = !!S.done[id];
      const of = l.kind === 'find' && L[l.of || id.replace('+find', '')], duo = of && of.stk && /^img\/(trees|inat\/tree_x)/.test(l.round || ''); /* where to look: the mushroom, with its tree as a small round photo */
      return `<button class="mini${got ? '' : ' locked'}${l.stk || duo ? '' : ' photo'}" data-id="${id}" aria-label="${esc(l.title)}${got ? '' : ', not collected yet'}">${l.kind === 'review' ? `<span class="rvic" style="--c:${unitOf(id).color};--cd:${unitOf(id).dark}">${REVIEW_ICON}</span>` : l.fan ? `<span class="fan">${l.fan.map((f, j) => `<img src="${f}" alt="" style="--r:${(j - 1) * 14}deg">`).join('')}</span>` : duo ? `<span class="duo"><img src="${of.stk}" alt=""><img class="dtree" src="${l.round}" alt=""></span>` : `<img src="${img}" alt="">`}<b>${got ? escName(cardName(l, g.title)).replace(/: where to look$/, ': <span class="nw">where to look</span>') : '?'}</b></button>`; }).join('')}</div></section>`; }).join('')}`}
  </div>
  <nav class="tabbar" aria-label="Sections">
    <button data-t="course"${tab === 'course' ? ' aria-current="page"' : ''}><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M8 27c6-2 2-7 8-9s3-8 9-11" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-dasharray="1 5.5"/><circle cx="8" cy="27" r="3.2" fill="var(--gold)"/><circle cx="25" cy="7" r="3.2" fill="currentColor"/></svg>Learn</button>
    <button data-t="cards"${tab === 'cards' ? ' aria-current="page"' : ''}><svg viewBox="0 0 32 32" aria-hidden="true"><rect x="5" y="7" width="15" height="20" rx="3" transform="rotate(-10 12 17)" fill="currentColor" opacity=".35"/><rect x="11" y="5" width="15" height="20" rx="3" fill="var(--gold)" stroke="currentColor" stroke-width="2"/></svg>Cards</button>
    <button data-t="field"${tab === 'field' ? ' aria-current="page"' : ''}><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 29s-9-8.4-9-15a9 9 0 0 1 18 0c0 6.6-9 15-9 15z" fill="var(--gold)" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><circle cx="16" cy="14" r="3.4" fill="currentColor"/></svg>Field</button>
    <button data-t="you"${tab === 'you' ? ' aria-current="page"' : ''}><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M11 17l-3 11 8-4 8 4-3-11" fill="currentColor" opacity=".35"/><circle cx="16" cy="12" r="8.5" fill="var(--gold)" stroke="currentColor" stroke-width="2"/><path d="M12.4 12.3l2.6 2.6 4.8-5.2" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>You</button>
  </nav>`;
  app.querySelectorAll('[data-you]').forEach(b => b.onclick = () => { tab = 'you'; sfx('flip'); home(); });
  app.querySelectorAll('.tabbar button').forEach(b => b.onclick = () => { tab = b.dataset.t; sfx('flip'); home(); });
  const rc = $('#regchip'); if (rc) rc.onclick = () => pickRegion(); const cr = $('#chreg'); if (cr) cr.onclick = () => pickRegion();
  const wk = $('#wk'); if (wk) wk.onclick = () => { const b = $('#wkbox'); b.innerHTML = mailForm(true); wireMail(b.querySelector('#cmail'), null, 'course-cards-tab'); b.querySelector('#cmem').focus(); };
  const fx = $('#fdx'); if (fx) fx.onclick = () => { S.fdx = Date.now(); save(); home(); };
  const rg = $('#revgo'); if (rg) rg.onclick = () => { sfx('ok'); startReview(); };
  const tg = $('#twgo'); if (tg) tg.onclick = () => { sfx('ok'); startTwins(); };
  if (tab === 'course') { if (window.LSInstall && (doneN > 0 || /[?&]install/.test(location.search) || LSInstall.inApp)) LSInstall.mount($('#lsinstall'), 'course'); buildTrail(nx); }
  if (tab === 'field') { buildField(); offlineNote(); const cc = $('.chal'); if (cc) wirePhotos(cc, challengeDone); }
  if (tab === 'you') buildYou();
  app.querySelectorAll('.mini').forEach(b => b.onclick = () => { if (!S.done[b.dataset.id] && !isOpen(b.dataset.id)) { toast('That lesson isn\u2019t open yet.'); return; } start(b.dataset.id); });
  const pv = $('#pv'); if (pv) pv.onchange = () => { S.preview = pv.checked; save(); home(); };
  const rs = $('#rs'); if (rs) { let armed = false; rs.onclick = () => { if (!armed) { armed = true; rs.textContent = 'Tap again to clear progress'; return; } S = { done: {}, xp: 0, streak: 0, last: null, preview: S.preview, snd: S.snd, nick: S.nick, lb: S.lb }; save(); if (window.__lsSync) __lsSync.reset(); home(); }; }
  acctBox();
}
const OFF = [0, -0.32, -0.46, -0.3, 0, 0.3, 0.46, 0.3];
function buildTrail(nx) {
  const box = $('#units'), sc = $('#mscroll'); let k = 0;
  const W = box.clientWidth, step = 172;
  for (const u of C.units) {
    const anyOpen = u.lessons.some(id => S.done[id] || isOpen(id));
    const b = document.createElement('div'); b.className = 'ubanner' + (anyOpen ? '' : ' lock'); if (anyOpen) b.style.cssText = `--ub:${u.color};--ubd:${u.dark};--ut:${inkOn(u.color)};--lvbg:${inkOn(u.color) === '#ffffff' ? 'rgba(0,0,0,.12)' : 'rgba(255,255,255,.35)'}`;
    b.innerHTML = `<small>Unit ${C.units.indexOf(u) + 1}</small><b>${esc(u.title).replace(/ (\d+)$/, '&nbsp;$1')}</b><span class="lv">${esc(u.level === 'Everyone first' ? 'All levels' : u.level)}</span><div class="stk">${u.stk.map(s => `<img src="${s}" alt="">`).join('')}</div>`;
    box.append(b);
    const tr = document.createElement('div'); tr.className = 'trail'; tr.style.height = (u.lessons.length * step + 30) + 'px';
    const pts = [];
    u.lessons.forEach((id, i) => {
      const l = L[id], done = !!S.done[id], open = isOpen(id), now = id === nx && !done;
      const st = done ? 'done' : now ? 'now' : open ? 'open' : 'lock';
      const x = Math.min(W - 62, Math.max(62, W / 2 + OFF[(k++) % 8] * W * .84)), y = i * step + 56; pts.push([x, y + 43]);
      const btn = document.createElement('button'); btn.className = 'node ' + st + (l.fan ? ' review' : '') + (now && x > W / 2 ? ' bl' : ''); /* bl: the NEXT tag goes on the left, where there is room */ btn.style.left = x + 'px'; btn.style.top = y + 'px';
      if (st !== 'lock') btn.style.cssText += `--c:${u.color};--cd:${u.dark}`;
      const img = l.kind === 'review' ? REVIEW_ICON.replace('<svg ', '<svg class="s icon" ')
        : l.fan ? l.fan.map((f, j) => `<img class="s" src="${f}" alt="" style="--r:${(j - (l.fan.length - 1) / 2) * 16}deg;margin-left:${(j - (l.fan.length - 1) / 2) * 20}px;width:64px;height:64px">`).join('')
        : l.stk ? `<img class="s" src="${l.stk}" alt="" style="--r:${i % 2 ? 6 : -6}deg">` : `<img class="s round" src="${l.round || l.hero}" alt="">`;
      btn.innerHTML = `<span class="coin"></span>${img}${done ? `<span class="tick">${TICK}</span>` : ''}${now ? `<span class="bubble">${doneAny() ? 'NEXT' : 'START'}</span>` : ''}<span class="name">${l.kind === 'find' ? `Where to look<small>${escName(l.title.replace(/: where to look$/, ''))}</small>` : esc(l.kind === 'review' ? 'Unit review' : l.title)}</span>`;
      btn.setAttribute('aria-label', `${l.title}${done ? ', done' : st === 'lock' ? ', locked' : ''}`);
      btn.onclick = () => {
        if (st === 'lock') { btn.animate([{ transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'none' }], { duration: 280 }); buzz([20, 30, 20]); toast(`Finish “${L[ORDER[ORDER.indexOf(id) - 1]].title}” first.`); return; }
        sfx('flip'); start(id);
      };
      tr.append(btn);
    });
    const d = pts.map((p, i) => i ? ` Q ${(pts[i - 1][0] + p[0]) / 2 + (p[0] > pts[i - 1][0] ? -30 : 30)} ${(pts[i - 1][1] + p[1]) / 2} ${p[0]} ${p[1]}` : `M ${p[0]} ${p[1]}`).join('');
    tr.insertAdjacentHTML('afterbegin', `<svg class="path" aria-hidden="true"><path d="${d}" fill="none" stroke="var(--line)" stroke-width="10" stroke-linecap="round" stroke-dasharray="0.1 20"/></svg>`);
    box.append(tr);
  }
  /* lesson names near the edge slide inward so they are never cut off (measured after layout, and again once the fonts are in) */
  const fit = () => { const bx = box.getBoundingClientRect(), ns = [...box.querySelectorAll('.node .name')]; ns.forEach(e => e.style.removeProperty('--dx'));
    const dx = ns.map(e => { const r = e.getBoundingClientRect(); return r.left < bx.left + 6 ? bx.left + 6 - r.left : r.right > bx.right - 6 ? bx.right - 6 - r.right : 0; });
    ns.forEach((e, i) => { if (dx[i]) e.style.setProperty('--dx', dx[i].toFixed(1) + 'px'); }); };
  fit(); if (document.fonts && document.fonts.status !== 'loaded') document.fonts.ready.then(() => { if (box.isConnected) fit(); });
  requestAnimationFrame(() => { const n = box.querySelector('.node.now'); if (n) sc.scrollTop = Math.max(0, n.offsetTop + n.parentNode.offsetTop - sc.clientHeight * .45); });
}
const REVIEW_ICON = '<svg viewBox="0 0 48 48" aria-hidden="true"><rect x="9" y="12" width="22" height="28" rx="4" transform="rotate(-12 20 26)" fill="#ffffff" opacity=".55"/><rect x="17" y="9" width="22" height="28" rx="4" transform="rotate(8 28 23)" fill="#ffffff" opacity=".8"/><rect x="13" y="11" width="22" height="28" rx="4" fill="#ffffff"/><path d="M19 25.5l3 3 6-6.5" fill="none" stroke="var(--c)" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const doneAny = () => ORDER.some(id => S.done[id]);


/* ---------- region picker ---------- */
/* ---------- where am I: real state lines (states.js, loaded only when asked) ---------- */
const STATE_REGION = {};
[['pac','California,Oregon,Washington,Alaska'],['mtn','Idaho,Montana,Wyoming,Colorado,Utah,Nevada'],['sw','Arizona,New Mexico'],
 ['mw','Minnesota,Wisconsin,Michigan,Iowa,Illinois,Indiana,Ohio,Missouri,Kansas,Nebraska,North Dakota,South Dakota'],
 ['ne','Maine,New Hampshire,Vermont,Massachusetts,Rhode Island,Connecticut,New York,New Jersey,Pennsylvania,Delaware,Maryland,District of Columbia'],
 ['se','Virginia,West Virginia,Kentucky,Tennessee,North Carolina,South Carolina,Georgia,Florida,Alabama,Mississippi,Louisiana,Arkansas,Texas,Oklahoma']
].forEach(([r, l]) => l.split(',').forEach(s => STATE_REGION[s] = r));
function inRing(x, y, a) {
  let c = false;
  for (let i = 0, j = a.length - 2; i < a.length; j = i, i += 2) {
    const xi = a[i], yi = a[i + 1], xj = a[j], yj = a[j + 1];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c;
  }
  return c;
}
function stateAt(lat, lon) {
  const x = lon * 100, y = lat * 100;
  for (const [name, rings] of window.US_STATES) { let c = false; for (const r of rings) if (inRing(x, y, r)) c = !c; if (c) return name; }
  // just off a coast or a border line: take the nearest outline within about 40 km
  let best = null, bd = 40 * 40;
  for (const [name, rings] of window.US_STATES) for (const r of rings) for (let i = 0; i < r.length; i += 2) {
    const dx = (r[i] - x) * Math.cos(lat * Math.PI / 180), dy = r[i + 1] - y, d = dx * dx + dy * dy;
    if (d < bd) { bd = d; best = name; }
  }
  return best;
}
// returns a region id, 'hi' for Hawaii, 'other' for US territories, or null outside the US
function regionAt(lat, lon) {
  const st = stateAt(lat, lon);
  if (!st) return null;
  if (st === 'Hawaii') return 'hi';
  if (st === 'Texas' && lon < -103 && lat < 32.1) return 'sw';   // far West Texas: El Paso and the Trans-Pecos mountains
  return STATE_REGION[st] || 'other';
}
function loadStates() {
  if (window.US_STATES) return Promise.resolve();
  return new Promise((res, rej) => { const sc = document.createElement('script'); sc.src = 'states.js'; sc.onload = res; sc.onerror = rej; document.head.append(sc); });
}
function pickRegion(first) {
  dock.hidden = true; app.classList.add('home'); document.body.classList.remove('celebrating');
  app.innerHTML = `<div class="mscroll rpick">${first ? obTop(1) : ''}
    <div class="rhead"><img src="img/stickers/oyster.webp" alt=""><h1>${first ? 'Where do you forage?' : 'Change region'}</h1>
    <p>Each region has its own lessons, with the mushrooms and trees that grow there.</p></div>
    <button class="locbtn" id="loc"><svg viewBox="0 0 24 24"><path d="M12 22s-7-6.6-7-12a7 7 0 0 1 14 0c0 5.4-7 12-7 12z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/><circle cx="12" cy="10" r="2.6" fill="currentColor"/></svg>Use my location</button>
    <p class="locmsg" id="locmsg" aria-live="polite"></p>
    <div class="rlist">${REGIONS.map(r => `<button class="rcard${S.region === r.id ? ' on' : ''}" data-r="${r.id}" style="--ub:${r.color};--ubd:${r.dark};--ut:${inkOn(r.color)}">
      <img src="${r.stk}" alt=""><span><b>${esc(r.name)}</b><small>${esc(r.states)}</small></span></button>`).join('')}</div>
    ${first ? '' : '<button class="reset" id="rcancel">Cancel</button>'}
    <p class="draftnote" style="margin-top:18px">Your progress on shared lessons carries over between regions. Hawaii isn\u2019t covered yet. Most of its mushrooms are different from the mainland\u2019s.</p></div>`;
  app.querySelectorAll('.rcard').forEach(b => b.onclick = () => { sfx('ok'); setRegion(b.dataset.r); tab = 'course'; if (first && !S.onb) pickLevel(); else home(); });
  obBack(() => welcome());
  const c = $('#rcancel'); if (c) c.onclick = () => home();
  $('#loc').onclick = () => {
    const m = $('#locmsg'); m.textContent = 'Finding you…';
    try {
      navigator.geolocation.getCurrentPosition(p => loadStates().then(() => {
        const id = regionAt(p.coords.latitude, p.coords.longitude);
        if (id === 'hi') { m.textContent = 'Looks like you\u2019re in Hawaii. It isn\u2019t covered yet, but you can still take any region\u2019s course.'; return; }
        if (!id || id === 'other') { m.textContent = 'Looks like you\u2019re outside the areas this course covers. You can still pick any region below.'; return; }
        const r = regionOf(id);
        const st = stateAt(p.coords.latitude, p.coords.longitude);
        m.textContent = `You\u2019re in ${st === 'District of Columbia' ? 'Washington, D.C.' : st}, so your region is ${r.name}. Tap it below to confirm, or pick another.`;
        app.querySelectorAll('.rcard').forEach(b => b.classList.toggle('on', b.dataset.r === id));
        app.querySelector(`.rcard[data-r="${id}"]`).scrollIntoView({ block: 'center', behavior: 'smooth' });
      }).catch(() => { m.textContent = 'Couldn\u2019t work out your region. Pick it below.'; }), () => { m.textContent = 'Couldn’t get your location. Pick your region below.'; }, { timeout: 8000, maximumAge: 600000 });
    } catch (e) { m.textContent = 'Couldn’t get your location. Pick your region below.'; }
  };
}
/* ---------- spaced review: brings back mushrooms you're starting to forget ---------- */
const GAPS = [1, 3, 7, 16, 35];
let MISSED = new Set();
const hasQuiz = id => L[id] && L[id].steps && L[id].steps.some(x => x.t === 'quiz') && L[id].kind !== 'review';
function nextDue(id) { const r = (S.rv || {})[id], d = S.done[id]; return r ? r.next : (d && d.at ? d.at + DAY : Infinity); }
function dueList() { const now = Date.now(); return ORDER.filter(id => S.done[id] && hasQuiz(id) && nextDue(id) <= now).sort((a, b) => nextDue(a) - nextDue(b)); }
function startReview() {
  const due = dueList().slice(0, 4); if (!due.length) return;
  const shuf = a => a.map(x => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map(x => x[1]);
  const qs = [];
  due.forEach(id => shuf(L[id].steps.filter(x => x.t === 'quiz')).slice(0, due.length < 3 ? 2 : 1).forEach(q => qs.push({ ...q, src: id, kicker: L[id].title })));
  const sw = L[due[0]].steps.find(x => x.t === 'swipe');
  const steps = [{ t: 'intro' }, ...shuf(qs).slice(0, 5), ...(sw ? [{ ...sw, src: due[0] }] : []), { t: 'finish' }];
  L.__review = { id: '__review', title: 'Daily review', latin: nameList(due.map(id => L[id].title)), level: 'Review', kind: 'review', chips: [`${steps.length - 2} questions`, '', ''],
    blurb: 'A few questions from lessons you did a while ago, so they stick. About two minutes.', fan: due.slice(0, 3).map(id => L[id].stk || L[id].round || L[id].hero), steps, credits: [], due };
  MISSED = new Set(); start('__review');
}
function reviewFinish(el) {
  const now = Date.now(); S.rv = S.rv || {};
  const kept = [], again = [];
  LES.due.forEach(id => { const r = S.rv[id] || { n: 0 };
    if (MISSED.has(id)) { r.n = 0; r.next = now + DAY; again.push(id); } else { r.n = Math.min(r.n + 1, GAPS.length - 1); r.next = now + GAPS[r.n] * DAY; kept.push(id); }
    S.rv[id] = r; });
  const r0 = rankOf(S.xp); S.rvn = (S.rvn || 0) + 1; const ev = earn(xp), ups = upsHTML(r0, ev);
  el.innerHTML = `<div class="celebrate"><div class="confetti" aria-hidden="true"></div><div class="cwrap"><div class="eyebrow">Review done</div>
    <div class="artwrap"><span class="fan big">${LES.fan.map((f, j) => `<img src="${f}" alt="" style="--r:${(j - (LES.fan.length - 1) / 2) * 16}deg">`).join('')}</span></div>
    <div class="cname">${again.length ? 'Worth another look' : 'Still sharp'}</div>
    <p class="cwhere">${kept.length ? `Back in a few days:${kept.map(id => `<br>${escName(L[id].title)}`).join('')}` : ''}${again.length ? `${kept.length ? '<br><br>' : ''}Back tomorrow:${again.map(id => `<br>${escName(L[id].title)}`).join('')}` : ''}</p>
    <div class="medals"><div class="medal" style="--m:var(--gold)"><small>Spores</small><b>${xp}</b></div><div class="medal" style="--m:#ff8a3d"><small>Streak</small><b>${S.streak}</b></div></div>${ups}</div></div>`;
  document.body.classList.add('celebrating'); flameTo(S.streak); sfx('win'); buzz([20, 40, 20]);
  sheetState('', '', '', 'Back to the course', true); onGo = () => { tab = 'course'; home(); };
}
function reviewCard() {
  const due = dueList(); if (!due.length) return '';
  const fan = due.slice(0, 3).map(id => [L[id].stk || L[id].round || L[id].hero, !L[id].stk]);
  return `<button class="revcard" id="revgo"><span class="rvfan">${fan.map(([f, ph], j) => `<img${ph ? ' class="ph"' : ''} src="${f}" alt="" style="--r:${(j - (fan.length - 1) / 2) * 14}deg">`).join('')}</span>
    <span><b>Time for a quick review</b><small>${due.length === 1 ? `${esc(L[due[0]].title)} is` : `${capW(due.length)} lessons are`} starting to fade. ${due.length > 4 ? '<span class="nw">Four today,</span> about two minutes.' : 'About two minutes.'}</small></span></button>`;
}
/* ---------- Daily look-alike review (Dec 2026): spaced repetition on each mushroom and its dangerous twin.
   A card is a species lesson the learner has finished plus one Deadly, Harmful or Poisonous look-alike from that lesson's
   look-alike cards. It only uses photos the course already shows, with the labels they carry there. Free: 5 cards a day.
   State: S.lk[key] = { n: box, next: day it's due }, S.lkd = { d: day, n: cards done that day }, S.lkn = sessions done. ---------- */
const TWIN_FREE = 5;
const twinCap = () => TWIN_FREE; /* the one place a paid plan would raise the daily number */
let TRES = {}, TRETRY = new Set();
function twinPool() {
  const seen = new Map();
  Object.keys(S.done).forEach(id => { const l = L[id]; if (!l || l.kind !== 'species' || !l.hero) return;
    l.steps.forEach(s => { if (s.t !== 'lineup') return;
      s.looks.forEach(k => { const key = l.title + '|' + k.name;
        if ((k.cls === 'dead' || k.cls === 'bad') && k.img && k.img !== l.hero && k.name !== l.title && !seen.has(key))
          seen.set(key, { key, id, sp: l.title, spImg: l.hero, stk: l.stk || l.round || l.hero, tw: k.name, twImg: k.img, lvl: k.lvl, dead: k.cls === 'dead', tell: k.tell, vs: k.vs || '', at: S.done[id].at || 0 }); }); }); });
  return [...seen.values()];
}
const twinDay = () => (S.lkd && S.lkd.d === today() ? S.lkd.n : 0);
function twinQueue() {
  const t = today(), lk = S.lk || {}, pool = twinPool();
  const due = pool.filter(c => lk[c.key] && lk[c.key].next <= t).sort((a, b) => lk[a.key].next - lk[b.key].next);
  const fresh = pool.filter(c => !lk[c.key]).sort((a, b) => (b.dead - a.dead) || (a.at - b.at));
  return { pool, list: [...due, ...fresh], left: Math.max(0, twinCap() - twinDay()) };
}
function startTwins() {
  const q = twinQueue(), cards = q.list.slice(0, q.left); if (!cards.length) return;
  const shuf = a => a.map(x => [Math.random(), x]).sort((p, r) => p[0] - r[0]).map(x => x[1]);
  const steps = [{ t: 'intro' }, ...shuf(cards).map((c, i) => ({ t: 'twin', c, mode: i % 2 ? 'photo' : 'name', show: Math.random() < .5 ? 'sp' : 'tw', n: i + 1, of: cards.length })), { t: 'finish' }];
  const fan = [...new Set(cards.map(c => c.stk))].slice(0, 3);
  L.__twins = { id: '__twins', title: 'Look-alike review', latin: nameList([...new Set(cards.map(c => c.sp))]), level: 'Review', kind: 'twins', chips: [`${cards.length} ${cards.length === 1 ? 'card' : 'cards'}`, '', ''],
    blurb: 'Each card is a mushroom from your lessons and the dangerous one it gets mistaken for. Tell them apart, and the ones you miss come back sooner.', fan, steps, credits: [], cards };
  TRES = {}; TRETRY = new Set(); start('__twins');
}
function twinFinish(el) {
  const t = today(); S.lk = S.lk || {};
  const kept = [], again = [];
  LES.cards.forEach(c => { const r = S.lk[c.key] || { n: -1 };
    if (TRES[c.key] === false) { r.n = -1; r.next = t + DAY; again.push(c); } else { r.n = Math.min(r.n + 1, GAPS.length - 1); r.next = t + GAPS[r.n] * DAY; kept.push(c); }
    S.lk[c.key] = r; });
  S.lkd = { d: t, n: twinDay() + LES.cards.length }; S.lkn = (S.lkn || 0) + 1;
  const r0 = rankOf(S.xp), ev = earn(xp), ups = upsHTML(r0, ev), more = twinQueue();
  el.innerHTML = `<div class="celebrate"><div class="confetti" aria-hidden="true"></div><div class="cwrap"><div class="eyebrow">Look-alikes done</div>
    <div class="artwrap"><span class="fan big">${LES.fan.map((f, j) => `<img src="${f}" alt="" style="--r:${(j - (LES.fan.length - 1) / 2) * 16}deg">`).join('')}</span></div>
    <div class="cname">${again.length ? 'Worth another look' : 'Sharp eyes'}</div>
    <p class="cwhere">${kept.length ? `You told ${kept.length === LES.cards.length ? (kept.length === 1 ? 'the pair' : `all ${NUMW[kept.length] || kept.length} pairs`) : `${NUMW[kept.length] || kept.length} of ${NUMW[LES.cards.length] || LES.cards.length} pairs`} apart.` : ''}${again.length ? `${kept.length ? '<br>' : ''}Back tomorrow:${again.map(c => `<br>${escName(c.sp)} or ${escName(midName(c.tw))}`).join('')}` : ''}</p>
    <div class="medals"><div class="medal" style="--m:var(--gold)"><small>Spores</small><b>${xp}</b></div><div class="medal" style="--m:#ff8a3d"><small>Streak</small><b>${S.streak}</b></div></div>${ups}
    <p class="cnext">${more.left && more.list.length ? `${Math.min(more.left, more.list.length)} more ready today` : 'Next look-alike cards tomorrow'}</p></div></div>`;
  document.body.classList.add('celebrating'); flameTo(S.streak); sfx('win'); buzz([20, 40, 20]);
  sheetState('', '', '', 'Back to the course', true); onGo = () => { tab = 'course'; home(); };
}
function twinCard() {
  const q = twinQueue(); if (!q.pool.length) return '';
  const n = Math.min(q.left, q.list.length);
  if (!n) return q.left ? '' : `<div class="twcard off"><span class="twic" aria-hidden="true">${TWIN_ICON}</span><span><b>Look-alikes done for today</b><small>${twinCap()} more cards tomorrow. The ones you miss come back sooner.</small></span></div>`;
  const fan = [...new Set(q.list.slice(0, n).map(c => c.stk))].slice(0, 3);
  return `<button class="twcard" id="twgo"><span class="rvfan">${fan.map((f, j) => `<img src="${f}" alt="" style="--r:${(j - (fan.length - 1) / 2) * 14}deg">`).join('')}</span>
    <span><b>Look-alike review</b><small>${capW(n)} ${n === 1 ? 'card' : 'cards'} today. Tell each mushroom from its dangerous twin.</small></span></button>`;
}
const TWIN_ICON = '<svg viewBox="0 0 48 48"><rect x="6" y="11" width="19" height="26" rx="4" transform="rotate(-8 15 24)" fill="var(--card)" stroke="currentColor" stroke-width="2.4"/><rect x="23" y="11" width="19" height="26" rx="4" transform="rotate(8 33 24)" fill="var(--card)" stroke="currentColor" stroke-width="2.4"/><path d="M15 26l2.6 2.6 4.4-5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
/* ---------- Founding member pre-sale (Dec 2026): a quiet card after a few lessons, linking to /founding/. Nothing is sold in the app
   and nothing in the free course changes. Hidden for 30 days after "Not now", and for good once reserved on this device. ---------- */
function foundingCard(doneN) {
  return ''; /* Dec 15 2026: paused. The course is free; no paid offers in the app or on the site. */
  if (doneN < 3 || S.fres || localStorage.getItem('ls_founding') || (S.fdx && Date.now() - S.fdx < 30 * 864e5)) return '';
  return `<div class="fcard"><p class="kicker">Founding members</p>
    <p><b>Keep $29.99 a year for Plus, for good.</b> Plus is the paid layer we’re planning on top of this course. Reserve the founding price now, with no card. Nothing in the free course changes.</p>
    <div class="frow"><a class="fgo" href="../founding/?from=app">See the offer</a><button class="fno" id="fdx">Not now</button></div></div>`;
}
/* ---------- weekly field challenge: something to look for outside. Never about eating. ---------- */
const CHALLENGES = [
  ['Underneath', 'Find any mushroom and look at its underside without picking it. Gills, pores, ridges or teeth?'],
  ['On wood', 'Find a mushroom or bracket growing on wood. Living tree or dead log?'],
  ['Name the tree', 'Find a mushroom on the ground and name the nearest tree using what you learned.'],
  ['Spore print', 'Pick one mushroom you won’t eat, leave its cap on paper overnight, and note the color.'],
  ['After the rain', 'Go out two or three days after a good rain and count how many kinds of mushroom you see.'],
  ['Ring check', 'Find a mushroom with a ring on its stem. Look at the base too, gently, without picking.'],
  ['Three of a kind', 'Find three mushrooms that look different from each other and photograph each underside.'],
  ['Join the club', 'Look up your nearest mushroom club and its next walk or ID table. Snap the flyer, the page, or the walk itself.']];
const weekKey = () => { const d = new Date(), j = new Date(d.getFullYear(), 0, 1); return d.getFullYear() + '-' + Math.floor(((d - j) / DAY + j.getDay()) / 7); };
const chPhoto = wk => { const f = F.finds.filter(x => x.ch === wk && x.photo).pop(); return f ? f.photo : null; };
/* finishing the week's challenge takes a photo (camera or gallery); it's saved to the finds, labeled with the challenge */
function challengeDone(photo) {
  const wk = weekKey(), c = CHALLENGES[+wk.split('-')[1] % CHALLENGES.length], r0 = rankOf(S.xp);
  const f = { id: null, at: Date.now(), res: 'seen', print: false, photo, loc: null, ch: wk, chn: c[0] }; F.finds.push(f);
  if (!fsave()) { f.photo = null; fsave(); }
  S.ch = S.ch || {}; S.ch[wk] = 1; earn(25); sfx('win'); buzz([20, 40, 20]); home(); toast(gains(r0, 'Challenge done. +25 spores', fieldAwards(f)));
}
function challengeCard() {
  const wk = weekKey(), n = +wk.split('-')[1], c = CHALLENGES[n % CHALLENGES.length], done = (S.ch || {})[wk];
  return `<div class="chal${done ? ' done' : ''}"><p class="kicker">This week’s challenge</p><b>${c[0]}</b><p>${c[1]}</p>
    ${done ? `${chPhoto(wk) ? `<img class="chpic" src="${chPhoto(wk)}" alt="Your photo for this challenge">` : ''}<p class="chdone">Done this week. A new one comes Sunday.</p>` : `<p class="chhow">Snap a photo to finish it.</p>${jPhotoBtns()}`}<p class="chnote">Look, don’t taste. Nothing here means a mushroom is safe to eat.</p></div>`;
}
/* ---------- share card: a picture of a collected card for Instagram or a text ---------- */
async function shareCard(id) {
  const l = L[id]; if (!l) return;
  const W = 1080, H = 1350, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
  const load = src => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = src; });
  try { await Promise.all(['900 80px Newsreader', 'italic 700 40px Newsreader', '800 34px InstrumentSans', '900 30px InstrumentSans'].map(f => document.fonts.load(f))); } catch (e) {}
  /* Poster brand (Dec 16 2026): flat sun yellow, ink type, the sticker with a hard ink shadow */
  const INK = '#1D1714', CREAM = '#FBF3E2';
  const rr = (x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
  const pill = (t, cx, y, px, fill, ink) => { g.font = `800 ${px}px InstrumentSans, sans-serif`; const w = g.measureText(t).width + px * 1.6, h = px * 2;
    g.fillStyle = INK; rr(cx - w / 2 + 5, y + 6, w, h, h / 2); g.fill(); g.fillStyle = fill; rr(cx - w / 2, y, w, h, h / 2); g.fill(); g.strokeStyle = INK; g.lineWidth = 4; rr(cx - w / 2, y, w, h, h / 2); g.stroke();
    g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, cx, y + h / 2 + 2); g.textBaseline = 'alphabetic'; };
  try { await document.fonts.load('900 80px Fraunces'); } catch (e) {}
  g.fillStyle = '#F2C230'; g.fillRect(0, 0, W, H);
  const mark = await load('img/mark.png'); if (mark) g.drawImage(mark, 80, 80, 88, 88);
  g.fillStyle = INK; g.font = '900 46px Fraunces, Georgia, serif'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText('Leaf & Spore', 186, 126);
  const art = await load(l.stk || l.round || l.hero);
  if (art) { const m = 600, r = Math.min(m / art.width, m / art.height), w = art.width * r, h = art.height * r;
    if (!l.stk) { g.fillStyle = INK; g.beginPath(); g.arc(W / 2 + 10, 572, 290, 0, 7); g.fill(); g.save(); g.beginPath(); g.arc(W / 2, 560, 290, 0, 7); g.closePath(); g.clip(); g.drawImage(art, W / 2 - 290, 270, 580, 580); g.restore(); g.strokeStyle = INK; g.lineWidth = 8; g.beginPath(); g.arc(W / 2, 560, 290, 0, 7); g.stroke(); }
    else { g.save(); g.shadowColor = INK; g.shadowBlur = 0; g.shadowOffsetX = 10; g.shadowOffsetY = 13; g.drawImage(art, (W - w) / 2, 560 - h / 2, w, h); g.restore(); } }
  const card = (l.steps.find(x => x.t === 'finish') || {}).card || {};
  pill('Card collected', W / 2, 890, 30, CREAM, INK);
  g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  g.fillStyle = INK; g.font = '900 92px Fraunces, Georgia, serif'; g.fillText(card.name || l.title, W / 2, 1068, W - 120);
  g.font = 'italic 600 40px InstrumentSans, sans-serif'; g.fillText(card.latin || l.latin || '', W / 2, 1126, W - 120);
  const got = ORDER.filter(x => S.done[x]).length;
  g.font = '800 34px InstrumentSans, sans-serif'; g.fillText(`${got} of ${ORDER.length} cards in my collection`, W / 2, 1192);
  pill('leafandspore.com', W / 2, 1228, 32, '#CC3B22', CREAM);
  const blob = await new Promise(r => cv.toBlob(r, 'image/png')); if (!blob) return;
  const name = `leaf-and-spore-${id.replace(/[^a-z0-9_]/gi, '')}.png`, file = new File([blob], name, { type: 'image/png' });
  try { if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], text: `I just learned the ${card.name || l.title} on Leaf & Spore. leafandspore.com` }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); toast('Card saved to your downloads.');
}
/* ---------- account lines under the course map (only when accounts are switched on; see sync.js) ---------- */
function acctBox() {
  const el = $('#acct'), A = window.__lsAcct; if (!el) return;
  if (!A || !A.ready) { el.innerHTML = ''; return; }
  if (!A.user || !window.__lsSync) { el.innerHTML = `<p class="draftnote"><a href="../login/?new">Sign up</a> or <a href="../login/">log in</a> to save your progress across your devices. It\u2019s optional.</p>`; return; }
  el.innerHTML = `<p class="draftnote">Signed in as ${esc(A.user)}. Your progress saves to your account.</p>
    <button class="reset" id="lo">Log out</button><button class="reset" id="del">Delete account</button><p class="draftnote" id="acmsg" role="status"></p>`;
  $('#lo').onclick = () => { $('#lo').textContent = 'Logging out\u2026'; __lsSync.logout(); };
  let armed = false; const d = $('#del');
  d.onclick = async () => {
    if (!armed) { armed = true; d.textContent = 'Tap again to delete your account'; $('#acmsg').textContent = 'This removes your login and the progress saved to it. Progress on this device stays.'; return; }
    d.disabled = true; d.textContent = 'Deleting\u2026';
    if (!(await __lsSync.remove())) { d.disabled = false; armed = false; d.textContent = 'Delete account'; $('#acmsg').textContent = 'That didn\u2019t go through. Try again, or email hello@leafandspore.com.'; }
  };
}
document.addEventListener('ls-account', acctBox);
/* ---------- onboarding: welcome, region, experience, then straight into the first lesson ---------- */
function obTop(n) {
  return `<div class="obtop"><button class="obback" id="obback" aria-label="Back"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
    <div class="obdots" role="img" aria-label="Step ${n} of 2">${[1, 2].map(i => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')}</div><span style="width:44px"></span></div>`;
}
function obBack(fn) { const b = $('#obback'); if (b) b.onclick = () => { sfx('flip'); fn(); }; }
function welcome() {
  dock.hidden = true; app.classList.add('home'); document.body.classList.remove('celebrating');
  app.innerHTML = `<div class="mscroll welcome">
    <div class="wfan" aria-hidden="true">
      <img src="img/stickers/king_bolete.webp" alt="" style="--r:-14deg;--x:-78px;--d:.05s">
      <img src="img/stickers/morel.webp" alt="" style="--r:13deg;--x:78px;--d:.15s">
      <img src="img/stickers/chanterelle.webp" alt="" class="mid" style="--r:0deg;--x:0px;--d:.25s">
    </div>
    <img class="wmark" src="img/mark.png" alt="">
    <h1>Learn mushrooms the careful way</h1>
    <p class="wsub">The mushrooms that grow where you live, and the look-alikes to know.</p>
    <ul class="wlist">
      <li><span><svg viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="6" fill="none" stroke="currentColor" stroke-width="2.6"/><path d="M15 15l5 5" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/></svg></span><div>The checks that tell a keeper from a <i class="nw">look-alike</i></div></li>
      <li><span><svg viewBox="0 0 24 24"><path d="M12 2l5 7h-3l4 6h-4l3 4H7l3-4H6l4-6H7z" fill="currentColor"/><path d="M12 19v3" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg></span>Where to look, and in which months</li>
      <li><span><svg viewBox="0 0 24 24"><rect x="3" y="5" width="11" height="15" rx="2.5" transform="rotate(-10 8.5 12.5)" fill="currentColor" opacity=".45"/><rect x="9" y="3" width="11" height="15" rx="2.5" fill="currentColor"/></svg></span>A collectible card for every mushroom you learn</li>
    </ul>
    <button class="btn wgo" id="wgo">Get started</button>
    <p class="draftnote wacct">No account needed. To keep your progress on every device, <a href="../login/?new">sign up</a> or <a href="../login/">log in</a>.</p>
  </div>`;
  $('#wgo').onclick = () => { sfx('ok'); pickRegion(true); };
}
function pickLevel() {
  dock.hidden = true; app.classList.add('home'); document.body.classList.remove('celebrating');
  const opts = [
    ['new', 'img/stickers/puffball.webp', 'I’m brand new', 'Lessons open one at a time, starting with the basics.'],
    ['some', 'img/stickers/chanterelle.webp', 'I know a few', 'I’ve found a mushroom or two. Beginner lessons open after the basics.'],
    ['pro', 'img/stickers/king_bolete.webp', 'I forage often', 'Beginner and intermediate lessons open after the basics.']];
  app.innerHTML = `<div class="mscroll rpick">${obTop(2)}
    <div class="rhead"><h1>How well do you know mushrooms?</h1><p>Your answer decides which lessons open first.</p></div>
    <div class="rlist lvl">${opts.map(o => `<button class="lvcard${S.level === o[0] ? ' on' : ''}" data-l="${o[0]}"><img src="${o[1]}" alt=""><span><b>${o[2]}</b><small>${o[3]}</small></span></button>`).join('')}</div>
    <p class="draftnote" style="margin-top:18px">Everyone starts with the same five short lessons, even experts.</p>
    <p class="draftnote agree">The course teaches you to recognize mushrooms. It never tells you one is safe to eat. By starting, you agree to the <a href="../terms/">Terms</a>.</p></div>`;
  app.querySelectorAll('.lvcard').forEach(b => b.onclick = () => {
    sfx('ok'); S.level = b.dataset.l; S.onb = 1; save(); tab = 'course'; if (window.lsT) lsT('onboard/level/' + b.dataset.l);
    b.classList.add('on'); setTimeout(() => { const id = nextUp(); if (!safeOk(S.safe) && !safeGet()) safetyGate(() => start(id), () => home()); else start(id); }, 180); /* Not now on the safety sheet goes to the lesson map, not back to this picker */
  });
  obBack(() => pickRegion(true));
}
/* ---------- lesson player ---------- */
let LES = null, step = 0, xp = 0, tries = 0, rights = 0, onGo = null;
const PRAISE = ['Right.', 'Yes.', 'That\u2019s it.'];   /* Dec 29 polish, fourth run: "Correct." dropped, it read like a test */
function safetyGate(then, no) {
  const old = document.getElementById('safesheet'); if (old) old.remove();
  const wrap = document.createElement('div'); wrap.id = 'safesheet'; wrap.className = 'repwrap';
  wrap.innerHTML = `<div class="repbox safebox" role="dialog" aria-modal="true" aria-labelledby="safeh">
    <h2 id="safeh">${(S.safe && S.safe.at) || (() => { try { return localStorage.getItem(SAFE_KEY); } catch (e) { return null; } })() ? 'We updated our terms' : 'Before your first lesson'}</h2>
    <p class="repsub">Leaf &amp; Spore teaches you what to look for. It doesn\u2019t identify mushrooms, and nothing in it means a mushroom is safe to eat. Some wild mushrooms can kill, and some of them look a lot like edible ones.</p>
    <label class="safeck"><input type="checkbox" id="safeok"><span>I understand Leaf &amp; Spore is for learning only. I\u2019ll have every find checked in person by someone qualified before I eat it. What I pick and eat is my own decision and risk, and BeanChair LLC isn\u2019t liable for it, as the <a href="../terms/" target="_blank" rel="noopener">terms of use</a> say.</span></label>
    <div class="repbtns"><button class="reset" id="safeno">Not now</button><button class="repgo" id="safego" disabled>I agree</button></div></div>`;
  document.body.append(wrap);
  const close = () => wrap.remove();
  const notNow = () => { close(); if (no) no(); };
  wrap.addEventListener('keydown', e => { if (e.key === 'Escape') notNow(); });
  $('#safeno').onclick = notNow;
  $('#safeok').onchange = e => { $('#safego').disabled = !e.target.checked; };
  $('#safego').onclick = () => {
    const s = { v: SAFE_V, at: Date.now() };
    try { localStorage.setItem(SAFE_KEY, JSON.stringify(s)); } catch (e) {}
    S.safe = s; save(); close(); then();
  };
  $('#safeok').focus();
}
function start(id) {
  if (!safeOk(S.safe)) { const s = safeGet(); if (s) { S.safe = s; save(); } else return safetyGate(() => start(id)); }
  if (!ORDER.includes(id)) { const rg = REGIONS.find(r => r.units.some(u => u.lessons.includes(id))); if (rg) setRegion(rg.id); }
  LES = L[id]; step = 0; xp = 0; tries = rights = 0; app.classList.remove('home');
  if (window.lsT && !S.done[id]) { if (!doneAny()) lsT('lesson/first-start', LES.title); lsT('lesson/start/' + id, LES.title); }   // visitor stats (stats.js)
  document.title = LES.title + ' · Leaf & Spore course';
  const U = unitOf(id);
  document.documentElement.style.setProperty('--uc', U.color); document.documentElement.style.setProperty('--ucd', U.dark);
  app.innerHTML = `<div class="top">
    <button class="x" id="back" aria-label="Back"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"/></svg></button>
    <div class="prog" role="progressbar" aria-label="Lesson progress"><i id="prog"></i></div>
    <button class="snd" id="snd" aria-label="Sound"><svg viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path id="sw" d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button>
    <button class="snd" id="rep" aria-label="Report a mistake" title="Report a mistake"><svg viewBox="0 0 24 24"><path d="M6 21V4M6 4h11l-2.5 4L17 12H6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/></svg></button>
    <span class="pill flame" title="Day streak"><svg><use href="#i-fire"/></svg><span id="streak">${streakNow()}</span></span>
    <span class="pill sp" title="Spores earned"><svg><use href="#i-spore"/></svg><span id="xp">0</span></span></div>
    <main id="stage"></main>`;
  dock.hidden = false;
  $('#back').onclick = () => { if (step) { step--; render(); } else home(); };
  const sndBtn = $('#snd'), sndShow = () => { sndBtn.setAttribute('aria-pressed', S.snd); sndBtn.style.opacity = S.snd ? 1 : .45; $('#sw').style.display = S.snd ? '' : 'none'; }; sndShow();
  sndBtn.onclick = () => { S.snd = !S.snd; save(); sndShow(); sfx('flip'); };
  $('#rep').onclick = () => reportSheet();
  render();
}
/* ---------- report a mistake ---------- */
const REPORT_EMAIL = 'hello@leafandspore.com';   // the business address that reports go to; until it's set, reports are kept on this phone
function reportSheet() {
  const old = document.getElementById('repsheet'); if (old) old.remove();
  const wrap = document.createElement('div'); wrap.id = 'repsheet'; wrap.className = 'repwrap';
  wrap.innerHTML = `<div class="repbox" role="dialog" aria-modal="true" aria-labelledby="reph">
    <h2 id="reph">Report a mistake</h2>
    <p class="repsub">${esc(LES.title)} · step ${step + 1}. Thanks for helping keep the course accurate.</p>
    <div class="repchips" role="group" aria-label="What's wrong">${['Wrong fact', 'Wrong photo', 'Typo', 'Something else'].map((t, i) => `<button class="repchip" aria-pressed="${i === 0}">${t}</button>`).join('')}</div>
    <label class="replab" for="repnote">What should it say? (optional)</label>
    <textarea id="repnote" rows="3" maxlength="600"></textarea>
    <div class="repbtns"><button class="reset" id="repno">Cancel</button><button class="repgo" id="repgo">Send report</button></div>
    <p class="repdone" id="repdone" aria-live="polite"></p></div>`;
  document.body.append(wrap);
  const chips = [...wrap.querySelectorAll('.repchip')];
  chips.forEach(c => c.onclick = () => chips.forEach(x => x.setAttribute('aria-pressed', x === c)));
  const close = () => { wrap.remove(); $('#rep') && $('#rep').focus(); };
  wrap.onclick = e => { if (e.target === wrap) close(); };
  wrap.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  $('#repno').onclick = close;
  $('#repgo').onclick = () => {
    const kind = chips.find(c => c.getAttribute('aria-pressed') === 'true').textContent, note = $('#repnote').value.trim();
    const r = { lesson: LES.id, title: LES.title, step: step + 1, kind, note, region: S.region || '', at: new Date().toISOString() };
    if (REPORT_EMAIL) {
      const body = `${kind}\n\nLesson: ${r.title} (${r.lesson}), step ${r.step}\nRegion: ${r.region}\n\n${note}`;
      location.href = `mailto:${REPORT_EMAIL}?subject=${encodeURIComponent('Leaf & Spore course: ' + kind.toLowerCase())}&body=${encodeURIComponent(body)}`;
      setTimeout(close, 400);
    } else {
      try { const k = 'ls_reports_v1', list = JSON.parse(localStorage.getItem(k) || '[]'); list.push(r); localStorage.setItem(k, JSON.stringify(list)); } catch (e) {}
      $('#repdone').textContent = 'Saved. Thank you.'; $('#repgo').disabled = true; setTimeout(close, 1200);
    }
  };
  chips[0].focus();
}
function addXP(n, el) {
  xp += n; const x = $('#xp'); if (!x) return; x.textContent = xp; x.parentNode.classList.remove('bump'); void x.offsetWidth; x.parentNode.classList.add('bump');
  if (el) { const r = el.getBoundingClientRect(), p = document.createElement('span'); p.className = 'plus'; p.textContent = '+' + n; p.style.left = (r.left + r.width / 2 - 14) + 'px'; p.style.top = (r.top + r.height / 2 - 14) + 'px'; document.body.append(p); setTimeout(() => p.remove(), 900); burst(r.left + r.width / 2, r.top + r.height / 2); }
}
const sheet = $('#sheet'), go = $('#go');
function sheetState(kind, head, text, label, enabled = true) {
  sheet.className = 'sheet' + (kind ? ' ' + kind : '');
  if (kind && /[a-z\u2019]$/i.test(head || '')) head += '.';   // every answer heading ends the same way
  $('#mh').innerHTML = escName(head); $('#mt').innerHTML = escName(text);
  $('#bico').innerHTML = `<use href="#i-${kind === 'no' ? 'no' : 'ok'}"/>`;
  go.textContent = label; go.disabled = !enabled;
}
/* after a tap, scroll just enough that the explanation isn't hidden behind the answer bar (short phones) */
function keepSeen(el) {
  requestAnimationFrame(() => {
    if (!el || !el.isConnected) return;
    const d = el.getBoundingClientRect().bottom + 16 - dock.getBoundingClientRect().top;
    if (d > 0) window.scrollBy({ top: d, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  });
}
/* a note that opens "Yes, right away." doesn't get "Yes." over it as well */
const praise = (text = '') => { const p = PRAISE.filter(w => !text.startsWith(w.slice(0, -1) + ',')); return p[Math.floor(Math.random() * p.length)]; };
/* the second name mid-line in lower case ("Golden chanterelle or death cap"); genus names and names after a person keep their capital */
const midName = n => /^(?:Amanita|Verpa|Pacific)\b|^\S+[\u2019']s\b/.test(n) ? n : n.charAt(0).toLowerCase() + n.slice(1);
function right(head, text, el, pts = 10) {
  /* an answer note that starts "Right." or "Yes." gives that word as the heading, so the footer doesn't say "Yes." then "Right." */
  const pm = !head && /^(Right|Yes|Correct)\.\s+/.exec(text || ''); if (pm) { head = pm[1] + '.'; text = text.slice(pm[0].length); }
  tries++; rights++; addXP(pts, el); buzz(20); sfx('ok'); sheetState('ok', head || praise(text || ''), text, 'Continue'); onGo = null; }
function wrong(head, text) { if (head && text && text.toLowerCase().startsWith(head.toLowerCase().replace(/[.!]$/, '') + '.')) text = text.slice(head.replace(/[.!]$/, '').length + 1).trim(); if (head === 'Not quite' && text && /^No\. +[A-Z0-9]/.test(text)) text = text.replace(/^No\. +/, ''); /* Jan 2 polish: no 'Not quite.' over 'No. Deadly galerina grows on wood.' */ if (LES && LES.id === '__review' && LES.steps[step] && LES.steps[step].src) MISSED.add(LES.steps[step].src); tries++; buzz([30, 40, 30]); sfx('no'); sheetState('no', head, text, 'Got it'); onGo = () => sheetState('', '', '', 'Check', false); }
function render() {
  document.body.classList.remove('celebrating');
  const n = LES.steps.length;
  $('#prog').style.width = (step / (n - 1) * 100) + '%';
  const stage = $('#stage'); stage.innerHTML = ''; const el = document.createElement('section'); el.className = 'step'; stage.append(el);
  onGo = null; sheetState('', '', '', 'Continue', true);
  const s = LES.steps[step]; (STEPS[s.t] || (() => {}))(el, s); window.scrollTo(0, 0);
}
go.addEventListener('click', () => {
  if (go.disabled) return;
  if (onGo) { const f = onGo; onGo = null; f(); return; }
  if (step < LES.steps.length - 1) { step++; render(); } else home();
});
/* Whole-mushroom framing (sre, Dec 20 2026): a lesson photo must show the whole mushroom, not a crop that cuts off
   the cap or base. Plain photo boxes take the photo's own shape (within limits); any fixed frame that would still cut
   off more than about a fifth of the photo shows the whole photo on a cream mat instead. Clue and tap photos already
   use their exact shape and keep it, and tree photos are left as they are. */
const FIT_SEL = '.ph img, .fr img, .prof img, .pcard img, .pick .opt img';
function fitPhoto(im) {
  if (im.dataset.fit || !/img\/(inat|look|sample)\//.test(im.getAttribute('src') || '') || /\/(tree_|tree_x_)/.test(im.src)) return;
  const box = im.closest('.ph');
  if (box && (box.id === 'jp' || box.querySelector('.dot'))) return;
  const go = () => {
    const iw = im.naturalWidth, ih = im.naturalHeight; if (!iw || !ih) return;
    im.dataset.fit = '1'; const ia = iw / ih;
    if (box) { const a = Math.min(1.6, Math.max(.75, ia)); box.style.aspectRatio = String(a); box.style.setProperty('--ar', a.toFixed(4)); }   /* --ar: phones size quiz photos by it (Dec 22 polish) */
    requestAnimationFrame(() => {
      const r = im.getBoundingClientRect(); if (!r.width || !r.height) return;
      const ba = r.width / r.height, keep = Math.min(ia / ba, ba / ia);
      /* Jan 1 polish, fourth run: a swipe card shows the whole photo unless it fits almost exactly, since the photographer's name is printed in its corner (a 9% crop cut "Isaac Krone" to "Isaac Kr" on computers) */
      if (keep < (im.closest('.pcard') ? .97 : .8)) { im.style.objectFit = 'contain'; im.style.background = 'var(--cream)'; }
    });
  };
  if (im.complete) go(); else im.addEventListener('load', go, { once: true });
}
function fitPhotos(root) { root.querySelectorAll(FIT_SEL).forEach(fitPhoto); }
new MutationObserver(() => { const st = document.getElementById('stage'); if (st) fitPhotos(st); }).observe(document.documentElement, { childList: true, subtree: true });
const ph = (img, alt, ratio) => `<div class="ph"${ratio ? ` style="aspect-ratio:${ratio}"` : ''}><img src="${img}" alt="${esc(alt || '')}">`;
const pick = arr => arr.map(x => x);

const STEPS = {
  intro(el) {
    const U = unitOf(LES.id);
    const art = LES.fan ? `<span class="fan big">${LES.fan.map((f, j) => `<img src="${f}" alt="" style="--r:${(j - (LES.fan.length - 1) / 2) * 16}deg">`).join('')}</span>`
      : LES.stk ? `<img class="hstk" src="${LES.stk}" alt="">` : `<img class="hround" src="${LES.round || LES.hero}" alt="">`;
    el.innerHTML = `<div class="lhero"><span class="halo"></span>${art}</div>
    <p class="kicker" style="text-align:center">${LES.id === '__review' ? 'From earlier lessons' : LES.kind === 'twins' ? `${String(NUMW[twinCap()] || twinCap()).replace(/^./, c => c.toUpperCase())} cards a day` : esc(U.title)}</p>
    <h1 class="ltitle">${escName(LES.kind === 'review' && LES.id !== '__review' ? 'Unit review' : LES.title)}</h1><p class="llatin"${isLatin(LES, LES.latin) ? '' : ' style="font-style:normal;text-wrap:balance"'}>${subHTML(LES, LES.latin)}</p>${LES.aka ? `<p class="laka">${esc(LES.aka)}</p>` : ''}
    <p class="meta" style="text-align:center">${LES.level === 'Everyone first' || LES.level === 'Review' ? '' : esc(LES.level === 'Bonus' ? 'Bonus lesson' : LES.level) + ', '}${esc(LES.level === 'Everyone first' ? LES.chips[0].charAt(0).toUpperCase() + LES.chips[0].slice(1) : LES.chips[0])}</p>${LES.chips[2] && !/^(Review|Start here|Skill lesson|Expert level|Uses a death cap|Where to look|Tree lesson)$/.test(LES.chips[2]) ? `<p class="meta lwarn${LES.warnchip ? ' w' : ''}">${esc(LES.chips[2])}</p>` : ''}
    <p class="lblurb">${esc(LES.blurb)}</p>`;
    sheetState('', '', '', 'Start', true);
  },
  clues(el, s) {
    el.innerHTML = `<p class="kicker">${esc(s.kicker)}</p><h2>${escName(s.h)}</h2>${ph(s.img, s.h, s.ratio)}
    ${s.spots.map((h, i) => `<button class="dot" style="left:${h.x}%;top:${h.y}%" data-i="${i}" aria-label="Clue ${i + 1}"></button>`).join('')}</div>
    <div class="count">${s.spots.map(() => '<i></i>').join('')}</div><p class="muted" id="ct">${esc(s.tip || 'Tap the yellow spots.')}</p>`;
    sheetState('', '', '', 'Continue', false); sheet.classList.add('idle');   // Dec 29 polish: no grey Continue bar until every clue is found
    const seen = new Set();
    el.querySelectorAll('.dot').forEach(b => b.addEventListener('click', () => {
      if (seen.has(b.dataset.i)) return; const h = s.spots[b.dataset.i]; seen.add(b.dataset.i); b.classList.add('seen');
      el.querySelectorAll('.count i')[seen.size - 1].className = 'on';
      $('#ct').innerHTML = `<b style="color:var(--ink)">${esc(h.t)}.</b> ${esc(h.d)}`; addXP(5, b); buzz(15); sfx('ok');
      if (seen.size === s.spots.length) { rights++; tries++; sheetState('ok', s.done[0], s.done[1], 'Continue'); }
      keepSeen($('#ct'));
    }));
  },
  meettree(el, s) { STEPS.clues(el, s); },
  reveal(el, s) {
    el.innerHTML = `<p class="kicker">${esc(s.kicker)}</p><h2>${escName(s.h)}</h2><p class="muted">Read each one, then tap to tick it.</p>
    <div class="rv">${s.cards.map((c, i) => `<button class="rc" data-i="${i}" aria-label="${esc(/^Check \d/.test(c.t) ? '' : c.t + '. ')}${esc(c.d)} Tap to tick."><span class="rn">${i + 1}</span><span class="rt">${/^Check \d/.test(c.t) ? '' : `<b>${esc(c.t)}</b>`}<span class="rd">${escName(c.d)}</span></span><span class="tick" aria-hidden="true">\u2713</span></button>`).join('')}</div>`;
    sheetState('', '', '', 'Continue', false); sheet.classList.add('idle');   // Dec 29 polish: no grey bar until every card is ticked
    const seen = new Set();
    el.querySelectorAll('.rc').forEach(b => b.addEventListener('click', () => {
      if (seen.has(b.dataset.i)) return; seen.add(b.dataset.i); b.classList.add('on'); b.setAttribute('aria-pressed', 'true');
      addXP(5, b); buzz(12); sfx('flip');
      if (seen.size === s.cards.length) { tries++; rights++; sheetState('ok', s.done[0], s.done[1], 'Continue'); }
    }));
  },
  pair(el, s) {
    el.innerHTML = `<p class="kicker">${esc(s.kicker)}</p><h2>${escName(s.h)}</h2><p class="muted">${esc(s.sub || '')}</p>
    <div class="pick"><button class="opt" data-k="a"><img src="${s.a.img}" alt="Photo A"><span>A</span></button><button class="opt" data-k="b"><img src="${s.b.img}" alt="Photo B"><span>B</span></button></div>`;
    /* Dec 25 polish: tapping a photo answers, so no grey Check bar until there's something to say */
    const wait = () => { sheetState('', '', '', 'Check', false); sheet.classList.add('idle'); };
    wait();
    let done = false;
    el.querySelectorAll('.opt').forEach(b => b.addEventListener('click', () => {
      if (done || b.classList.contains('out')) return;
      if (b.dataset.k === s.ok) { done = true; b.classList.add('right'); el.querySelectorAll('.opt span').forEach((sp, i) => sp.innerHTML = escName((i ? s.b : s.a).after)); right(s.right[0], s.right[1], b, 15); }
      else { b.classList.remove('wrong'); void b.offsetWidth; b.classList.add('wrong'); wrong('Not quite', s.wrong);
        onGo = () => { wait(); b.classList.remove('wrong'); b.classList.add('out'); b.disabled = true; }; }
      keepSeen(b);
    }));
  },
  lineup(el, s) {
    el.innerHTML = `<p class="kicker">${esc(s.kicker)}</p><h2>${escName(s.h)}</h2><p class="muted">${esc(s.sub)}</p>
    <div class="lineup">${s.looks.map((l, i) => `<button class="flip" data-i="${i}" aria-label="${esc(l.name)}, tap to flip"><span class="fi fr"><img src="${l.img}" alt=""><span class="lv ${l.cls}">${esc(l.lvl)}</span><b>${escName(l.name)}</b><small>Tap to flip</small></span><span class="fi bk"><b>${escName(l.name)}</b><span>${esc(l.tell)}</span>${l.vs ? `<span class="vs">${esc(l.vs)}</span>` : ''}</span></button>`).join('')}</div>
    <div class="dots" id="lud"${s.looks.length > 1 ? '' : ' hidden'}>${s.looks.map(() => '<i></i>').join('')}</div>`;
    sheetState('', '', '', 'Continue', false); sheet.classList.add('idle');   // Dec 29 polish: no grey bar until every card is flipped
    const seen = new Set();
    el.querySelectorAll('.flip').forEach(b => b.addEventListener('click', () => {
      if (b.classList.contains('turning')) return; sfx('flip');
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) b.classList.toggle('on');
      else { b.classList.add('turning'); setTimeout(() => { b.classList.toggle('on'); b.classList.remove('turning'); }, 160); }
      if (!seen.has(b.dataset.i)) { seen.add(b.dataset.i); $('#lud').children[b.dataset.i].className = 'on'; addXP(5, b);
        if (seen.size === s.looks.length) { tries++; rights++; sheetState('ok', s.done[0], s.done[1], 'Continue'); } }
    }));
  },
  tap(el, s) {
    el.innerHTML = `<p class="kicker">${esc(s.kicker)}</p><h2>${escName(s.h)}</h2><div class="ph" id="jp" style="aspect-ratio:${s.ratio};cursor:crosshair"><img src="${s.img}" alt=""></div>`;
    const wait = () => { sheetState('', '', '', 'Check', false); sheet.classList.add('idle'); };   // tapping answers, so no bar until there's something to say
    wait();
    let done = false; const z = s.zone, nz = s.near;
    $('#jp').addEventListener('click', e => {
      if (done) return;
      const r = e.currentTarget.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      if (x >= z[0] && x <= z[2] && y >= z[1] && y <= z[3]) { done = true; burst(e.clientX, e.clientY, 18); right(s.right[0], s.right[1], null, 15); }
      else if (nz && x >= nz[0] && x <= nz[2] && y >= nz[1] && y <= nz[3]) { wrong('Close', nz[4]); onGo = wait; }
      else { wrong('Look again', s.wrong); onGo = wait; }
    });
  },
  compare(el, s) {
    el.innerHTML = `<p class="kicker">${esc(s.kicker)}</p><h2>${escName(s.h)}</h2>
    <div class="cmp" id="cmp"><img src="${s.a.img}" alt="${esc(s.a.label)}"><img class="r" src="${s.b.img}" alt="${esc(s.b.label)}">
    <span class="ln"></span><span class="lab" style="left:12px">${esc(s.a.label)}</span><span class="lab" style="right:12px;background:var(--coraldk)">${esc(s.b.label)}</span>
    <input type="range" min="0" max="100" value="50" aria-label="Compare the two photos"></div><p class="muted">${esc(s.text)}</p>`;
    const c = $('#cmp'), inp = c.querySelector('input'); let moved = false;
    sheetState('', '', '', 'Continue', false); sheet.classList.add('idle');   // Dec 29 polish, second run: no grey Continue bar over the text until the slider moves
    inp.addEventListener('input', () => { c.style.setProperty('--x', inp.value + '%'); if (!moved && Math.abs(inp.value - 50) > 15) { moved = true; addXP(5); sheetState('', '', '', 'Continue', true); } });
  },
  flags(el, s) {
    const need = s.traits.filter(t => t[1]).length;
    el.innerHTML = `<p class="kicker">${esc(s.kicker)}</p><h2>${escName(s.h)}</h2><p class="muted fsub">${(w => w[0].toUpperCase() + w.slice(1))(NUMW[s.traits.length - need] || String(s.traits.length - need))} of these won\u2019t help you tell it apart.</p>
    <div class="prof"><img src="${s.img}" alt="${esc(s.name)}"><div class="pin"><b>${escName(s.name)}</b><i>${esc(s.latin)}</i><p>${esc(s.blurb)}</p></div></div>
    <div class="traits">${s.traits.map((f, i) => `<button class="trait" data-i="${i}"><svg class="fl" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 21V4M5 4h11l-2 4 2 4H5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/></svg>${esc(f[0])}</button>`).join('')}</div>
    <p class="muted" id="fx" aria-live="polite"></p>`;
    sheetState('', '', '', 'Continue', false); sheet.classList.add('idle');   // Dec 29 polish: no grey bar until every red flag is found
    let found = 0, miss = 0;
    el.querySelectorAll('.trait').forEach(b => b.addEventListener('click', () => {
      if (b.classList.contains('red') || b.classList.contains('meh')) return;
      const f = s.traits[b.dataset.i];
      if (f[1]) { b.classList.add('red'); found++; addXP(5, b); buzz(15); sfx('ok'); } else { b.classList.add('meh'); miss++; buzz([30, 40, 30]); sfx('no'); }
      $('#fx').innerHTML = `<b style="color:var(--ink)">${esc(f[0])}.</b> ${esc(f[2])}`;
      if (found === need) { tries++; if (!miss) rights++; sheetState('ok', s.done[0] || `That\u2019s all ${NUMW[need] || need}`, s.done[1], 'Continue'); }
      keepSeen($('#fx'));
    }));
  },
  multi(el, s) {
    /* tap every answer that applies, then Check. opts: [{img?, name, ok}] */
    const order = s.opts.map((o, i) => i).sort(() => Math.random() - .5), need = s.opts.filter(o => o.ok).length;
    const pics = s.opts.every(o => o.img);
    el.innerHTML = `<p class="kicker">${esc(s.kicker)}</p><h2>${escName(s.h)}</h2><p class="muted" id="mhint">${esc(s.sub || `Tap every one that fits. There ${need === 1 ? 'is one' : 'are ' + (NUMW[need] || need)}.`)}</p>
    <div class="${pics ? 'pick trees multi' : 'ans multi'}">${order.map(i => { const o = s.opts[i]; return pics
      ? `<button class="opt" data-i="${i}" aria-pressed="false"><img src="${o.img}" alt=""><span>${esc(o.name)}</span><i class="mk" aria-hidden="true">✓</i></button>`
      : `<button class="an" data-i="${i}" aria-pressed="false">${esc(o.name)}<i class="mk" aria-hidden="true">✓</i></button>`; }).join('')}</div>`;
    sheetState('', '', '', 'Check', false); sheet.classList.add('idle');   // Dec 25 polish: the Check bar shows once something is picked
    let done = false; const sel = new Set(), btns = [...el.querySelectorAll('.multi button')];
    const check = () => {
      const bad = [...sel].filter(i => !s.opts[i].ok), missed = s.opts.map((o, i) => i).filter(i => s.opts[i].ok && !sel.has(i));
      if (!bad.length && !missed.length) { done = true; btns.forEach(b => { if (sel.has(+b.dataset.i)) b.classList.add('right'); }); right(s.right[0], s.right[1], btns.find(b => sel.has(+b.dataset.i)), 15); return; }
      btns.forEach(b => { const i = +b.dataset.i; if (bad.includes(i)) { b.classList.remove('sel'); b.setAttribute('aria-pressed', 'false'); sel.delete(i); b.classList.remove('wrong'); void b.offsetWidth; b.classList.add('wrong'); } });
      const why = bad.map(i => s.opts[i].why).filter(Boolean)[0];
      wrong(bad.length ? 'Not all of those' : 'There’s more', why || (bad.length ? (s.wrong || 'One of those doesn’t fit. It’s been cleared, so try again.') : `You have ${NUMW[need - missed.length] || need - missed.length} of the ${NUMW[need] || need}.`));
      const back = onGo; onGo = () => { back(); go.disabled = !sel.size; sheet.classList.toggle('idle', !sel.size); onGo = sel.size ? check : null; };
    };
    btns.forEach(b => b.addEventListener('click', () => {
      if (done || sheet.classList.contains('no')) return; const i = +b.dataset.i; sfx('flip');
      if (sel.has(i)) sel.delete(i); else sel.add(i);
      b.classList.remove('wrong'); b.classList.toggle('sel', sel.has(i)); b.setAttribute('aria-pressed', sel.has(i));
      go.disabled = !sel.size; sheet.classList.toggle('idle', !sel.size); onGo = sel.size ? check : null;
    }));
  },
  tf(el, s) {
    /* a run of statements, each answered with one of two labels. items: [[text, 1|0, why]] */
    const A = s.labels || ['True', 'Myth']; let i = 0, misses = 0;
    /* Dec 25 polish: "True or myth" over "True, or a myth?" said it twice, and the "1 of 8" count sat under the buttons; the count is the kicker now */
    const norm = x => (x || '').toLowerCase().replace(/\ba\b/g, '').replace(/[^a-z]/g, ''), dup = norm(s.kicker) === norm(s.h);
    const kick = () => (dup ? '' : s.kicker + ', ') + `${Math.min(i + 1, s.items.length)} of ${s.items.length}`;
    el.innerHTML = `<p class="kicker" id="tfk">${esc(kick())}</p><h2>${escName(s.h)}</h2>
    <div class="tfcard" id="tfc" aria-live="polite"></div><p class="tfwhy" id="tfw" aria-live="polite"></p>
    <div class="tfrow"><button class="an tfb" data-a="1">${esc(A[0])}</button><button class="an tfb" data-a="0">${esc(A[1])}</button></div>`;
    sheetState('', '', '', 'Continue', false); sheet.classList.add('idle');
    const card = $('#tfc'), why = $('#tfw'), btns = [...el.querySelectorAll('.tfb')]; let lock = false;
    const show = () => { card.textContent = s.items[i][0]; card.classList.remove('in'); void card.offsetWidth; card.classList.add('in'); $('#tfk').textContent = kick(); btns.forEach(b => { b.className = 'an tfb'; b.disabled = false; }); lock = false; };
    btns.forEach(b => b.addEventListener('click', () => {
      if (lock) return; const it = s.items[i], ok = +b.dataset.a === it[1];
      const nextI = () => { i++; if (i < s.items.length) { why.textContent = ''; show(); sheetState('', '', '', 'Continue', false); sheet.classList.add('idle'); onGo = null; }
          else { tries++; if (!misses) rights++; el.querySelector('.tfrow').hidden = true; card.textContent = s.done ? s.done[1] : 'All done.'; why.textContent = '';
            sheetState('ok', misses ? 'Done' : 'All correct', misses ? `${misses} to look at again next time.` : `${s.items.length} out of ${s.items.length}.`, 'Continue'); onGo = null; } };
      if (ok) {
        lock = true; b.classList.add('right'); addXP(5, b); buzz(15); sfx('ok');
        why.innerHTML = `<b>${esc(it[1] ? A[0] : A[1])}.</b> ${esc(it[2])}`;
        sheetState('', '', '', i + 1 < s.items.length ? 'Next' : 'Finish', true); onGo = nextI;
      } else {
        /* two choices, so a second try teaches nothing: show the answer and the reason, and move on */
        lock = true; misses++; b.classList.add('wrong'); btns.find(x => x !== b).classList.add('right'); buzz([30, 40, 30]); sfx('no');
        why.innerHTML = `<span style="color:var(--coral)">${esc(it[1] ? A[0] : A[1])}.</span> ${esc(it[2])}`;
        sheetState('', '', '', i + 1 < s.items.length ? 'Next' : 'Finish', true); onGo = nextI;
      }
    }));
    show();
  },
  order(el, s) {
    /* tap the steps in the right order. items are given in the correct order. */
    const order = s.items.map((o, i) => i).sort(() => Math.random() - .5); let k = 0, misses = 0;
    if (order.every((v, i) => v === i)) order.reverse();
    el.innerHTML = `<p class="kicker">${esc(s.kicker)}</p><h2>${escName(s.h)}</h2><p class="muted">${esc(s.sub || 'Tap them in order, first to last.')}</p>
    <ol class="ordone" id="ordone"></ol><p class="tfwhy ordw" id="ordw" aria-live="polite"></p><div class="ordpool">${order.map(i => `<button class="an ordb" data-i="${i}">${esc(s.items[i][0])}</button>`).join('')}</div>`;
    sheetState('', '', '', 'Continue', false); sheet.classList.add('idle');   // Dec 25 polish: the bar shows when the list is in order
    el.querySelectorAll('.ordb').forEach(b => b.addEventListener('click', () => {
      const i = +b.dataset.i; el.querySelectorAll('.ordb.wrong').forEach(w => w.classList.remove('wrong'));   // red means "not yet", not "never"
      if (i === k) { const li = document.createElement('li'); li.innerHTML = `<b>${esc(s.items[i][0])}</b>${s.items[i][1] ? `<span>${esc(s.items[i][1])}</span>` : ''}`; $('#ordone').append(li); b.remove(); k++; addXP(5, li); buzz(15); sfx('ok'); $('#ordw').textContent = '';
        if (k === s.items.length) { tries++; if (!misses) rights++; sheetState('ok', s.done ? s.done[0] : 'In order', s.done ? s.done[1] : '', 'Continue'); } }
      else { misses++; b.classList.remove('wrong'); void b.offsetWidth; b.classList.add('wrong'); buzz([30, 40, 30]); sfx('no'); $('#ordw').innerHTML = `<span style="color:var(--coral)">Not yet.</span> ${esc(s.hint || 'Something else comes before that.')}`; }
    }));
  },
  meet(el, s) {
    /* get to know one tree: a strip of photos (leaf, bark, whole tree), then its tells to tick off */
    el.innerHTML = `<p class="kicker">${esc(s.kicker)}</p><h2>${escName(s.h)}</h2>${s.latin ? `<p class="mlatin">${esc(s.latin)}</p>` : ''}
    <div class="mstrip" tabindex="0" aria-label="Photos of ${esc(s.h)}. Swipe for more.">${s.photos.map(p => `<figure><img src="${p.img}" alt="${esc(s.h)}${p.cap ? ': ' + esc(p.cap.toLowerCase()) : ''}">${p.cap ? `<figcaption>${esc(p.cap)}</figcaption>` : ''}</figure>`).join('')}</div>
    ${s.photos.length > 1 ? `<p class="mswipe">Swipe for ${s.photos.length - 1} more photo${s.photos.length > 2 ? 's' : ''}.</p>` : ''}
    <p class="muted">Read each tell, then tap to tick it.</p>
    <div class="rv">${s.cards.map((c, i) => `<button class="rc on0" data-i="${i}" aria-label="${esc(c)} Tap to tick."><span class="rn">${i + 1}</span><span class="rt"><span class="rd" style="max-height:none;color:var(--ink)">${esc(c)}</span></span><span class="tick" aria-hidden="true">✓</span></button>`).join('')}</div>
    ${s.where ? `<p class="mnote"><b>Where it grows.</b> ${esc(s.where)}</p>` : ''}${s.under ? `<p class="mnote"><b>Mushrooms to look for.</b> ${esc(s.under)}</p>` : ''}${s.mix ? `<p class="mnote"><b>Don’t mix it up with</b> ${esc(s.mix)}</p>` : ''}`;
    sheetState('', '', '', 'Continue', false); sheet.classList.add('idle');   // Dec 25 polish: the bar shows once every tell is ticked
    const seen = new Set();
    el.querySelectorAll('.rc').forEach(b => b.addEventListener('click', () => {
      if (seen.has(b.dataset.i)) return; seen.add(b.dataset.i); b.classList.add('on'); b.setAttribute('aria-pressed', 'true'); addXP(5, b); buzz(12); sfx('flip');
      if (seen.size === s.cards.length) { tries++; rights++; sheetState('ok', s.done ? s.done[0] : 'Got it', s.done ? s.done[1] : '', 'Continue'); }
    }));
  },
  season(el, s) {
    const M = s.months, max = Math.max(...M.map(m => m[1])), total = M.reduce((a, m) => a + m[1], 0);
    const full = m => MONTH_FULL[MON.indexOf(m)] || m;
    el.innerHTML = `<p class="kicker">${esc(s.kicker)}</p><h2>${escName(s.h)}</h2><p class="muted">Tap your guess.</p>
    <div class="months" id="mo">${M.map((m, i) => `<button data-i="${i}" aria-label="${m[0]}"><span></span>${m[0][0]}</button>`).join('')}</div>
    <p class="small muted" id="src" hidden>${total.toLocaleString()} ${esc(s.src)}</p>`;
    sheetState('', '', '', 'Check', false); sheet.classList.add('idle');   // tapping a month answers, so no bar until then
    let done = false;
    el.querySelectorAll('#mo button').forEach(b => b.addEventListener('click', () => {
      if (done) return; done = true;
      const i = +b.dataset.i; b.classList.add('me');
      $('#mo').classList.add('shown'); el.querySelectorAll('#mo span').forEach((sp, k) => sp.style.height = Math.max(6, M[k][1] / max * 170) + 'px');
      el.querySelectorAll('#mo button').forEach((bb, k) => bb.setAttribute('aria-label', `${full(M[k][0])}: ${M[k][1]} records`));
      $('#src').hidden = false;
      if (s.ok.includes(i)) b.classList.add('hit');
      if (s.ok.includes(i)) right(s.right[0], `${s.right[1]} ${full(M[i][0])} had ${M[i][1].toLocaleString()} records.`, b, 10);   // Jan 1 polish, fourth run: "had", like the wrong answer (was "December: 70 records.")
      else { wrong('Not quite', `${full(M[i][0])} had ${M[i][1].toLocaleString()} records. ${s.wrong}`); onGo = null; }
      keepSeen($('#src'));
    }));
  },
  tree(el, s) {
    el.innerHTML = `<p class="kicker">${esc(s.kicker)}</p><h2>${escName(s.h)}</h2>
    <div class="pick trees">${s.opts.map((t, i) => `<button class="opt" data-ok="${t.ok}" data-i="${i}"><img src="${t.img}" alt="${s.names === false ? 'Photo ' + 'ABC'[i] : ''}"><span>${s.names === false ? 'ABC'[i] : esc(t.name)}</span></button>`).join('')}</div>`;
    const wait = () => { sheetState('', '', '', 'Check', false); sheet.classList.add('idle'); };   // tapping a tree answers, so no bar until then
    wait();
    let done = false;
    el.querySelectorAll('.opt').forEach(b => b.addEventListener('click', () => {
      if (done) return;
      if (b.dataset.ok === '1') { done = true; b.classList.add('right'); if (s.names === false) el.querySelectorAll('.opt').forEach(o => o.querySelector('span').textContent = s.opts[o.dataset.i].name); right(s.right[0], s.right[1], b, 10); }
      else { b.classList.remove('wrong'); void b.offsetWidth; b.classList.add('wrong'); const o = s.opts[b.dataset.i]; if (s.names === false) b.querySelector('span').textContent = o.name; wrong(s.names === false ? o.name : 'Not this one', s.wrong); onGo = wait; }
      keepSeen(b);
    }));
  },
  twin(el, s) {
    const c = s.c, kick = s.retry ? 'One more look' : `Card ${s.n} of ${s.of}`;
    /* Dec 26 polish: was "Card 1 of 5 · Twin: makes some people sick" in the kicker; the danger is its own plain line now */
    const lv = (c.lvl || '').toLowerCase(), lvl = c.dead ? (lv === 'some deadly' ? 'One of the two has deadly kinds.' : 'One of the two is deadly.') : /^makes /.test(lv) ? `One of the two ${lv}.` : lv ? `One of the two is ${lv}.` : '';
    const lvP = lvl ? `<p class="muted twlvl">${esc(lvl)}</p>` : '';
    const name = k => k === 'sp' ? c.sp : c.tw, img = k => k === 'sp' ? c.spImg : c.twImg;
    const twd = `${c.tell.charAt(0).toLowerCase() + c.tell.slice(1)}${c.vs ? ' ' + c.vs : ''}`, how = `${c.tw}: ${twd}`;
    const isIt = (pre, k) => k === 'tw' ? how : `${c.sp}. ${how}`;   /* Dec 22 polish: was "This one is Western jack-o’-lantern: …" (no article); the name line says it */
    const miss = text => { if (!s.retry) { if (!(c.key in TRES)) TRES[c.key] = false;
        if (!TRETRY.has(c.key)) { TRETRY.add(c.key); LES.steps.splice(LES.steps.length - 1, 0, { ...s, retry: true, mode: s.mode === 'name' ? 'photo' : 'name', show: s.show === 'sp' ? 'tw' : 'sp' }); $('#prog').style.width = (step / (LES.steps.length - 1) * 100) + '%'; } }
      wrong('Not quite', text); };
    const hit = (b, text, head = null) => { if (!s.retry && !(c.key in TRES)) TRES[c.key] = true; right(head, text, b, s.retry ? 5 : 10); };
    let done = false;
    if (s.mode === 'name') {
      const opts = Math.random() < .5 ? ['sp', 'tw'] : ['tw', 'sp'];
      el.innerHTML = `<p class="kicker">${esc(kick)}</p><h2>Which one is this?</h2>${lvP}${ph(img(s.show), 'A mushroom to name', '4/3')}</div>
      <div class="ans">${opts.map(k => `<button class="an" data-k="${k}">${escName(name(k))}</button>`).join('')}</div>`;
      const wait = () => { sheetState('', '', '', 'Check', false); sheet.classList.add('idle'); };   // Dec 26 polish: tapping answers, so no grey Check bar
      wait();
      el.querySelectorAll('.an').forEach(b => b.addEventListener('click', () => {
        if (done) return;
        if (b.dataset.k === s.show) { done = true; b.classList.add('right'); hit(b, s.show === 'tw' ? c.tell : how, `${name(s.show)}.`); }
        else { b.classList.remove('wrong'); void b.offsetWidth; b.classList.add('wrong'); b.disabled = true; miss(isIt('This one is', s.show));
          /* Dec 22 polish: like the quiz, the wrong name steps back (tan) after Got it instead of staying red beside the right one */
          onGo = () => { wait(); b.classList.remove('wrong'); b.classList.add('out'); }; }
        keepSeen(b);
      }));
    } else {
      const side = Math.random() < .5 ? ['sp', 'tw'] : ['tw', 'sp'];
      el.innerHTML = `<p class="kicker">${esc(kick)}</p><h2>Tap this one</h2><p class="twname">${escName(name(s.show))}</p>${lvP}
      <div class="pick twpick">${side.map((k, i) => `<button class="opt" data-k="${k}"><img src="${img(k)}" alt="Photo ${'AB'[i]}"><span>${'AB'[i]}</span></button>`).join('')}</div>`;
      const wait = () => { sheetState('', '', '', 'Check', false); sheet.classList.add('idle'); };
      wait();
      const label = () => el.querySelectorAll('.opt span').forEach((sp, i) => sp.innerHTML = escName(name(side[i])));   // Dec 26 polish: keeps "jack-o’-lantern" whole
      el.querySelectorAll('.opt').forEach(b => b.addEventListener('click', () => {
        if (done || b.classList.contains('out')) return;
        if (b.dataset.k === s.show) { done = true; b.classList.add('right'); label(); hit(b, how); }
        else { b.classList.remove('wrong'); void b.offsetWidth; b.classList.add('wrong'); miss(isIt('That\u2019s', b.dataset.k));
          /* Dec 26 polish: like the lesson photo picks, the wrong photo steps back (tan) after Got it and can't be picked again */
          onGo = () => { wait(); b.classList.remove('wrong'); b.classList.add('out'); b.disabled = true; }; }
        keepSeen(b);
      }));
    }
  },
  quiz(el, s) {
    const order = s.opts.map((o, i) => i).sort(() => Math.random() - .5);
    el.innerHTML = `<p class="kicker">${esc(s.kicker)}</p><h2>${escName(s.h)}</h2>${s.img ? ph(s.img, '', s.ratio) + '</div>' : ''}
    <div class="ans">${order.map(i => `<button class="an" data-i="${i}">${escName(s.opts[i])}</button>`).join('')}</div>`;
    const wait = () => { sheetState('', '', '', 'Check', false); sheet.classList.add('idle'); };   // Dec 25 polish: tapping answers, so no grey Check bar until then
    wait();
    let done = false;
    el.querySelectorAll('.an').forEach(b => b.addEventListener('click', () => {
      if (done) return; const i = +b.dataset.i;
      el.querySelectorAll('.an.wrong').forEach(x => { if (x !== b) { x.classList.remove('wrong'); x.classList.add('out'); } });
      if (i === s.a) { done = true; b.classList.add('right'); right(null, s.why[i], b, 10); }
      else { b.classList.remove('wrong'); void b.offsetWidth; b.classList.add('wrong'); b.disabled = true; wrong('Not quite', s.why[i]);
        /* Dec 21 polish: once read, the wrong pick steps back (tan) instead of staying red beside the right answer */
        onGo = () => { wait(); b.classList.remove('wrong'); b.classList.add('out'); }; }
      keepSeen(b);
    }));
  },
  swipe(el, s) {
    const DECK = s.deck; let i = 0, combo = 0, best = 0, misses = 0;
    /* Dec 29 polish, second run: the clause after the comma stays together ("Swipe right for every hedgehog, / left for anything else."; balance broke it as "left / for anything else.") */
    const swc = /^(.+), ([^,]{20,})$/.exec(s.h || ''), swh = swc ? `${escName(swc[1])}, <span class="swc">${escName(swc[2])}</span>` : escName(s.h);
    el.innerHTML = `<p class="kicker">${esc(s.kicker)}</p><h2>${swh}</h2>
    <div class="pdeck" id="pdeck"></div><p class="combo" id="combo" aria-live="polite"></p>
    <div class="round"><button class="rb nope" data-a="0" aria-label="No"><svg><use href="#i-no"/></svg></button><span class="left" id="left">${DECK.length} left</span><button class="rb yes" data-a="1" aria-label="Yes"><svg><use href="#i-ok"/></svg></button></div>`;
    sheetState('', '', '', 'Continue', false); sheet.classList.add('idle');   // nothing to continue to yet, so the photo gets the room
    const deck = $('#pdeck'), missed = new Set();
    const deal = () => {
      deck.innerHTML = DECK.slice(i, i + 3).reverse().map((d, k, arr) => `<div class="pcard" style="--d:${arr.length - 1 - k}"><img src="${d[0]}" alt="Photo ${i + arr.length - k} of ${DECK.length}" draggable="false"><span class="stamp s-yes">${esc(s.label)}</span><span class="stamp s-no">${esc(s.nolabel || 'NOPE')}</span></div>`).join('');
      const top = deck.lastElementChild; if (top) drag(top);
      $('#left').textContent = (DECK.length - i) + ' left';
    };
    /* when the deck is empty: every photo again with its line, the missed ones marked. Photos that share a line share a row. */
    const recap = () => {
      const rows = new Map(); DECK.forEach(d => { const r = rows.get(d[2]) || rows.set(d[2], []).get(d[2]); r.push(d); });
      const line = t => { const m = /^([^:]{3,40}): (.+)$/.exec(t); return m ? `<b>${escName(m[1])}</b> ${escName(m[2].charAt(0).toUpperCase() + m[2].slice(1))}` : escName(t); };
      el.querySelector('h2').textContent = 'What you sorted'; deck.remove(); $('#combo').remove(); el.querySelector('.round').remove();
      const ul = document.createElement('ul'); ul.className = 'drecap';
      ul.innerHTML = [...rows].map(([t, ds]) => { const miss = ds.filter(d => missed.has(d)); return `<li><img src="${(miss[0] || ds[0])[0]}" alt=""><span>${line(t)}${miss.length ? '<em>Missed</em>' : ''}</span></li>`; }).join('');
      el.append(ul); window.scrollTo(0, 0);
    };
    const answer = (a, card) => {
      if (i >= DECK.length) return; card = card || deck.lastElementChild; const d = DECK[i];
      if (a === d[1]) {
        combo++; best = Math.max(best, combo); i++; addXP(5, card); buzz(15); sfx(combo >= 3 ? 'combo' : 'ok');
        if (card.previousElementSibling) card.previousElementSibling.classList.add('next'); card.style.transition = 'transform .4s, opacity .4s'; card.style.transform = `translateX(${a ? 140 : -140}%) rotate(${a ? 22 : -22}deg)`; card.style.opacity = 0;
        $('#combo').innerHTML = (combo >= 3 ? `<span class="fire">${combo} in a row.</span> ` : '') + `<span class="muted">${esc(d[2])}</span>`;
        setTimeout(() => { if (!deck.isConnected) return; /* left the step before the card flew off */ if (i < DECK.length) deal(); else { recap(); tries++; if (!misses) rights++;
          sheetState('ok', misses ? 'All sorted' : 'All correct', misses ? `${misses} to look at again next time. Best run: ${best} in a row.` : `${DECK.length} out of ${DECK.length}.`, 'Continue'); if (!misses) addXP(10, el.querySelector('h2')); } }, 320);
      } else {
        combo = 0; misses++; missed.add(d); buzz([30, 40, 30]); sfx('no');
        const mg = s.msg ? s.msg[d[1] ? 0 : 1] : d[1] ? 'Look again. That one is the real thing.' : 'Look again. That one is a look-alike.';
        /* Dec 25 polish: "That one is a hedgehog." then "Hedgehog: spines underneath." said the name twice; the note drops it */
        const nm = /^([^:]{3,40}): (.+)$/.exec(d[2]), note = nm && mg.toLowerCase().endsWith(' ' + nm[1].toLowerCase() + '.') ? nm[2].charAt(0).toUpperCase() + nm[2].slice(1) : d[2];
        $('#combo').innerHTML = `<span style="color:var(--coral)">${esc(mg)}</span> <span class="muted">${esc(note)}</span>`;
        card.style.transition = 'transform .3s'; card.style.transform = ''; card.querySelectorAll('.stamp').forEach(t => t.style.opacity = 0);
        card.animate([{ transform: 'translateX(-10px) rotate(-2deg)' }, { transform: 'translateX(10px) rotate(2deg)' }, { transform: 'none' }], { duration: 320 });
      }
    };
    function drag(card) {
      let sx = null, sy = 0, dx = 0, dy = 0;
      card.addEventListener('pointerdown', e => { sx = e.clientX; sy = e.clientY; card.setPointerCapture(e.pointerId); card.style.transition = 'none'; });
      card.addEventListener('pointermove', e => { if (sx === null) return; dx = e.clientX - sx; dy = (e.clientY - sy) * .3;
        card.style.transform = `translate(${dx}px,${dy}px) rotate(${dx / 12}deg)`;
        card.querySelector('.s-yes').style.opacity = Math.max(0, dx / 90); card.querySelector('.s-no').style.opacity = Math.max(0, -dx / 90); });
      const end = () => { if (sx === null) return; sx = null;
        if (Math.abs(dx) > 90) answer(dx > 0 ? 1 : 0, card); else { card.style.transition = 'transform .25s'; card.style.transform = ''; card.querySelectorAll('.stamp').forEach(t => t.style.opacity = 0); } dx = 0; };
      card.addEventListener('pointerup', end); card.addEventListener('pointercancel', end);
    }
    el.querySelectorAll('.rb').forEach(b => b.addEventListener('click', () => { const c = deck.lastElementChild; if (!c || !c.classList.contains('pcard')) return; c.querySelector(b.dataset.a === '1' ? '.s-yes' : '.s-no').style.opacity = 1; answer(+b.dataset.a, c); }));
    deal();
  },
  finish(el, s) {
    if (LES.id === '__review') { reviewFinish(el); return; }
    if (LES.id === '__twins') { twinFinish(el); return; }
    const acc = tries ? Math.round(rights / tries * 100) : 100, t = today();
    const first = !S.done[LES.id], r0 = rankOf(S.xp);
    if (window.lsT && first) { if (!doneAny()) lsT('lesson/first-done', LES.title); lsT('lesson/done/' + LES.id, LES.title); }   // visitor stats (stats.js)
    S.done[LES.id] = { at: Date.now(), acc, xp }; if (acc === 100 && tries >= 3) S.clean = 1;
    const ev = earn(xp), ups = upsHTML(r0, ev);
    const got = ORDER.filter(id => S.done[id]).length, nx = ORDER[ORDER.indexOf(LES.id) + 1];
    const byWho = new Map(); LES.credits.forEach(c => { const k = c[0] + '\u0000' + c[1]; if (!byWho.has(k)) byWho.set(k, []); byWho.get(k).push(c[2]); });
    const cr = [...byWho].map(([k, urls]) => { const [who, lic] = k.split('\u0000'), u = urls.filter(Boolean);
      if (urls.length === 1) return `${u[0] ? `<a href="${u[0]}">${esc(who)}</a>` : esc(who)} (${esc(lic)})`;
      return `${esc(who)} (${esc(lic)}, ${u.length === urls.length ? u.map((x, j) => `<a href="${x}">photo ${j + 1}</a>`).join(', ') : urls.length + ' photos'})`; }).join('; ');
    const art = LES.fan ? `<span class="fan big">${LES.fan.map((f, j) => `<img src="${f}" alt="" style="--r:${(j - (LES.fan.length - 1) / 2) * 16}deg">`).join('')}</span>`
      : LES.stk ? `<img class="bigstk" src="${LES.stk}" alt="">` : `<img class="bigstk round" src="${LES.round || LES.hero}" alt="">`;
    el.innerHTML = `<div class="celebrate"><div class="rays" aria-hidden="true"></div><div class="confetti" aria-hidden="true"></div>
      <div class="cwrap"><div class="eyebrow">${got === 1 && first ? 'Your first card' : first ? 'New card' : 'Lesson done'}</div>
      <div class="artwrap">${art}</div>
      <div class="cname">${escName(s.card.name)}</div><div class="clatin"${isLatin(LES, s.card.latin) ? '' : ' style="font-style:normal"'}>${subHTML(LES, s.card.latin)}</div>${LES.aka ? `<div class="caka">${esc(LES.aka)}</div>` : ''}
      <div class="ccount"><b>${got}</b> of ${ORDER.length} cards collected</div>
      <div class="medals">
        <div class="medal" style="--m:var(--gold)"><small>Spores</small><b><svg style="color:var(--gold)"><use href="#i-spore"/></svg><span data-n="${xp}">0</span></b></div>
        <div class="medal" style="--m:#79c783"><small>Accuracy</small><b><span data-n="${acc}">0</span>%</b></div>
        <div class="medal" style="--m:#ff8a3d"><small>Streak</small><b><svg style="color:#ff7a1a"><use href="#i-fire"/></svg><span data-n="${S.streak}">0</span></b></div>
      </div>${ups}
      ${(LES.kind === 'species' || LES.kind === 'find') && (s.card.where || s.card.when) ? `<dl class="cwhere">${s.card.where ? `<div><dt>Where</dt><dd>${escName(s.card.where)}</dd></div>` : ''}${s.card.when ? `<div><dt>When</dt><dd>${esc(fullMonths(s.card.when))}</dd></div>` : ''}</dl>` : ''}
      ${s.quest ? `<div class="quest"><p class="kicker">${esc(s.quest.title)}</p><ul>${s.quest.items.map(x => `<li>${escName(x)}</li>`).join('')}</ul><p class="qwarn">${escName(s.quest.warn)}</p></div>` : ''}
      ${got === 1 && first ? `<p class="cfirst">You started a streak. Come back tomorrow for lesson two and keep it going.</p>` : ''}
      <button class="cshare" id="cshare"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12M7 8l5-5 5 5M5 13v7h14v-7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>Share this card</button>
      ${nx ? `<p class="cnext">Next lesson<b>${escName(L[nx].title)}</b></p>` : ''}
      ${!S.subbed && !window.__lsSync && (got === 1 || got === 3) && first ? mailForm() : ''}
      <p class="credits">Photos from iNaturalist: ${cr}.<span class="crev">Not yet reviewed by a mycologist.</span></p></div></div>`;
    const shb = el.querySelector('#cshare'); if (shb) shb.onclick = () => shareCard(LES.id);
    if (el.querySelector('#cmail') && window.lsT) lsT('email-ask/course-after-lesson-' + got);   // visitor stats: how often the ask is shown
    wireMail(el.querySelector('#cmail'), null, 'course-after-lesson-' + got);
    document.body.classList.add('celebrating');
    flameTo(S.streak); sfx('win'); buzz([20, 40, 20, 40, 60]);
    el.querySelectorAll('.medal [data-n]').forEach(m => { const n = +m.dataset.n, t0 = performance.now(); const f = tt => { const p = Math.min(1, (tt - t0 - 500) / 900); if (p > 0) m.textContent = Math.round(n * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); });
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) { const cf = el.querySelector('.confetti'), cols = ['#e39030', '#59a966', '#f6f3ec', '#dec18c', '#7cc4ff'];
      for (let i = 0; i < 60; i++) { const d = document.createElement('i'); d.style.left = Math.random() * 100 + '%'; d.style.background = cols[i % 5]; d.style.animationDuration = (2.2 + Math.random() * 2) + 's'; d.style.animationDelay = (.3 + Math.random() * 1.2) + 's'; cf.append(d); } }
    sheetState('', '', '', nx ? 'Continue' : 'Back to the course', true);
  }

};
/* ---------- Weekly email (optional): Kit form 10290186, tagged with the learner's region through the "region" custom field ---------- */
const KIT_FORM = 'https://app.kit.com/forms/10290186/subscriptions';
function mailForm(light) {
  const r = regionOf(S.region) || REGIONS[0];
  return `<form class="cmail${light ? ' wmail' : ''}" id="cmail" novalidate>
    <p class="kicker">What’s up this week</p><p class="cmt">One short email a week about what’s fruiting ${esc(rgIn(r.name))}, with one look-alike to know before you pick. Optional, and you can unsubscribe anytime.</p>
    <div class="cmrow"><label for="cmem" class="sr">Email address</label><input id="cmem" type="email" autocomplete="email" inputmode="email" placeholder="you@example.com"><button class="cmgo" type="submit">Sign me up</button></div>
    <p class="cmmsg" id="cmmsg" role="status" aria-live="polite"></p></form>`;
}
function wireMail(cm, done, spot) {
  if (!cm) return;
  cm.addEventListener('submit', async e => {
    e.preventDefault(); const em = cm.querySelector('#cmem').value.trim(), msg = cm.querySelector('#cmmsg');
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) { msg.textContent = 'That email address doesn’t look right.'; return; }
    msg.textContent = 'Sending…';
    try {
      const r0 = regionOf(S.region) || REGIONS[0], body = new FormData();
      body.append('email_address', em); body.append('fields[region]', r0.name);
      const r = await fetch(KIT_FORM, { method: 'POST', headers: { 'Accept': 'application/json' }, body });
      const j = await r.json().catch(() => ({}));
      if (r.ok && j.status === 'success') { S.subbed = 1; S.subReg = r0.id; save(); if (window.lsT) lsT('email/' + (spot || 'course') + '/' + r0.name); try { localStorage.setItem('ls_signup_region', r0.name); } catch (e) {} cm.innerHTML = '<p class="cmt"><b>Almost done.</b> Check your inbox and tap the link to confirm.</p>'; if (done) done(); }
      else msg.textContent = 'That didn’t go through. Try again in a minute.';
    } catch (err) { msg.textContent = 'That didn’t go through. Check your connection and try again.'; }
  });
}
/* ---------- FIELD: for fun, outdoors. Guided checks, badges and a finds journal. Never says a mushroom is safe to eat. ---------- */
const FKEY = 'ls_field_v1';
let F = (() => { try { const f = JSON.parse(localStorage.getItem(FKEY)); if (f && f.finds) return f; } catch (e) {} return null; })() || { finds: [], badges: {} };
const fsave = () => { try { localStorage.setItem(FKEY, JSON.stringify(F)); return true; } catch (e) { return false; } };
const BADGES = [
  { id: 'first', name: 'First find', how: 'Log any find', stk: 'img/stickers/hedgehog.webp' },
  { id: 'leaveit', name: 'Leave it', how: 'Walk away after a check fails', stk: 'img/stickers/jackolantern.webp' },
  { id: 'print', name: 'Spore printer', how: 'Log a find with a spore print', stk: 'img/stickers/blewit.webp' },
  { id: 'five', name: 'Five finds', how: 'Log five finds', stk: 'img/stickers/king_bolete.webp' },
  { id: 'snap', name: 'Naturalist', how: 'Photograph five finds', stk: 'img/stickers/turkey_tail.webp' },
  { id: 'stamp1', name: 'First stamp', how: 'Get an Observed stamp in your field journal', stk: 'img/stickers/lobster.webp' },
  { id: 'stamp5', name: 'Five pages', how: 'Get Observed stamps on five species', stk: 'img/stickers/scarlet_cup.webp' },
  { id: 'set', name: 'Full set', how: 'Stamp every page in one journal set', stk: 'img/stickers/chicken.webp' },
  { id: 'stamp15', name: 'Field naturalist', how: 'Get Observed stamps on 15 species', stk: 'img/stickers/wine_cap.webp' }];
/* spores for getting outside and looking: up to three logged finds a day count, so it can't be farmed */
function fieldBonus(n) {
  const t = today(); if (!S.fx || S.fx.d !== t) S.fx = { d: t, n: 0 };
  if (S.fx.n >= 3) { save(); return 0; }
  S.fx.n++; earn(n); return n;
}
const fieldAwards = (f) => [award('first'), f.res === 'fail' || f.res === 'unsure' ? award('leaveit') : null, f.print ? award('print') : null, F.finds.length >= 5 ? award('five') : null, F.finds.filter(x => x.photo).length >= 5 ? award('snap') : null].filter(Boolean);
/* a quick sighting: a photo of any mushroom, where it grows. No name is claimed and nothing is identified. */
async function snapSighting(file) {
  const photo = file && await shrink(file); if (!photo) { toast('That photo couldn\u2019t be read. Try again.'); return; }
  sfx('flip'); pickSpecies(photo);
}
function saveSighting(photo) {
  const f = { id: null, at: Date.now(), res: 'seen', print: false, photo, loc: null }; F.finds.push(f);
  if (!fsave()) { F.finds.pop(); fsave(); toast('This phone is out of room for more photos.'); return; }
  const r0 = rankOf(S.xp), n = fieldBonus(10), got = fieldAwards(f);
  sfx('win'); buzz([20, 40, 20]); tab = 'field'; home(); toast(gains(r0, n ? `Saved to your finds. +${n} spores` : 'Saved to your finds.', got));
}
/* the checks for one species: its "four checks" card, or the clues it teaches. Same list the lesson uses. */
const checksOf = l => { const r = l.steps.find(s => s.t === 'reveal' && /four checks/i.test(s.kicker || '')); if (r) return r.cards.map(c => c.d); const c = l.steps.find(s => s.t === 'clues'); if (c) return c.spots.map(x => `${x.t}. ${x.d}`); const r2 = l.steps.find(s => s.t === 'reveal'); return r2 ? r2.cards.map(c => c.d) : []; };
const speciesList = () => ORDER.filter(id => L[id].kind === 'species' && checksOf(L[id]).length);
const MONTH_FULL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
/* "Dec to Jan" on a card reads "December to January" */
const fullMonths = s => String(s).replace(/\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\b/g, m => MONTH_FULL[MON.indexOf(m)]);
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const seasonStep = id => L[id].steps.find(x => x.t === 'season') || (L[id + '+find'] ? L[id + '+find'].steps.find(x => x.t === 'season') : null);
/* ['Jan','Feb','Nov','Dec'] -> "November to February" */
function monthSpan(list) {
  const on = MON.map(m => list.includes(m)), n = on.filter(Boolean).length; if (n === 12) return 'all year';
  const runs = []; for (let i = 0; i < 12; i++) if (on[i] && !on[(i + 11) % 12]) { let j = i; while (on[(j + 1) % 12]) j++; runs.push(i === j ? MONTH_FULL[i] : `${MONTH_FULL[i]} to ${MONTH_FULL[j % 12]}`); }
  return runs.length === 1 && n === 2 ? runs[0].replace(' to ', ' and ') : andList(runs);
}
/* how this month compares with when the species is usually recorded in the learner's region: 'peak', 'edge' or 'off' */
function seasonNow(id) {
  const s = seasonStep(id); if (!s) return null;
  const v = s.months.map(x => x[1]), mx = Math.max(...v), m = new Date().getMonth(); if (!mx) return null;
  const peak = MON.filter((_, i) => v[i] >= .45 * mx);
  return { when: v[m] >= .45 * mx ? 'peak' : v[m] >= .12 * mx ? 'edge' : 'off', peak };
}
function inSeason() { return speciesList().filter(id => { const s = seasonNow(id); return s && s.when === 'peak'; }); }
/* where it grows in this region, from the lesson's own cards ("Its trees" / "Its wood"), for the habitat check */
function whereOf(id) {
  const l = L[id], fl = L[id + '+find'], cards = [...l.steps, ...(fl ? fl.steps : [])].filter(s => s.t === 'reveal').flatMap(s => s.cards);
  const t = cards.find(c => c.t === 'Its trees' || c.t === 'Its wood');
  return { where: l.where || '', detail: t ? t.d.replace(/^Here, l/, 'L').replace(/^Check around/, 'Look around') : '' };
}
function award(id) {
  if (F.badges[id]) return null;
  F.badges[id] = Date.now(); fsave(); return BADGES.find(b => b.id === id) || null;
}
/* the photo buttons: camera, or a photo already on the phone (a capture input alone forces the camera on Android) */
const CAM_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><circle cx="12" cy="13" r="3.6" fill="none" stroke="currentColor" stroke-width="2"/></svg>';
const GAL_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="14" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M5 17l5-5 3.5 3.5L16 13l3 3" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><circle cx="15.5" cy="9" r="1.6" fill="currentColor"/></svg>';
const jPhotoBtns = (again) => `<div class="jbtns"><label class="jbtn">${CAM_SVG}<span>${again ? 'Take another' : 'Take a photo'}</span><input type="file" accept="image/*" capture="environment" class="sr"></label><label class="jbtn">${GAL_SVG}<span>${again ? 'Pick another' : 'Pick a photo'}</span><input type="file" accept="image/*" class="sr"></label></div>`;
const wirePhotos = (el, fn) => el.querySelectorAll('.jbtns input[type=file]').forEach(i => i.onchange = async e => { const f = e.target.files[0]; if (!f) return; const p = await shrink(f); if (!p) { toast('That photo couldn’t be read. Try another.'); return; } fn(p); });

/* ---------- FIELD JOURNAL: one slot for each species in the learner's region. A slot is stamped "Observed" when
   the learner's own photo of a find went through every one of that species' checks. It never says "identified". ---------- */
/* "Dec 17" this year, "Dec 17, 2025" for older ones */
const jDate = at => { const d = new Date(at); return d.toLocaleDateString(undefined, d.getFullYear() === new Date().getFullYear() ? { month: 'short', day: 'numeric' } : { month: 'short', day: 'numeric', year: 'numeric' }); };
const stampOf = id => F.finds.find(f => f.id === id && f.obs);
const stampPhoto = id => { const s = F.finds.filter(f => f.id === id && f.obs && f.photo); return s.length ? s[s.length - 1].photo : null; };
/* sets: the course's own units ("Chanterelles", "Boletes"), with part 2s folded in */
function journalSets() {
  const m = new Map(), ok = new Set(speciesList());
  for (const u of C.units) {
    const ids = u.lessons.filter(id => ok.has(id)); if (!ids.length) continue;
    const name = u.title.replace(/,?\s*part \d+$/i, '');
    if (!m.has(name)) m.set(name, { name, ids: [] }); m.get(name).ids.push(...ids);
  }
  return [...m.values()];
}
const setKey = st => 'set:' + S.region + ':' + st.name;
const jCount = () => { const ids = speciesList(); return { got: ids.filter(stampOf).length, of: ids.length }; };
function journalCard() {
  const { got, of } = jCount(), recent = F.finds.filter(f => f.obs && L[f.id] && ORDER.includes(f.id)).slice(-4).reverse();
  return `<button class="jcard" id="jopen"><span class="jtxt"><span class="kicker">Field journal</span><b>${got} of ${of} found</b><small>Every mushroom in your ${esc(regionOf(S.region).name)} lessons has a page for your own photos.</small>
    <span class="jbar" aria-hidden="true"><i style="width:${of ? got / of * 100 : 0}%"></i></span></span>
    <span class="jfan" aria-hidden="true">${recent.length ? recent.map(f => `<img src="${f.photo || L[f.id].stk || L[f.id].hero}" alt="">`).join('') : `<img class="st" src="img/stickers/chanterelle.webp" alt=""><img class="st" src="img/stickers/king_bolete.webp" alt="">`}</span></button>`;
}
function buildJournal() {
  const box = $('#field'), learned = id => !!S.done[id] || S.preview, sets = journalSets(), { got, of } = jCount();
  box.innerHTML = `<button class="fback" id="fb"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>Field</button>
    <div class="jhead"><h2>Field journal</h2><p>${esc(regionOf(S.region).name)}, <b>${got} of ${of}</b> found</p></div>
    <p class="jhow">Learn a species, then find one outside. If your photo of it passes every check, its page gets an <b>Observed</b> stamp. Observed means it matched what you learned. It never means it’s safe to eat.</p>
    ${sets.map(st => { const n = st.ids.filter(stampOf).length, full = n === st.ids.length && st.ids.length > 1;
      return `<section class="jset${full ? ' full' : ''}"><div class="jsh"><h3>${esc(st.name)}</h3><span>${full ? 'Set complete' : `${n} of ${st.ids.length}`}</span></div>
      <div class="jgrid">${st.ids.map(id => { const l = L[id], s = stampOf(id), ph = s && stampPhoto(id), ok = learned(id);
        return `<button class="jslot${s ? ' got' : ok ? '' : ' locked'}" data-id="${id}" aria-label="${esc(l.title)}: ${s ? 'observed ' + jDate(s.at) : ok ? 'not found yet' : 'learn it first'}">
          <span class="jpic">${s ? `<img src="${ph || l.stk || l.hero}" alt=""${ph ? '' : ' class="st"'}>` : `<img class="st" src="${l.stk || l.hero}" alt="">`}${s ? '<span class="jstamp">Observed</span>' : ok ? '' : `<span class="jlock">${LOCK}</span>`}</span>
          <b>${esc(l.title)}</b>${s || ok ? `<small>${s ? jDate(s.at) : 'Not found yet'}</small>` : ''}</button>`; }).join('')}</div></section>`; }).join('')}
    <p class="fnote">Your photos stay on this phone. With an account, which pages are stamped is saved too, but not the photos.</p>`;
  $('#fb').onclick = () => { sfx('flip'); buildField(); $('#mscroll').scrollTop = 0; };
  box.querySelectorAll('.jslot').forEach(b => b.onclick = () => { const id = b.dataset.id; sfx('flip'); if (stampOf(id)) return journalPage(id); if (!learned(id)) { toast('Do its lesson first, then go find one.'); return; } fieldCheck(id); });
  $('#mscroll').scrollTop = 0;
}
/* one species' page: every photo logged for it, its stamp, and a way to log another */
function journalPage(id) {
  const box = $('#field'), l = L[id], s = stampOf(id), mine = F.finds.filter(f => f.id === id).reverse(), sn = seasonNow(id);
  box.innerHTML = `<button class="fback" id="fb"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>Field journal</button>
    <div class="jpage"><div class="jpbig">${stampPhoto(id) ? `<img src="${stampPhoto(id)}" alt="Your photo of what you logged as ${esc(l.title)}">` : `<img class="st" src="${l.stk || l.hero}" alt="">`}${s ? '<span class="jstamp big">Observed</span>' : ''}</div>
    <h2>${esc(l.title)}</h2><p class="jlatin">${esc(l.latin || '')}</p>
    <p class="jmeta">${s ? `First observed ${jDate(s.at)}${s.loc ? ', near ' + esc(s.loc) : ''}` : ''}${sn ? `<br>Most ${esc(regionOf(S.region).name)} records: <span class="nw">${monthSpan(sn.peak)}</span>` : ''}</p></div>
    <p class="jwarn"><b>Observed, not identified.</b> Your find matched every check you were taught. Before eating any wild mushroom, have it confirmed in person by an expert, like a mycological society ID table.</p>
    <div class="jsh ysec"><h3>Your log</h3><span>${mine.length === 1 ? '1 find' : mine.length + ' finds'}</span></div>
    <div class="finds jlog">${mine.map(f => `<div class="find"><div class="fph">${f.photo ? `<img src="${f.photo}" alt="Your photo">` : `<img class="st" src="${l.stk || l.hero}" alt="">`}</div>
      <div><b>${jDate(f.at)}</b>${f.loc ? `<small>Near ${esc(f.loc)}</small>` : ''}<span class="res ${f.res}">${f.obs ? 'Observed, passed every check' : f.res === 'pass' ? 'Passed every check, no photo' : f.res === 'fail' ? 'A check failed, left it' : 'Not sure, left it'}</span>${f.print ? '<span class="res print">Spore print</span>' : ''}</div></div>`).join('')}</div>
    <button class="btn jagain" id="jagain">Log another</button>`;
  $('#fb').onclick = () => buildJournal();
  $('#jagain').onclick = () => fieldCheck(id);
  $('#mscroll').scrollTop = 0;
}
/* journal badges and set stamps that a new Observed stamp may have earned */
function journalAwards(id, wasNew) {
  if (!wasNew) return [];
  const got = [award('stamp1')], n = F.finds.filter(f => f.obs).map(f => f.id).filter((x, i, a) => a.indexOf(x) === i).length;
  if (n >= 5) got.push(award('stamp5')); if (n >= 15) got.push(award('stamp15'));
  for (const st of journalSets()) if (st.ids.includes(id) && st.ids.length > 1 && st.ids.every(stampOf) && !F.badges[setKey(st)]) {
    F.badges[setKey(st)] = Date.now(); fsave(); award('set');
    got.push({ ...BADGES.find(b => b.id === 'set'), name: `${st.name}: set complete`, how: 'Every page in this set has an Observed stamp' }); }
  return got.filter(Boolean);
}
function buildField() {
  const box = $('#field'), m = new Date().getMonth(), now = inSeason();
  const learned = id => !!S.done[id] || S.preview;
  box.innerHTML = `
    <div class="fhead"><h2>Field</h2><p>Take what you learned outside. This part is just for fun: it never tells you a mushroom is safe to eat.</p></div>
    <p class="offnote" id="offnote" aria-live="polite"></p>
    ${journalCard()}
    ${challengeCard()}
    <button class="cta-big" id="found"><span>I think I found…</span><small>Go through each check</small></button>
    <label class="snap"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><circle cx="12" cy="13" r="3.6" fill="none" stroke="currentColor" stroke-width="2"/></svg>
      <span><b>Snap a mushroom</b><small>Photograph any mushroom where it grows. Then pick what you think it is, or just save it.</small></span><input type="file" accept="image/*" capture="environment" id="snapin" class="sr"></label>
    <label class="snapalt"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="14" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M5 17l4.5-5 3.5 3.5 2.5-2.5L19 17" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><circle cx="15.5" cy="9" r="1.6" fill="currentColor"/></svg>Or add one from your photos<input type="file" accept="image/*" id="snapgal" class="sr"></label>
    <p class="fnote snapnote">Logging what you see earns spores, with extra for your own photo, up to three finds a day. A photo is a record, not an ID.</p>
    ${now.length ? `<p class="kicker fk">In season in ${MONTH_FULL[m]}</p><div class="srow">${now.map(id => `<button class="sea" data-id="${id}"><img src="${L[id].stk || L[id].hero}" alt=""><span>${esc(L[id].title)}</span></button>`).join('')}</div>
      <p class="fnote">Based on when people have recorded each one. It’s not a forecast.</p>` : ''}
    <p class="kicker fk">Field badges</p>
    <div class="badges">${BADGES.map(b => `<div class="bdg${F.badges[b.id] ? ' got' : ''}"><span class="bcoin"><img src="${b.stk}" alt=""></span><b>${b.name}</b><small>${F.badges[b.id] ? 'Earned ' + jDate(F.badges[b.id]) : escName(b.how)}</small></div>`).join('')}</div>
    <p class="kicker fk">Your finds${F.finds.length ? ` (${F.finds.length})` : ''}</p>
    ${F.finds.length ? `<div class="finds jlog">${F.finds.slice().reverse().map(f => `<div class="find"><div class="fph">${f.photo ? `<img src="${f.photo}" alt="Your photo">` : `<img class="st" src="${L[f.id] ? (L[f.id].stk || L[f.id].hero) : 'img/stickers/puffball.webp'}" alt="">`}</div>
      <div><b>${esc(L[f.id] ? L[f.id].title : f.chn ? 'Challenge: ' + f.chn : f.res === 'seen' ? 'A mushroom' : f.id)}</b><small>${jDate(f.at)}${f.loc ? ', near ' + f.loc : ''}</small>
      <span class="res ${f.res}">${f.chn ? 'Weekly challenge' : f.res === 'seen' ? 'Spotted, not identified' : f.obs ? 'Observed, in your journal' : f.res === 'pass' ? 'Passed all checks, get it confirmed' : f.res === 'fail' ? 'A check failed, left it' : 'Not sure, left it'}</span>${f.print ? '<span class="res print">Spore print</span>' : ''}</div></div>`).join('')}</div>`
      : `<p class="fempty">No finds yet. When you’re out with a mushroom in front of you, tap “I think I found” and it gets saved here.</p>`}
    <p class="fnote">Finds stay on this phone. Locations are rounded to about a kilometer.</p>`;
  $('#found').onclick = () => { sfx('flip'); pickSpecies(); };
  $('#jopen').onclick = () => { sfx('flip'); buildJournal(); };
  $('#snapin').onchange = e => snapSighting(e.target.files[0]);
  $('#snapgal').onchange = e => snapSighting(e.target.files[0]);
  box.querySelectorAll('.sea').forEach(b => b.onclick = () => { if (!learned(b.dataset.id)) { toast('Learn this one first.'); return; } fieldCheck(b.dataset.id); });
}
function pickSpecies(photo) {
  const box = $('#field'), learned = id => !!S.done[id] || S.preview, ids = speciesList(), now = new Set(inSeason());
  const order = [...ids.filter(id => now.has(id)), ...ids.filter(id => !now.has(id))];
  box.innerHTML = `<button class="fback" id="fb"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>Field</button>
    ${photo ? `<div class="jsnap"><img src="${photo}" alt="Your photo"></div>` : ''}
    <h2 style="margin:6px 0 4px">${photo ? 'I think this is a…' : 'What do you think it is?'}</h2><p class="muted" style="margin:0 0 14px">Pick your best guess. Next you’ll run its checks, one by one.</p>
    ${photo ? `<button class="reset jjust" id="jjust">No idea, just save the photo</button>` : ''}
    ${[[order.filter(id => now.has(id)), `In season in ${MONTH_FULL[new Date().getMonth()]}`], [order.filter(id => !now.has(id)), 'Other months']].filter(g => g[0].length).map((g, i, all) => `${all.length > 1 ? `<p class="kicker fk">${g[1]}</p>` : ''}
    <div class="binder">${g[0].map(id => { const l = L[id], ok = learned(id), st = stampOf(id); return `<button class="mini jpick${ok ? '' : ' locked'}" data-id="${id}"><img src="${l.stk || l.hero}" alt=""><b>${esc(l.title)}${ok ? (st ? '<br><small>In your journal</small>' : '') : '<br><small>Learn it first</small>'}</b></button>`; }).join('')}</div>`).join('')}`;
  $('#fb').onclick = () => buildField();
  const jj = $('#jjust'); if (jj) jj.onclick = () => saveSighting(photo);
  box.querySelectorAll('.jpick').forEach(b => b.onclick = () => { if (!learned(b.dataset.id)) { toast('Do its lesson first, then come back.'); return; } fieldCheck(b.dataset.id, photo); });
  $('#mscroll').scrollTop = 0;
}
// Camera or gallery: capture="environment" forces the camera on Android, so the second input has no capture
const photoBtns = () => `<label class="fbtn">Take a photo<input type="file" accept="image/*" capture="environment" class="sr"></label><label class="fbtn">Pick a photo<input type="file" accept="image/*" class="sr"></label>`;
function shrink(file) {
  return new Promise(res => { const r = new FileReader(); r.onload = () => { const im = new Image(); im.onload = () => { const s = Math.min(1, 420 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = im.width * s; c.height = im.height * s; c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); res(c.toDataURL('image/jpeg', .72)); }; im.onerror = () => res(null); im.src = r.result; }; r.onerror = () => res(null); r.readAsDataURL(file); });
}
/* "on the Pacific Coast", "in the Southwest" */
const rgIn = n => (/Coast$/.test(n) ? 'on the ' : 'in the ') + n;
function fieldCheck(id, photo0) {
  const l = L[id], ref = (l.steps.find(s => s.t === 'clues') || {}).img || l.hero, w = whereOf(id), sn = seasonNow(id), rg = regionOf(S.region).name;
  /* the species' own checks, then one about the spot, worded for the learner's region */
  const checks = [...checksOf(l), ...(w.where ? [`Where it grows ${rgIn(rg)}: ${/^Douglas/.test(w.where) ? w.where : w.where[0].toLowerCase() + w.where.slice(1)}.${w.detail ? '|' + w.detail : ''}`] : [])];
  /* the last check is about the spot: it asks its own question under the photos (Dec 30 polish) */
  const isWhere = i => !!w.where && i === checks.length - 1;
  const ans = [], photos = []; let main = photo0 || null, k = photo0 ? 0 : -1;
  const seaNote = !sn ? '' : sn.when === 'peak' ? `<p class="jsea ok">In season now ${esc(rgIn(rg))}.</p>` : sn.when === 'edge' ? `<p class="jsea">Early or late ${esc(rgIn(rg))}. Most records: ${monthSpan(sn.peak)}.</p>` : `<p class="jsea off">Unusual for ${MONTH_FULL[new Date().getMonth()]} ${esc(rgIn(rg))}. Most records: ${monthSpan(sn.peak)}. Take extra care.</p>`;
  app.classList.remove('home'); dock.hidden = false; document.body.classList.remove('celebrating');
  const U = unitOf(id); document.documentElement.style.setProperty('--uc', U.color); document.documentElement.style.setProperty('--ucd', U.dark);
  app.innerHTML = `<div class="top"><button class="x" id="back" aria-label="Back"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"/></svg></button>
    <div class="prog" role="progressbar" aria-label="Check progress"><i id="prog"></i></div><span class="pill sp"><img src="${l.stk || l.hero}" alt="" style="width:30px;height:30px;object-fit:contain"></span></div><main id="stage"></main>`;
  $('#back').onclick = () => { if (k > 0 || (k === 0 && !photo0)) { k--; ans.pop(); show(); } else { tab = 'field'; home(); } };
  const show = () => {
    $('#prog').style.width = (Math.max(k, 0) / checks.length * 100) + '%';
    const st = $('#stage'); st.innerHTML = ''; const el = document.createElement('section'); el.className = 'step'; st.append(el);
    if (k < 0) {
      /* first, the learner's own photo of the find: the journal stamp needs it */
      el.innerHTML = `<p class="kicker">${esc(l.title)}</p><h2 class="fq">Snap your find</h2>
        <p class="muted" style="margin:0 0 12px">Get the underside and the base of the stem in the shot if you can. Your photo goes on its page in your journal.</p>
        <div class="jshot${main ? '' : ' empty'}">${main ? `<img src="${main}" alt="Your photo">` : `<span>${CAM_SVG}No photo yet</span>`}</div>${jPhotoBtns(!!main)}${seaNote}
        ${main ? '' : '<button class="reset jjust" id="jnoph">Go on without a photo (no journal stamp)</button>'}`;
      wirePhotos(el, p => { main = p; sfx('ok'); show(); });
      const np = $('#jnoph'); if (np) np.onclick = () => { main = null; k = 0; show(); };
      dock.hidden = false; sheetState('', '', '', main ? 'Run the checks' : 'Add a photo first', !!main); onGo = () => { k = 0; show(); };
    } else if (k < checks.length) {
      el.innerHTML = `${k === 0 && photo0 ? seaNote : ''}<p class="kicker">${esc(l.title)}, check ${k + 1} of ${checks.length}</p><h2 class="fq${checks[k].split('|')[0].length > 70 ? ' long' : ''}">${esc(checks[k].split('|')[0])}</h2>${checks[k].includes('|') ? `<p class="muted jdet">${esc(checks[k].split('|')[1])}</p>` : ''}
        <div class="fcmp"><figure><img src="${ref}" alt=""><figcaption>From the lesson</figcaption></figure>
        ${photos[k] || main ? `<div class="fmine"><label class="fslot"><img src="${photos[k] || main}" alt="Your photo"><span class="fchg">Change</span><input type="file" accept="image/*" class="sr"></label><p class="fcap">Yours</p></div>`
          : `<div class="fslot fpick"><span class="cam"><svg viewBox="0 0 24 24"><path d="M4 8h3l2-3h6l2 3h3v11H4z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><circle cx="12" cy="13" r="3.6" fill="none" stroke="currentColor" stroke-width="2"/></svg>Add your photo<small>Optional</small></span>
${photoBtns()}</div>`}</div>
        <p class="muted" style="margin:0">${isWhere(k) ? 'Does that fit where yours is?' : 'Does yours match?'}</p>
        <div class="ans fans"><button class="an" data-a="yes">${isWhere(k) ? 'Yes, it fits' : 'Yes, it matches'}</button><button class="an" data-a="no">No</button><button class="an" data-a="unsure">Not sure</button></div>`;
      el.querySelectorAll('.fslot input').forEach(i => i.onchange = async e => { const f = e.target.files[0]; if (!f) return; photos[k] = await shrink(f); show(); });
      el.querySelectorAll('.fans .an').forEach(b => b.onclick = () => {
        ans[k] = b.dataset.a; sfx(b.dataset.a === 'yes' ? 'ok' : 'flip'); buzz(15);
        if (b.dataset.a !== 'yes') { k = checks.length; show(); return; }
        k++; show();
      });
      dock.hidden = true;
    } else {
      const failAt = ans.findIndex(a => a !== 'yes'), res = failAt < 0 ? 'pass' : ans[failAt] === 'no' ? 'fail' : 'unsure', shot = main || photos.find(Boolean), obs = res === 'pass' && !!shot;
      $('#prog').style.width = '100%'; dock.hidden = false;
      const nw = NUMW[checks.length] || checks.length, nth = i => ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth'][i] || `number ${i + 1}`;
      const head = res === 'pass' ? `It passed all ${nw} checks` : res === 'fail' ? 'Leave it' : 'Not sure counts as no';
      const body = res === 'pass' ? 'That’s a good sign, not a green light. Get your first finds of any kind confirmed in person, at a mycological society ID table, before eating any.'
        : res === 'fail' ? `The ${nth(failAt)} check didn’t match: “${checks[failAt].split('|')[0]}”`
        : `You weren’t sure about the ${nth(failAt)} check. Leave it, or take photos to an ID table and ask.`;
      el.innerHTML = (obs ? `<div class="fres pass jobs"><div class="jpbig sm"><img src="${shot}" alt="Your photo"><span class="jstamp big">Observed</span></div>
        <h2>${stampOf(id) ? 'Another one for its page' : 'A new page in your journal'}</h2><p>It matched all ${nw} checks for the ${esc(/^(Pacific|Caesar)/.test(l.title) ? l.title : l.title[0].toLowerCase() + l.title.slice(1))}. That’s an observation, not an ID. Have any find confirmed in person by an expert before eating it.</p>${sn && sn.when === 'off' ? seaNote : ''}</div>`
        : `<div class="fres ${res}"><span class="fic">${res === 'pass' ? TICK : '<svg viewBox="0 0 24 24"><path d="M7 7l10 10M17 7L7 17" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round"/></svg>'}</span>
        <h2>${head}</h2><p>${esc(body)}</p></div>`) + `
        ${!obs && res === 'pass' ? '<p class="fnote" style="text-align:center">Add your own photo next time to stamp it in your journal.</p>' : ''}
        ${!obs && photos.filter(Boolean).length ? `<div class="fthumbs">${photos.filter(Boolean).map(p => `<img src="${p}" alt="Your photo">`).join('')}</div>` : ''}
        <label class="pv ftog"><input type="checkbox" id="fprint"> <span><b>I took a spore print</b><br><small>What color it is helps an expert check it.</small></span></label>
        <label class="pv ftog"><input type="checkbox" id="floc"> <span><b>Save a rough location</b><br><small>Rounded to about a kilometer. Stays on this phone.</small></span></label>
        <p class="fnote fpc">Poison Control: <a href="tel:18002221222">1-800-222-1222</a></p>`;
      sheetState('ok', res === 'pass' ? 'Every check done' : 'Good call', obs ? 'Your photo goes on its journal page.' : res === 'pass' ? 'It goes in your finds with the result.' : 'It goes in your finds, marked “left it.”', obs ? 'Stamp it' : 'Save find', true);
      onGo = async () => {
        const wasNew = obs && !stampOf(id);
        const f = { id, at: Date.now(), res, print: $('#fprint').checked, photo: shot || null, loc: null };
        if (obs) f.obs = 1;
        if ($('#floc').checked) f.loc = await roughLoc();
        F.finds.push(f);
        if (!fsave()) { f.photo = null; fsave(); }
        /* a species' first stamp is worth +20 on top, once per species, so it can't be farmed */
        const r0 = rankOf(S.xp), n = fieldBonus(f.photo ? 25 : 15) + (wasNew ? (earn(20), 20) : 0), got = [...fieldAwards(f), ...journalAwards(id, wasNew)];
        const msg = gains(r0, obs ? (n ? `Stamped in your journal. +${n} spores` : 'Stamped in your journal.') : n ? `Saved to your finds. +${n} spores` : 'Saved to your finds.');
        const after = () => { tab = 'field'; home(); if (obs) journalPage(id); toast(msg); };
        if (got.length) badgeWin(got, null, after); else after();
      };
    }
    window.scrollTo(0, 0);
  };
  show();
}
function roughLoc() {
  return new Promise(res => { try { navigator.geolocation.getCurrentPosition(p => res(`${p.coords.latitude.toFixed(2)}, ${p.coords.longitude.toFixed(2)}`), () => res(null), { timeout: 8000, maximumAge: 600000 }); } catch (e) { res(null); } });
}
function badgeWin(list, msg, after) {
  const st = $('#stage'); st.innerHTML = ''; const el = document.createElement('section'); el.className = 'step'; st.append(el);
  el.innerHTML = `<div class="celebrate"><div class="rays" aria-hidden="true"></div><div class="cwrap"><div class="eyebrow">Field badge</div>
    ${list.map(b => `<div class="artwrap"><span class="bcoin big"><img src="${b.stk}" alt=""></span></div><div class="cname">${b.name}</div><div class="clatin" style="font-style:normal">${b.how}</div>`).join('')}</div></div>`;
  document.body.classList.add('celebrating'); sfx('win'); buzz([20, 40, 20, 40, 60]); dock.hidden = false;
  sheetState('', '', '', 'Continue', true); onGo = after || (() => { tab = 'field'; home(); if (msg) toast(msg); });
}
/* ---------- RANKS, BADGES and the week's board: light extras around the lessons ---------- */
/* ranks follow a mushroom's own life, from spore to a full flush */
const RANKS = [
  [0, 'Spore', 'Where every mushroom starts: one tiny cell on the wind.'],
  [100, 'Hypha', 'The spore has landed and grown its first thread.'],
  [300, 'Mycelium', 'Threads branch and join into a web through soil and wood.'],
  [700, 'Pin', 'A knot of threads swells into a pinhead, the start of a mushroom.'],
  [1300, 'Button', 'The young mushroom takes shape, its cap still closed.'],
  [2200, 'Young cap', 'The cap opens and the underside shows for the first time.'],
  [3500, 'Fruiting body', 'A full-grown mushroom, dropping spores of its own.'],
  [5500, 'Full flush', 'A whole patch up at once. You know your woods.']];
const rankOf = xp => { let r = 0; RANKS.forEach((k, i) => { if (xp >= k[0]) r = i; }); return r; };
const G = 'fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"';
const RANK_ART = [
  `<ellipse cx="24" cy="24" rx="5.5" ry="8" transform="rotate(24 24 24)" fill="var(--gold)" stroke="currentColor" stroke-width="2.4"/>`,
  `<ellipse cx="12" cy="30" rx="4" ry="5.6" transform="rotate(24 12 30)" fill="var(--gold)" stroke="currentColor" stroke-width="2.4"/><path d="M16 27c5-5 7 2 12-3s6-8 10-8" ${G}/>`,
  `<path d="M24 25c-5-1-9-6-14-5M24 25c2-6 8-7 9-13M24 25c6 1 9 6 15 4M24 25c-2 6-8 7-10 13M17 22c-1-4-4-5-5-9M30 15c3 0 5-2 8-2M33 27c1 4 4 5 5 9M19 33c-3 0-5 2-8 2" ${G}/><circle cx="24" cy="25" r="2.6" fill="var(--gold)" stroke="currentColor" stroke-width="2"/>`,
  `<path d="M6 34h36M24 34V24" ${G}/><circle cx="24" cy="20" r="4.4" fill="var(--gold)" stroke="currentColor" stroke-width="2.4"/><path d="M24 34c-3 3-7 2-9 6M24 34c3 3 7 2 9 6" ${G} opacity=".55"/>`,
  `<path d="M6 38h36" ${G}/><path d="M19 38v-9h10v9" ${G}/><path d="M14 29c0-9 4-15 10-15s10 6 10 15c-3 1.6-17 1.6-20 0z" fill="var(--gold)" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/>`,
  `<path d="M6 40h36" ${G}/><path d="M21 40V26h6v14" ${G}/><path d="M9 27c1-9 7-15 15-15s14 6 15 15c-6 2-24 2-30 0z" fill="var(--gold)" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/>`,
  `<path d="M6 41h36" ${G}/><path d="M21.5 41V25h5v16" ${G}/><path d="M5 23c3-8 10-12 19-12s16 4 19 12c-8 3-30 3-38 0z" fill="var(--gold)" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/><path d="M14 25.5l-1.500 4M19 26l-.8 4.500M24 26.200V31M29 26l.8 4.500M34 25.500l1.500 4" ${G} stroke-width="1.8"/>`,
  `<path d="M4 41h40" ${G}/><path d="M22 41V24h4v17M9.500 41V33h3v8M36 41V31h3v10" ${G}/><path d="M11 23c2-7 7-10 13-10s11 3 13 10c-6 2.400-20 2.400-26 0z" fill="var(--gold)" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/><path d="M4 33c1-4 4-6 7-6s6 2 7 6c-3 1.200-11 1.200-14 0zM31 31c1-4 3.500-6 6.500-6s5.500 2 6.500 6c-3 1.200-10 1.200-13 0z" fill="var(--gold)" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/>`];
const rankArt = i => `<svg viewBox="0 0 48 48" aria-hidden="true">${RANK_ART[i]}</svg>`;
/* course badges: each is earned once and kept (S.bd). The field badges above sit beside them. */
const CBADGES = [
  { id: 'first', name: 'First card', how: 'Finish your first lesson', stk: 'img/stickers/chanterelle.webp', ok: x => x.done >= 1 },
  { id: 'safety', name: 'Safety first', how: 'Finish the Foundations unit', stk: 'img/stickers/death_cap.webp', ok: x => x.basics },
  { id: 'clean', name: 'Sharp eye', how: 'Finish a lesson with no misses', stk: 'img/stickers/lions_mane.webp', ok: x => !!S.clean },
  { id: 's3', name: 'Three days running', how: 'Reach a three-day streak', stk: 'img/stickers/puffball.webp', ok: x => x.best >= 3 },
  { id: 's7', name: 'A week in the woods', how: 'Reach a seven-day streak', stk: 'img/stickers/morel.webp', ok: x => x.best >= 7 },
  { id: 's30', name: 'Thirty days running', how: 'Reach a 30-day streak', stk: 'img/stickers/matsutake.webp', ok: x => x.best >= 30 },
  { id: 'ten', name: 'Ten cards', how: 'Collect ten cards', stk: 'img/stickers/oyster.webp', ok: x => x.done >= 10 },
  { id: 'fifty', name: 'Fifty cards', how: 'Collect 50 cards', stk: 'img/stickers/cauliflower.webp', ok: x => x.done >= 50 },
  { id: 'trees', name: 'Tree reader', how: 'Finish five tree lessons', stk: 'img/stickers/chaga.webp', ok: x => x.kind.tree >= 5 },
  { id: 'where', name: 'Knows where to look', how: 'Finish five where-to-look lessons', stk: 'img/stickers/black_trumpet.webp', ok: x => x.kind.find >= 5 },
  { id: 'review', name: 'Still sharp', how: 'Do five daily reviews', stk: 'img/stickers/hen.webp', ok: x => (S.rvn || 0) >= 5 },
  { id: 'twins', name: 'Twin spotter', how: 'Do seven look-alike reviews', stk: 'img/stickers/destroying_e.webp', ok: x => (S.lkn || 0) >= 7 },
  { id: 'chal', name: 'Out the door', how: 'Do three weekly challenges', stk: 'img/stickers/shaggy_mane.webp', ok: x => Object.keys(S.ch || {}).length >= 3 }];
function newBadges() {
  S.bd = S.bd || {}; const ids = Object.keys(S.done).filter(id => L[id] && id !== '__review' && id !== '__twins'), kind = {};
  ids.forEach(id => kind[L[id].kind] = (kind[L[id].kind] || 0) + 1);
  const x = { done: ids.length, kind, best: Math.max(S.best || 0, S.streak || 0), basics: ids.length > 0 && basicsDone() }, got = [];
  for (const b of CBADGES) if (!S.bd[b.id] && b.ok(x)) { S.bd[b.id] = Date.now(); got.push(b); }
  if (got.length) save(); lbPost(); return got;
}
/* what just changed, as one line for a toast (r0 is the rank before the spores were added) */
function gains(r0, base, extra = []) {
  const r = rankOf(S.xp), b = [...newBadges(), ...extra];
  return base + (r > r0 ? ` New rank: ${RANKS[r][1]}.` : '') + (b.length ? ` Badge: ${b.map(x => x.name).join(', ')}.` : '');
}
/* the same, as rows on a celebration screen (ev is what earn() returned) */
function upsHTML(r0, ev) {
  const r = rankOf(S.xp), rows = [];
  if (r > r0) rows.push(`<div class="up"><span class="upart rk">${rankArt(r)}</span><span><small>New rank</small><b>${RANKS[r][1]}</b></span></div>`);
  newBadges().forEach(b => rows.push(`<div class="up"><span class="upart"><img src="${b.stk}" alt=""></span><span><small>Badge earned</small><b>${b.name}</b></span></div>`));
  if (ev && ev.used) rows.push(`<div class="up"><span class="upart rk">${RAIN}</span><span><small>Streak kept</small><b>A rain day covered yesterday</b></span></div>`);
  if (ev && ev.rain) rows.push(`<div class="up"><span class="upart rk">${RAIN}</span><span><small>${S.streak} days in a row</small><b>Rain day earned</b></span></div>`);
  return rows.length ? `<div class="ups">${rows.join('')}</div>` : '';
}
const RAIN = `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M14 27a8 8 0 0 1 1-16 11 11 0 0 1 21 3 6.500 6.500 0 0 1-1 13z" fill="var(--gold)" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/><path d="M17 33l-2 6M25 33l-2 6M33 33l-2 6" ${G}/></svg>`;
function buildYou() {
  newBadges(); /* catches up anyone who started before badges */
  const box = $('#you'), r = rankOf(S.xp), nxt = RANKS[r + 1], st = streakNow(), t = today(), reg = regionOf(S.region);
  const pct = nxt ? Math.round((S.xp - RANKS[r][0]) / (nxt[0] - RANKS[r][0]) * 100) : 100;
  const days = new Set(S.days || []), rain = new Set(S.rain || []); if (S.last) days.add(S.last);
  const strip = [...Array(7)].map((_, i) => { const d = new Date(t); d.setDate(d.getDate() - (6 - i)); const k = d.getTime(); return `<span class="${rain.has(k) ? 'rain' : days.has(k) ? 'on' : ''}${i === 6 ? ' now' : ''}"><i>${rain.has(k) ? RAIN : days.has(k) ? TICK : ''}</i>${'SMTWTFS'[d.getDay()]}</span>`; }).join('');
  const all0 = [...CBADGES.map(b => [b, (S.bd || {})[b.id]]), ...BADGES.map(b => [b, F.badges[b.id]])], all = [...all0.filter(x => x[1]), ...all0.filter(x => !x[1])], have = all.filter(x => x[1]).length; /* earned first */
  box.innerHTML = `<h2 class="ctitle">Your progress</h2>
    <div class="rankc"><div class="rktop"><span class="rkart">${rankArt(r)}</span><div><p class="kicker">Rank ${r + 1} of ${RANKS.length}</p><b class="rkname">${RANKS[r][1]}</b><p class="rkd">${RANKS[r][2]}</p></div></div>
      <div class="rkbar" role="progressbar" aria-label="Progress to the next rank" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><i style="width:${pct}%"></i></div>
      <p class="rknext">${nxt ? `<b>${(nxt[0] - S.xp).toLocaleString()}</b> more spores to reach <b>${nxt[1]}</b>` : `<b>${S.xp.toLocaleString()}</b> spores. The top rank.`}</p>
      <div class="rkrow">${RANKS.map((k, i) => `<span class="${i <= r ? 'got' : ''}${i === r ? ' cur' : ''}" title="${k[1]}: ${k[0].toLocaleString()} spores">${rankArt(i)}</span>`).join('')}</div></div>
    <div class="strk"><div class="strkn${S.last === t ? '' : ' cold'}"><svg aria-hidden="true"><use href="#i-fire"/></svg><b>${st}</b><span>day streak${S.best > st ? `<small>Longest: ${S.best} days</small>` : ''}</span></div>
      <div class="wkstrip" aria-hidden="true">${strip}</div>
      <p class="fnote">${st && S.last !== t ? 'Do a lesson or a review today to keep your streak. ' : !st ? 'Finish a lesson to start a streak. ' : ''}${S.frz ? (S.frz === 1 ? 'You have a rain day saved, which covers one missed day.' : `You have ${NUMW[S.frz] || S.frz} rain days saved. Each one covers a missed day.`) : 'Every 7 days in a row earns a rain day, which covers one missed day.'}</p></div>
    <div class="jsh ysec"><h3>This week</h3></div>
    <div class="wkc"><b>${weekXP().toLocaleString()}</b><span>spores${(S.bwk || 0) > weekXP() ? `<small>Your best week: ${S.bwk.toLocaleString()}</small>` : weekXP() ? '<small>Your best week so far</small>' : '<small>A new week starts every Monday</small>'}</span></div>
    <p class="fnote spnote">Spores come from lessons, daily reviews, look-alike reviews, the weekly challenge and logging what you see outside.</p>
    <div id="board"></div>
    <div class="jsh ysec"><h3>Badges</h3><span>${have} of ${all.length}</span></div>
    <div class="badges">${all.map(([b, at]) => `<div class="bdg${at ? ' got' : ''}"><span class="bcoin"><img src="${b.stk}" alt=""></span><b>${b.name}</b><small>${at ? 'Earned ' + jDate(at) : escName(b.how)}</small></div>`).join('')}</div>`;
  boardBox();
}
/* ---------- the week's board: optional, only for people who are logged in and choose to join (see sync.js and supabase.sql).
   Learners appear under a made-up trail name, never an email. Scores are this week's spores, by region. ---------- */
const TRAIL_A = ['Quiet', 'Mossy', 'Early', 'Patient', 'Misty', 'Careful', 'Wandering', 'Golden', 'Hidden', 'Autumn', 'Rainy', 'Steady', 'Curious', 'Lucky', 'Shady', 'Northern', 'Hollow', 'Dappled', 'Frosty', 'Humble'];
const TRAIL_B = ['Chanterelle', 'Morel', 'Bolete', 'Hedgehog', 'Puffball', 'Oyster', 'Trumpet', 'Polypore', 'Milkcap', 'Russula', 'Hemlock', 'Madrone', 'Tanoak', 'Birch', 'Alder', 'Cedar', 'Spruce', 'Maple'];
const trailName = () => TRAIL_A[Math.floor(Math.random() * TRAIL_A.length)] + ' ' + TRAIL_B[Math.floor(Math.random() * TRAIL_B.length)];
function lbPost() {
  if (!S.lb || !S.nick || !S.region || !window.__lsSync || !__lsSync.post) return Promise.resolve(false);
  return __lsSync.post({ name: S.nick, region: S.region, week: weekId(), week_xp: Math.min(weekXP(), 20000), streak: streakNow() });
}
async function boardBox() {
  const el = $('#board'), A = window.__lsAcct, reg = regionOf(S.region); if (!el) return;
  if (!A || !A.ready) { el.innerHTML = ''; return; } /* accounts are not switched on */
  if (!A.user || !window.__lsSync) { el.innerHTML = `<p class="lbnote"><a href="../login/?new">Sign up</a> or <a href="../login/">log in</a> to join the weekly board for the ${esc(reg.name)}. It\u2019s optional.</p>`; return; }
  if (!S.lb || !S.nick) {
    let nm = S.nick || trailName();
    el.innerHTML = `<div class="lbjoin"><b>Join the ${esc(reg.name)} board</b><p>See how your week compares with other learners in your region. You appear under a trail name, never your email.</p>
      <div class="lbname"><span id="lbn">${esc(nm)}</span><button class="reset" id="lbshuf">Pick another</button></div><button class="chgo" id="lbgo">Join the board</button></div>`;
    $('#lbshuf').onclick = () => { nm = trailName(); $('#lbn').textContent = nm; sfx('flip'); };
    $('#lbgo').onclick = () => { S.nick = nm; S.lb = 1; save(); sfx('ok'); boardBox(); };
    return;
  }
  el.innerHTML = `<p class="lbnote">Loading the board\u2026</p>`;
  await lbPost(); const rows = await __lsSync.board(S.region, weekId());
  if (!$('#board')) return;
  if (!rows) { $('#board').innerHTML = `<p class="lbnote">The board couldn\u2019t load just now. Your spores are still counted.</p>`; return; }
  $('#board').innerHTML = `<div class="lbhead"><b>${esc(reg.name)} board</b><small>Spores this week</small></div>
    ${rows.length ? `<ol class="lbl">${rows.map((x, i) => `<li${x.me ? ' class="me"' : ''}><span class="lbr">${i + 1}</span><span class="lbnm">${esc(x.name)}${x.me ? ' <em>you</em>' : ''}</span><span class="lbx">${(+x.week_xp || 0).toLocaleString()}</span></li>`).join('')}</ol>` : `<p class="lbnote">Nobody is on the board yet this week. Finish a lesson and you\u2019ll be first.</p>`}
    <p class="fnote">You\u2019re on the board as ${esc(S.nick)}. It starts fresh every Monday.</p><button class="reset" id="lbleave">Leave the board</button>`;
  $('#lbleave').onclick = async () => { S.lb = 0; save(); if (__lsSync.leave) await __lsSync.leave(); boardBox(); };
}
document.addEventListener('ls-account', () => boardBox());

window.__course = { start, home, S: () => S, F: () => F, fieldCheck, setRegion, pickRegion };
newBadges(); /* quietly credits what was already earned before badges existed, so only new ones are announced */
/* /learn/?region=pac (or ?region=pacific-coast), from the region pages and the home page: skip the region picker.
   Someone already partway through another region is switched and told so; the region button switches back. */
(() => {
  const m = location.search.match(/[?&]region=([a-z-]+)/); if (!m) return;
  const SLUGS = { 'pacific-coast': 'pac', 'mountain-west': 'mtn', southwest: 'sw', 'midwest-great-lakes': 'mw', northeast: 'ne', 'south-southeast': 'se' };
  const r = regionOf(SLUGS[m[1]] || m[1]);
  try { history.replaceState(null, '', location.pathname + location.search.replace(/([?&])region=[a-z-]+&?/, '$1').replace(/[?&]$/, '') + location.hash); } catch (e) {}
  if (!r || r.id === S.region) return;
  const was = S.onb && S.region; setRegion(r.id);
  if (was) setTimeout(() => toast(`Switched to ${r.name}`), 400);
})();
home();
}
