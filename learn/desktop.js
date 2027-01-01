/* Leaf & Spore course: desktop browsers (mouse, trackpad, keyboard).
   Leaves phones alone. On a computer it:
   - says "click" and "drag" where the lessons say "tap" and "swipe"
   - adds arrow buttons to the sideways photo strips (a mouse wheel can't scroll them)
   - adds keyboard shortcuts: Enter = Check / Continue, 1-9 = pick an answer, left/right arrows = sort a card */
(() => {
  const mq = matchMedia('(hover: hover) and (pointer: fine)');
  const desk = () => mq.matches;
  const root = document.documentElement;
  const setFlag = () => root.classList.toggle('ls-desk', desk());
  setFlag(); if (mq.addEventListener) mq.addEventListener('change', setFlag);

  /* ---------- wording ---------- */
  const SWAP = [
    [/\bSwipe for the next one\b/g, 'Use the arrows for the next one'],
    [/\bSwipe for (\d+) more photo/g, 'Use the arrows for $1 more photo'],
    [/\bSwipe for more\b/g, 'Use the arrows for more'],
    [/\b[Ss]wipe (right|left)\b/g, (m, d) => (m[0] === 'S' ? 'Drag ' : 'drag ') + d],
    [/\bTap\b(?! small)/g, 'Click'],
    [/\btap\b(?! small)/g, 'click'],
  ];
  const fix = t => { let o = t; for (const [re, to] of SWAP) o = o.replace(re, to); return o; };
  const fixNode = n => {
    if (n.nodeType === 3) { const v = n.nodeValue; if (/[Tt]ap|[Ss]wipe/.test(v)) { const f = fix(v); if (f !== v) n.nodeValue = f; } return; }
    if (n.nodeType !== 1 || n.closest('textarea,input')) return;
    for (const a of ['aria-label', 'title']) { const v = n.getAttribute(a); if (v && /[Tt]ap|[Ss]wipe/.test(v)) { const f = fix(v); if (f !== v) n.setAttribute(a, f); } }
    const w = document.createTreeWalker(n, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    while (w.nextNode()) { const c = w.currentNode; if (c.nodeType === 3) fixNode(c); else for (const a of ['aria-label', 'title']) { const v = c.getAttribute(a); if (v && /[Tt]ap|[Ss]wipe/.test(v)) { const f = fix(v); if (f !== v) c.setAttribute(a, f); } } }
  };

  /* ---------- sideways strips: arrow buttons ---------- */
  const ARROW = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d ? 'M9 5l7 7-7 7' : 'M15 5l-7 7 7 7'}" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  function strip(s) {
    if (s.dataset.hs || !s.parentNode) return; s.dataset.hs = 1;
    const wrap = document.createElement('div'); wrap.className = 'hs-wrap';
    s.parentNode.insertBefore(wrap, s); wrap.append(s);
    const mk = dir => { const b = document.createElement('button'); b.type = 'button'; b.className = 'hs-btn ' + (dir ? 'nx' : 'pv');
      b.setAttribute('aria-label', dir ? 'Next' : 'Previous'); b.tabIndex = -1; b.innerHTML = ARROW(dir);
      b.onclick = () => s.scrollBy({ left: (dir ? 1 : -1) * Math.max(160, s.clientWidth * .8), behavior: 'smooth' }); wrap.append(b); return b; };
    const pv = mk(0), nx = mk(1);
    const upd = () => { const max = s.scrollWidth - s.clientWidth - 4; pv.hidden = s.scrollLeft <= 4; nx.hidden = s.scrollLeft >= max; wrap.classList.toggle('hs-none', max <= 0); };
    s.addEventListener('scroll', upd, { passive: true }); addEventListener('resize', upd);
    s.querySelectorAll('img').forEach(i => i.complete || i.addEventListener('load', upd, { once: true }));
    upd(); setTimeout(upd, 300);
  }

  /* ---------- wide screens: the Learn tab's review cards and settings sit in a side column that stays put while the map scrolls ---------- */
  const wide = matchMedia('(min-width:1000px)');
  const rail = () => {
    const sc = document.getElementById('mscroll'), units = document.getElementById('units'); if (!sc || !units || units.parentNode !== sc && !sc.querySelector(':scope>.rail')) return;
    const r = sc.querySelector(':scope>.rail');
    if (wide.matches && !r) {
      const a = document.createElement('div'); a.className = 'rail';
      const kids = [...sc.children].filter(c => c !== units); kids.forEach(c => { if (units.compareDocumentPosition(c) & 4) c.dataset.after = 1; a.append(c); });
      sc.append(a);
    } else if (!wide.matches && r) {
      [...r.children].forEach(c => { if (c.dataset.after) sc.append(c); else sc.insertBefore(c, units); }); r.remove();
    }
  };
  if (wide.addEventListener) wide.addEventListener('change', rail);
  /* a lesson's big photo: tell the stylesheet its shape, so it can be sized to fit the window without cropping */
  const shape = () => document.querySelectorAll('.step>.ph:not([data-ar])').forEach(p => {
    const m = /([\d.]+)\s*\/\s*([\d.]+)/.exec(getComputedStyle(p).aspectRatio || ''); p.dataset.ar = 1;
    if (m && +m[2]) p.style.setProperty('--ar', (m[1] / m[2]).toFixed(4));
  });

  /* ---------- watch the app as it redraws ---------- */
  const STRIPS = '.lineup,.mstrip,.srow';
  const scan = n => {
    if (!desk() || n.nodeType !== 1 && n.nodeType !== 3) return;
    fixNode(n);
    if (n.nodeType === 1) { if (n.matches(STRIPS)) strip(n); n.querySelectorAll(STRIPS).forEach(strip); }
  };
  const mo = new MutationObserver(list => {
    rail(); shape();
    if (!desk()) return;
    for (const m of list) {
      if (m.type === 'characterData') fixNode(m.target);
      else m.addedNodes.forEach(scan);
    }
  });
  const start = () => {
    ['app', 'dock'].forEach(id => { const el = document.getElementById(id); if (el) { mo.observe(el, { childList: true, subtree: true, characterData: true }); scan(el); } });
    mo.observe(document.body, { childList: true });   // toasts and the report sheet are added to <body>
    rail();
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();

  /* ---------- keyboard ---------- */
  const visible = el => el && el.offsetParent !== null && !el.disabled;
  const PICK = '.an,.opt,.trait,.rc:not(.on),.flip';
  addEventListener('keydown', e => {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.isComposing) return;
    const t = e.target, tag = t && t.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (t && t.isContentEditable)) return;
    if (document.getElementById('repsheet')) return;            // the report-a-mistake dialog has its own keys
    const dock = document.getElementById('dock'), go = document.getElementById('go'), stage = document.getElementById('stage');
    if (!dock || dock.hidden || !stage) return;                  // only inside a lesson
    if (e.key === 'Enter') {
      if (t === go) return;                                      // the button handles its own Enter
      if (go && !go.disabled) { e.preventDefault(); go.click(); }
      return;                                                     // Check isn't ready yet: Enter works on the focused answer as usual
    }
    if (/^[1-9]$/.test(e.key)) {
      const list = [...stage.querySelectorAll(PICK)].filter(visible), b = list[+e.key - 1];
      if (b) { e.preventDefault(); b.click(); b.focus({ preventScroll: true }); }
      return;
    }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      const right = e.key === 'ArrowRight';
      const rb = stage.querySelector(right ? '.rb.yes' : '.rb.nope');
      if (visible(rb)) { e.preventDefault(); rb.click(); return; }
      if (t && t.closest && t.closest(STRIPS)) return;            // a focused strip scrolls itself
      const s = [...stage.querySelectorAll(STRIPS)].find(visible);
      if (s) { e.preventDefault(); s.scrollBy({ left: (right ? 1 : -1) * s.clientWidth * .8, behavior: 'smooth' }); }
    }
  });

  /* one-time tip on the first step with numbered answers or a swipe deck (Jan 1 polish: it used to show over the start screen, where there's nothing to answer, and stay over the card screen); a swipe deck gets the arrow keys instead */
  const TIP = 'ls_desk_tip_v1';
  const tip = () => {
    if (!desk() || innerWidth < 600) return; /* a narrow window has no room for it: it would cover the question */
    try { if (localStorage.getItem(TIP)) return; localStorage.setItem(TIP, 1); } catch (e) { return; }
    const el = document.createElement('div'); el.className = 'toast hs-tip on'; el.setAttribute('role', 'status');
    el.innerHTML = document.querySelector('#stage .pdeck') ? 'Keyboard: <kbd>←</kbd> <kbd>→</kbd> to sort, <kbd>Enter</kbd> to continue' : 'Keyboard: <kbd>1</kbd>–<kbd>9</kbd> to answer, <kbd>Enter</kbd> to check and continue';
    document.body.append(el); setTimeout(() => el.classList.remove('on'), 5200); setTimeout(() => el.remove(), 5800);
  };
  const dockEl = () => document.getElementById('dock');
  const asks = () => { const d = dockEl(), st = document.querySelector('#stage>.step'); return d && !d.hidden && st && st.querySelector(PICK + ',.pdeck') && !document.querySelector('.celebrate, .jshot, .fans, .fres'); };   /* only a step the keys work on: not the start or card screen, a tap-the-photo step or the Field check */
  const dmo = new MutationObserver(() => { if (asks()) { dmo.disconnect(); setTimeout(() => { if (asks()) tip(); else watchDock(); }, 600); } });
  const watchDock = () => { dmo.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] }); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', watchDock); else watchDock();
})();
