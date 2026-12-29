/* Leaf & Spore accounts (Supabase). Paste the project URL and the publishable key (starts sb_publishable_; the older
   "anon" key also works) into SUPABASE_ANON_KEY to switch accounts on. Both values are meant to be public.
   Never put a secret key (sb_secret_ or service_role) here. Used by /login/ and the course. Setup steps: ACCOUNTS_SETUP.md
   in marketing/drafts/learn-course.
   GOOGLE_LOGIN: set to true only after the Google provider is set up in Supabase; until then the button stays hidden.
   SUPABASE_LIB: our own copy of supabase-js 2.120.0 (landing/vendor/supabase.js), so no outside CDN is needed. */
window.LS_CONFIG = {
  SUPABASE_URL: 'https://anpuxffwzhuhvpcmjwbv.supabase.co',
  SUPABASE_ANON_KEY: 'sb_publishable_vCbbLhqZx3WOnNCGq5gg7Q_iDl2yXej',
  GOOGLE_LOGIN: false,
  COURSE_PATH: '/learn/',
  SUPABASE_LIB: '/vendor/supabase.js'
};
