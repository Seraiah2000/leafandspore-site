/* Leaf & Spore accounts (Supabase). Paste the project URL and the publishable key (starts sb_publishable_; the older
   "anon" key also works) into SUPABASE_ANON_KEY to switch accounts on. Both values are meant to be public.
   Never put a secret key (sb_secret_ or service_role) here. Used by /login/ and the course. Setup steps: ACCOUNTS_SETUP.md
   in marketing/drafts/learn-course.
   GOOGLE_LOGIN, APPLE_LOGIN, PHONE_LOGIN: set each to true only after that provider is set up in Supabase
   (Authentication, Sign In / Providers); until then its button stays hidden. Email login is always on.
   FOUNDING_CHECKOUT_URL: leave empty while founding members only reserve (no payments). Once BeanChair LLC has a bank
   account and Stripe, paste a Stripe Payment Link (https://buy.stripe.com/...) here; /founding/ then sends people to pay.
   SUPABASE_LIB: our own copy of supabase-js 2.120.0 (landing/vendor/supabase.js), so no outside CDN is needed. */
window.LS_CONFIG = {
  SUPABASE_URL: 'https://anpuxffwzhuhvpcmjwbv.supabase.co',
  SUPABASE_ANON_KEY: 'sb_publishable_vCbbLhqZx3WOnNCGq5gg7Q_iDl2yXej',
  GOOGLE_LOGIN: false,
  APPLE_LOGIN: false,
  PHONE_LOGIN: false,
  COURSE_PATH: '/learn/',
  SUPABASE_LIB: '/vendor/supabase.js',
  FOUNDING_CHECKOUT_URL: ''
};
