/* Dec 20 2026 (sre): show the whole mushroom, cap to base, unless a close-up is the point.
   A photo frame with a fixed shape (aspect-ratio or height in CSS) crops photos of another shape.
   For every photo that would lose more than a fifth of itself, the frame takes the photo's own shape
   (kept between portrait 3:4 and wide 16:10, and no taller than 70% of the screen). If it still loses
   more than a fifth (a banner with a set height), the frame narrows to the photo, or as a last resort the
   whole photo shows on a paper background. Tiny thumbnails, round
   badges, stickers and maps are left alone. Added to every page by tools/photo_fit.py. */
(function () {
  var SKIP = /stk|sticker|logo|icon|favicon|relief|map|terrain|tile|og\.jpg/i;
  function keepOf(nr, w, h) { var br = w / h; return Math.min(nr / br, br / nr); }
  function fit(im) {
    if (im.dataset.fit || !im.naturalWidth) return;
    var src = im.getAttribute('src') || '';
    if (!/\.jpe?g(\?|$)/i.test(src) || SKIP.test(src)) return;
    var r = im.getBoundingClientRect();
    if (Math.min(r.width, r.height) < 110) return;
    var cs = getComputedStyle(im);
    if (cs.objectFit !== 'cover' || cs.borderRadius.indexOf('50%') >= 0) return;
    var nr = im.naturalWidth / im.naturalHeight;
    if (keepOf(nr, r.width, r.height) >= 0.8) return;
    im.dataset.fit = '1';
    var a = Math.max(0.75, Math.min(1.6, nr));
    a = Math.max(a, r.width / (0.7 * innerHeight));
    im.style.aspectRatio = String(a);
    im.style.height = 'auto';
    requestAnimationFrame(function () {
      var r2 = im.getBoundingClientRect();
      if (!r2.height || keepOf(nr, r2.width, r2.height) >= 0.8) return;
      // a frame with a set height (a banner): narrow the frame to the photo instead of leaving wide bands
      im.style.aspectRatio = String(nr);
      im.style.height = '';
      im.style.width = 'auto';
      im.style.maxWidth = '100%';
      im.style.marginLeft = im.style.marginRight = 'auto';
      var r3 = im.getBoundingClientRect();
      if (!r3.height || keepOf(nr, r3.width, r3.height) < 0.8) {
        im.style.width = ''; im.style.aspectRatio = String(a); im.style.height = 'auto';
        im.style.objectFit = 'contain';
        im.style.background = '#f3ead6';
      }
    });
  }
  function all() { var ims = document.images; for (var i = 0; i < ims.length; i++) { var im = ims[i]; if (im.complete) fit(im); else im.addEventListener('load', function () { fit(this); }, { once: true }); } }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', all); else all();
  new MutationObserver(all).observe(document.documentElement, { childList: true, subtree: true });
})();
