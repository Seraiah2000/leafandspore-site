/* Leaf & Spore visitor stats (GoatCounter: no cookies, no personal data, no cross-site tracking).
   Counts page views plus a few funnel steps, so we can see what brings people into the course.
   Pages call lsT('name') for their own steps (home page game, email signups, lessons).
   Everything below is counted by clicks on the page itself:
     cta/<page>/<section>   a link into the course (/learn/) from any other page
     walk/<site>/<city>     a guided-walk link on /walks/
     deck/<page>            a link to the card deck page
     out/<host>             any other link that leaves the site
   Dashboard: https://leafandspore.goatcounter.com (set CODE to the GoatCounter site code). */
(function () {
  var CODE = 'leafandspore';
  var q = [], host = location.hostname;
  var off = !CODE || location.protocol === 'file:' || /^(localhost|127\.|0\.0\.0\.0|\[::1\])/.test(host);
  if (navigator.doNotTrack === '1' || window.doNotTrack === '1' || navigator.globalPrivacyControl) off = true;   // privacy page promises this
  try { if (localStorage.getItem('ls_nostats')) off = true; } catch (e) {}   // set ls_nostats=1 on your own devices to skip counting yourself
  function slug(s) { return String(s || '').toLowerCase().replace(/[^a-z0-9/._-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80); }
  function send(path, title) {
    var gc = window.goatcounter;
    if (gc && gc.count) gc.count({ path: path, title: title || path, event: true });
    else q.push([path, title]);
  }
  window.lsT = function (name, title) {
    if (off || !name) return;
    var n = slug(name); send(n, title);
    // hero A/B test (home page): repeat the steps it should move under ab/hero-<variant>/...
    var ab; try { ab = localStorage.getItem('ls_ab_hero'); } catch (e) {}
    if (ab && /^(cta\/home|lesson\/first-|email\/)/.test(n)) send('ab/hero-' + ab + '/' + n.split('/').slice(0, 2).join('/'), title);
  };
  if (off) return;

  window.goatcounter = { endpoint: 'https://' + CODE + '.goatcounter.com/count' };
  var s = document.createElement('script');
  s.async = true; s.src = 'https://gc.zgo.at/count.js';
  s.setAttribute('data-goatcounter', window.goatcounter.endpoint);
  s.onload = function () { var a = q; q = []; a.forEach(function (x) { send(x[0], x[1]); }); };
  document.head.appendChild(s);

  function page() { var p = location.pathname.replace(/index\.html$/, '').replace(/^\/|\/$/g, ''); return slug(p) || 'home'; }
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]'); if (!a) return;
    var u; try { u = new URL(a.getAttribute('href'), location.href); } catch (err) { return; }
    var text = (a.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 60);
    if (a.dataset.walk) return window.lsT('walk/' + a.dataset.walk + '/' + (a.dataset.q || '').replace(/^mushroom foraging /i, ''), text);
    if (u.origin === location.origin) {
      if (/^\/deck(\/|$)/.test(u.pathname)) return window.lsT('deck/' + page(), text);
      if (/^\/learn(\/|$)/.test(u.pathname) && !/^\/learn(\/|$)/.test(location.pathname)) {
        var sec = a.closest('[id]'); return window.lsT('cta/' + page() + '/' + (sec ? sec.id : 'page'), text);
      }
      return;
    }
    if (/^https?:$/.test(u.protocol)) window.lsT('out/' + u.hostname.replace(/^www\./, ''), text);
  }, true);
})();
