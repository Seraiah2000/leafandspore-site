/* Course progress sync (Dec 10). Does nothing until /ls-config.js has Supabase keys and the learner is logged in.
   Saves the course (ls_course_v1) and field journal (ls_field_v1) to one row per user; this phone's copy stays the fallback.
   Merge: lessons done and finds are combined, spores and streak take the higher number. Table: see supabase.sql. */
(async () => {
  const C = window.LS_CONFIG || {};
  if (!C.SUPABASE_URL || !C.SUPABASE_ANON_KEY) return;
  document.documentElement.classList.add('ls-accounts'); /* shows the welcome screen's log-in line */
  let sb;
  try { const { createClient } = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm'); sb = createClient(C.SUPABASE_URL, C.SUPABASE_ANON_KEY); }
  catch (e) { return; }
  const { data: { session } } = await sb.auth.getSession();
  if (!session) return;
  const uid = session.user.id, K = 'ls_course_v1', FK = 'ls_field_v1';
  const read = k => { try { return JSON.parse(localStorage.getItem(k)) || null; } catch (e) { return null; } };
  const merge = (a, b) => {
    if (!a) return b; if (!b) return a;
    const c = Object.assign({}, b, a);
    c.done = Object.assign({}, b.done || {}, a.done || {});
    c.xp = Math.max(a.xp || 0, b.xp || 0); c.streak = Math.max(a.streak || 0, b.streak || 0);
    c.last = Math.max(a.last || 0, b.last || 0) || null; c.region = a.region || b.region;
    return c;
  };
  const mergeF = (a, b) => {
    if (!a) return b; if (!b) return a;
    const seen = new Set(), finds = [];
    for (const f of [...(a.finds || []), ...(b.finds || [])]) { if (!seen.has(f.at)) { seen.add(f.at); finds.push(f); } }
    finds.sort((x, y) => x.at - y.at);
    return { finds, badges: Object.assign({}, b.badges || {}, a.badges || {}) };
  };
  // pull once, merge into this phone, reload if anything new arrived
  const { data: row } = await sb.from('course_progress').select('course, field').eq('user_id', uid).maybeSingle();
  const lc = read(K), lf = read(FK);
  const mc = merge(lc, row && row.course), mf = mergeF(lf, row && row.field);
  const changed = JSON.stringify(mc) !== JSON.stringify(lc) || JSON.stringify(mf) !== JSON.stringify(lf);
  if (mc) localStorage.setItem(K, JSON.stringify(mc));
  if (mf) localStorage.setItem(FK, JSON.stringify(mf));
  if (changed && !sessionStorage.getItem('ls_synced')) { sessionStorage.setItem('ls_synced', '1'); location.reload(); return; }
  // push whenever the local copy changes (checked every 15 s and when the app is hidden)
  let sent = '';
  const push = async () => {
    const body = { user_id: uid, course: read(K), field: read(FK), updated_at: new Date().toISOString() };
    const sig = JSON.stringify([body.course, body.field]);
    if (sig === sent) return;
    const { error } = await sb.from('course_progress').upsert(body);
    if (!error) sent = sig;
  };
  push(); setInterval(push, 15000);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') push(); });
  window.__lsSync = { push, user: session.user.email };
})();
