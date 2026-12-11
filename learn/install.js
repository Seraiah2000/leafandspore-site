/* Leaf & Spore: "put it on your phone" card.
   Shows the right steps for the browser someone is in:
   - Instagram, Facebook, TikTok and other in-app browsers can't add to the home screen, so it tells them to open a real browser first
   - Chrome / Edge / Samsung on Android (and desktop Chrome): a one-tap Install button
   - iPhone and iPad: Share, then Add to Home Screen
   Hidden once it's running from the home screen, or for 30 days after someone closes it.
   Used by the course (learn/) and the home page. */
(function () {
  var KEY = 'ls_install_hide';
  var ua = navigator.userAgent || '';
  var inApp = /Instagram|FBAN|FBAV|FB_IAB|FBIOS|Threads|Barcelona|TikTok|musical_ly|BytedanceWebview|Snapchat|Pinterest|LinkedInApp|\bLine\//i.test(ua);
  var appName = /Instagram/i.test(ua) ? 'Instagram' : /Threads|Barcelona/i.test(ua) ? 'Threads' : /FBAN|FBAV|FB_IAB|FBIOS/i.test(ua) ? 'Facebook'
    : /TikTok|musical_ly|Bytedance/i.test(ua) ? 'TikTok' : /Pinterest/i.test(ua) ? 'Pinterest' : /Snapchat/i.test(ua) ? 'Snapchat' : 'this app';
  var ios = /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  var android = /Android/i.test(ua);
  var mobile = ios || android;
  var prompt = null, mounts = [];

  function installed() {
    try { return matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches || navigator.standalone === true; } catch (e) { return false; }
  }
  function hidden() {
    try { var t = +localStorage.getItem(KEY); return t && Date.now() - t < 30 * 864e5; } catch (e) { return false; }
  }
  function hide() { try { localStorage.setItem(KEY, String(Date.now())); } catch (e) {} mounts.forEach(function (m) { m.el.innerHTML = ''; }); }

  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); prompt = e; redraw(); });
  window.addEventListener('appinstalled', function () { prompt = null; mounts.forEach(function (m) { m.el.innerHTML = ''; }); });

  var css = '.lsi{position:relative;border-radius:20px;padding:18px 18px 16px;margin:4px 0 18px;text-align:left;font-family:Nunito,system-ui,sans-serif}' +
    '.lsi.course{background:var(--card,#fff);border:2px solid var(--line,#e9e1cc);box-shadow:0 4px 0 var(--line,#e9e1cc);color:var(--ink,#1d2a20)}' +
    '.lsi.site{background:#0b4a2b;border:2px solid #2b5a40;color:#fbf6ea;margin:0 0 26px}' +
    '.lsi h3{margin:0 34px 6px 0;font:900 19px/1.25 Fraunces,Georgia,serif;display:flex;gap:10px;align-items:center}' +
    '.lsi h3 img{width:34px;height:34px;border-radius:9px;flex:none}' +
    '.lsi p{margin:0 0 10px;font-weight:700;font-size:15px;line-height:1.45}' +
    '.lsi ol{margin:0 0 10px;padding-left:22px;font-weight:700;font-size:15px;line-height:1.5}.lsi li{margin:3px 0}' +
    '.lsi .k{display:inline-block;min-width:26px;padding:0 6px;border-radius:7px;text-align:center;font-weight:900;background:rgba(127,127,127,.18)}' +
    '.lsi .row{display:flex;gap:10px;flex-wrap:wrap;align-items:center}' +
    '.lsi .go{border:0;border-radius:14px;padding:13px 20px;font:900 16px/1 Nunito,system-ui,sans-serif;cursor:pointer;color:#2a1a00;background:#ffc233;box-shadow:0 4px 0 #d9930b;min-height:44px}' +
    '.lsi .go:active{transform:translateY(3px);box-shadow:0 1px 0 #d9930b}' +
    '.lsi .soon{margin:12px 0 0;font-size:13px;font-weight:800;opacity:.75}' +
    '.lsi .x{position:absolute;top:8px;right:8px;width:40px;height:40px;border:0;background:none;color:inherit;opacity:.6;font-size:24px;line-height:1;cursor:pointer;border-radius:10px}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  var SHARE = '<svg width="16" height="18" viewBox="0 0 16 20" aria-hidden="true" style="vertical-align:-3px"><path d="M8 1v12M4 5l4-4 4 4M3 9H1.5v9.5h13V9H13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  function body(where) {
    var soon = '<p class="soon">Coming soon to the App Store and Google Play.</p>';
    if (inApp) {
      var menu = ios ? '<span class="k">•••</span> (top right)' : '<span class="k">⋮</span> (top right)';
      var open = ios ? '<b>Open in external browser</b> (or <b>Open in Safari</b>)' : '<b>Open in Chrome</b> (or <b>Open in browser</b>)';
      return '<p>You\'re in ' + appName + '\'s built-in browser, which can\'t save apps or keep your progress for long.</p>' +
        '<ol><li>Tap ' + menu + '.</li><li>Choose ' + open + '.</li><li>Then add Leaf &amp; Spore to your home screen from there.</li></ol>' +
        '<div class="row"><button class="go" data-a="copy">Copy link</button></div>' + soon;
    }
    if (where === 'site') {
      return '<p>Save it to your home screen and it opens like an app: its own icon, full screen, and lessons that work without signal. No app store needed.</p>' +
        '<div class="row"><a class="go" href="learn/?install" style="text-decoration:none;display:inline-flex;align-items:center">Open the course</a></div>' + soon;
    }
    if (prompt) {
      return '<p>Install it like an app: its own icon, full screen, and lessons that work without signal. No app store needed.</p>' +
        '<div class="row"><button class="go" data-a="install">Add to home screen</button></div>' + soon;
    }
    if (ios) {
      return '<p>It opens like an app, full screen, and lessons work without signal. No app store needed.</p>' +
        '<ol><li>Tap the Share button ' + SHARE + '. In Safari it can be inside the <span class="k">•••</span> menu.</li><li>Tap <b>Add to Home Screen</b> (scroll down or tap <b>More</b> if you don\'t see it).</li><li>Tap <b>Add</b>.</li></ol>' + soon;
    }
    if (android) {
      return '<p>It opens like an app, full screen, and lessons work without signal. No app store needed.</p>' +
        '<ol><li>Tap your browser\'s menu <span class="k">⋮</span>.</li><li>Tap <b>Add to Home screen</b> or <b>Install app</b>.</li></ol>' + soon;
    }
    return null;
  }

  function draw(m) {
    if (installed() || hidden()) { m.el.innerHTML = ''; return; }
    if (m.where === 'site' && !mobile) { m.el.innerHTML = ''; return; }
    var b = body(m.where);
    if (!b) { m.el.innerHTML = ''; return; }
    var icon = m.where === 'site' ? 'learn/img/app-icons/icon-192.png' : 'img/app-icons/icon-192.png';
    var title = inApp ? 'Open this in your browser first' : 'Put Leaf &amp; Spore on your phone';
    m.el.innerHTML = '<section class="lsi ' + m.where + '" aria-label="Add Leaf and Spore to your home screen"><button class="x" data-a="hide" aria-label="Close">×</button>' +
      '<h3><img src="' + icon + '" alt="">' + title + '</h3>' + b + '</section>';
    m.el.querySelectorAll('[data-a]').forEach(function (btn) {
      btn.onclick = function () {
        var a = btn.getAttribute('data-a');
        if (a === 'hide') hide();
        else if (a === 'install' && prompt) { var p = prompt; prompt = null; p.prompt(); (p.userChoice || Promise.resolve()).then(function () { redraw(); }); }
        else if (a === 'copy') {
          var url = location.origin + (m.where === 'site' ? '/' : location.pathname);
          var done = function () { btn.textContent = 'Copied. Paste it in your browser'; };
          try { navigator.clipboard.writeText(url).then(done, function () { window.prompt('Copy this link:', url); }); } catch (e) { window.prompt('Copy this link:', url); }
        }
      };
    });
  }
  function redraw() { mounts = mounts.filter(function (m) { return document.body.contains(m.el); }); mounts.forEach(draw); }

  /* where: 'course' (inside the course) or 'site' (home page). Pass an empty element to fill. */
  window.LSInstall = {
    mount: function (el, where) { if (!el) return; var m = { el: el, where: where || 'course' }; mounts.push(m); draw(m); },
    inApp: inApp, installed: installed
  };
})();
