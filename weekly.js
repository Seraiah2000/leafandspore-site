/* Weekly email signup used on content pages (look-alike pairs). Same Kit form as the home page (10290186),
   with the region field. Counted as email/<data-spot>/<region> in visitor stats (stats.js). */
document.querySelectorAll('form.wkf').forEach(f => f.addEventListener('submit', async e => {
  e.preventDefault();
  const reg = f.querySelector('select').value, em = f.querySelector('input').value.trim(), msg = f.querySelector('.wkm');
  if (!reg) { msg.textContent = 'Pick your region so we send the right week.'; return; }
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) { msg.textContent = 'That email address doesn’t look right.'; return; }
  msg.textContent = 'Sending…';
  try {
    const body = new FormData(); body.append('email_address', em); body.append('fields[region]', reg);
    const r = await fetch('https://app.kit.com/forms/10290186/subscriptions', { method: 'POST', headers: { 'Accept': 'application/json' }, body });
    const j = await r.json().catch(() => ({}));
    if (r.ok && j.status === 'success') {
      msg.textContent = 'Almost done. Check your inbox and tap the link to confirm.'; f.reset();
      if (window.lsT) lsT('email/' + (f.dataset.spot || 'page') + '/' + reg);
      try { localStorage.setItem('ls_signup_region', reg); } catch (e) {}   // lets /confirmed/ open lesson 1 for this region
    } else msg.textContent = 'That didn’t go through. Try again in a minute.';
  } catch (err) { msg.textContent = 'That didn’t go through. Check your connection and try again.'; }
}));
