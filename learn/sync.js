/* Course accounts and progress sync. Does nothing until /ls-config.js has Supabase keys; logging in is always optional.
   Saves the course (ls_course_v1) and field journal (ls_field_v1) to one row per learner; this device's copy stays the fallback.
   Merge: lessons done, finds and badges are combined, spores and streak take the higher number. Field photos never leave the device.
   Table and the delete-account function: see supabase.sql. The course reads window.__lsAcct to draw its account lines. */
(async () => {
  const C = window.LS_CONFIG || {};
  if (!C.SUPABASE_URL || !C.SUPABASE_ANON_KEY) return;
  document.documentElement.classList.add('ls-accounts'); /* shows the log-in lines */
  const A = window.__lsAcct = { ready: false, user: null };
  const tell = () => document.dispatchEvent(new Event('ls-account'));
  const lib = () => new Promise((ok, no) => {
    if (window.supabase) return ok();
    const s = document.createElement('script'); s.src = C.SUPABASE_LIB || '/vendor/supabase.js'; s.onload = ok; s.onerror = no; document.head.appendChild(s);
  });
  let sb, session;
  try { await lib(); sb = window.supabase.createClient(C.SUPABASE_URL, C.SUPABASE_ANON_KEY); session = (await sb.auth.getSession()).data.session; }
  catch (e) { A.ready = true; tell(); return; }
  A.ready = true;
  if (session && window.lsT) try { if (!localStorage.getItem('ls_stat_acct')) { localStorage.setItem('ls_stat_acct', '1'); lsT('account/signed-in'); } } catch (e) {}   // visitor stats: first sign-in on this device
  if (!session) { tell(); return; }

  const uid = session.user.id, K = 'ls_course_v1', FK = 'ls_field_v1', UK = 'ls_sync_uid';
  const read = k => { try { return JSON.parse(localStorage.getItem(k)) || null; } catch (e) { return null; } };
  const merge = (a, b) => { /* a is this device, b is the account */
    if (!a) return b; if (!b) return a;
    const c = Object.assign({}, b, a);
    c.done = Object.assign({}, b.done || {}, a.done || {});
    if (a.ch || b.ch) c.ch = Object.assign({}, b.ch || {}, a.ch || {});
    c.xp = Math.max(a.xp || 0, b.xp || 0); c.streak = Math.max(a.streak || 0, b.streak || 0);
    c.last = Math.max(a.last || 0, b.last || 0) || null; c.region = a.region || b.region;
    if (a.onb || b.onb) c.onb = a.onb || b.onb;
    /* streak extras, badges and the week's total (see earn() in app.js) */
    const newer = (a.last || 0) >= (b.last || 0) ? a : b, uni = (x, y, n) => [...new Set([...(x || []), ...(y || [])])].sort((p, q) => p - q).slice(-n);
    c.best = Math.max(a.best || 0, b.best || 0); c.rvn = Math.max(a.rvn || 0, b.rvn || 0); c.bwk = Math.max(a.bwk || 0, b.bwk || 0);
    c.frz = newer.frz || 0; c.clean = a.clean || b.clean; c.fx = newer.fx;
    c.days = uni(a.days, b.days, 40); c.rain = uni(a.rain, b.rain, 10);
    c.bd = Object.assign({}, a.bd || {}); for (const k in (b.bd || {})) c.bd[k] = Math.min(c.bd[k] || Infinity, b.bd[k]);
    const wa = a.wk, wb = b.wk; c.wk = !wa ? wb : !wb ? wa : wa.k === wb.k ? { k: wa.k, xp: Math.max(wa.xp || 0, wb.xp || 0) } : (wa.k > wb.k ? wa : wb);
    /* look-alike review: per card, keep the copy scheduled furthest ahead (the one reviewed last); today's count is the higher one */
    if (a.lk || b.lk) { c.lk = Object.assign({}, b.lk || {}); for (const k in (a.lk || {})) if (!c.lk[k] || (a.lk[k].next || 0) >= (c.lk[k].next || 0)) c.lk[k] = a.lk[k]; }
    const da = a.lkd, db = b.lkd; c.lkd = !da ? db : !db ? da : da.d === db.d ? { d: da.d, n: Math.max(da.n || 0, db.n || 0) } : (da.d > db.d ? da : db);
    c.lkn = Math.max(a.lkn || 0, b.lkn || 0);
    c.nick = a.nick || b.nick; c.lb = 'lb' in a ? a.lb : b.lb;
    /* safety agreement: keep the earliest time it was accepted */
    const sf = [a.safe, b.safe].filter(x => x && x.at).sort((x, y) => ((y.v || 1) - (x.v || 1)) || (x.at - y.at))[0]; if (sf) c.safe = sf;
    return c;
  };
  const mergeF = (a, b) => {
    if (!a) return b; if (!b) return a;
    const seen = new Set(), finds = [];
    for (const f of [...(a.finds || []), ...(b.finds || [])]) { if (!seen.has(f.at)) { seen.add(f.at); finds.push(f); } }
    finds.sort((x, y) => x.at - y.at);
    return { finds, badges: Object.assign({}, b.badges || {}, a.badges || {}) };
  };
  /* what goes to the account: everything except the learner's own photos */
  const bare = f => f && Object.assign({}, f, { finds: (f.finds || []).map(x => Object.assign({}, x, { photo: null })) });
  const sig = (c, f) => JSON.stringify([c, bare(f)]);
  const remote = async () => {
    const { data, error } = await sb.from('course_progress').select('course, field').eq('user_id', uid).maybeSingle();
    if (error) throw error;
    return data;
  };

  /* pull once, merge into this device, reload if anything new arrived */
  let row = null, pulled = false;
  try { row = await remote(); pulled = true; } catch (e) {}
  if (pulled) {
    /* progress left on this device by a different account is not mixed into this one */
    const other = localStorage.getItem(UK) && localStorage.getItem(UK) !== uid;
    const lc = other ? null : read(K), lf = other ? null : read(FK);
    const mc = merge(lc, row && row.course), mf = mergeF(lf, row && row.field);
    const before = JSON.stringify([read(K), read(FK)]), after = JSON.stringify([mc, mf]);
    if (other) { if (!mc) localStorage.removeItem(K); if (!mf) localStorage.removeItem(FK); }
    /* agreed at sign up on this device: goes into the account. Agreed on another device: not asked again here. */
    let ls = null; try { ls = JSON.parse(localStorage.getItem('ls_safety_v1')); } catch (e) {}
    const sv = x => (x && x.at) ? (x.v || 1) : 0;   /* newest terms version wins; within a version, the earliest agreement */
    if (mc && ls && ls.at && (sv(ls) > sv(mc.safe) || (sv(ls) === sv(mc.safe) && !(mc.safe.at <= ls.at)))) mc.safe = ls;
    if (mc && mc.safe && sv(mc.safe) > sv(ls)) localStorage.setItem('ls_safety_v1', JSON.stringify(mc.safe));
    if (mc) localStorage.setItem(K, JSON.stringify(mc));
    if (mf) localStorage.setItem(FK, JSON.stringify(mf));
    localStorage.setItem(UK, uid);
    /* the running course still holds the old copy, so start it again with the merged one (once per result, never in a loop) */
    if (before !== after && sessionStorage.getItem('ls_synced') !== after) { sessionStorage.setItem('ls_synced', after); location.reload(); return; }
  }

  /* push whenever this device's copy changes (checked every 15 s and when the app is hidden).
     The account's copy is merged in first, so two devices never wipe each other's lessons. */
  let sent = pulled ? sig(row && row.course, row && row.field) : '', busy = false;
  const push = async force => {
    if (busy) return; busy = true;
    try {
      let c = read(K), f = read(FK);
      if (!force && sig(c, f) === sent) return;
      if (!force) { const r = await remote(); c = merge(c, r && r.course); f = mergeF(f, r && r.field); }
      const { error } = await sb.from('course_progress').upsert({ user_id: uid, course: c, field: bare(f), updated_at: new Date().toISOString() });
      if (!error) sent = sig(read(K), read(FK));
    } catch (e) {} finally { busy = false; }
  };
  push(); setInterval(push, 15000);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') push(); });

  A.user = session.user.email || 'your account';
  document.documentElement.classList.add('ls-in'); /* hides the welcome screen's "Already have an account?" line */
  window.__lsSync = {
    push, user: A.user,
    /* "Reset progress": the cleared course replaces the account's copy instead of being merged back */
    reset: () => push(true),
    /* the week's board (optional): this learner's own line, and the top of their region for the week */
    post: async row => { try { const { error } = await sb.from('leaderboard').upsert(Object.assign({ user_id: uid, updated_at: new Date().toISOString() }, row)); return !error; } catch (e) { return false; } },
    board: async (region, week) => { try { const { data, error } = await sb.rpc('leaderboard_week', { p_region: region, p_week: week }); return error ? null : (data || []); } catch (e) { return null; } },
    leave: async () => { try { await sb.from('leaderboard').delete().eq('user_id', uid); } catch (e) {} },
    /* progress stays on this device after logging out */
    logout: async () => { await push(); try { await sb.auth.signOut({ scope: 'local' }); } catch (e) {} location.reload(); },
    remove: async () => {
      const { error } = await sb.rpc('delete_my_account');
      if (error) return false;
      try { await sb.auth.signOut({ scope: 'local' }); } catch (e) {}
      localStorage.removeItem(UK); location.reload(); return true;
    }
  };
  tell();
})();
