(function () {
  'use strict';

  /* Skip: reduced motion or touch device (mobile already has native momentum) */
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if ('ontouchstart' in window || navigator.maxTouchPoints > 0) return;

  var ease   = 0.1;
  var curr   = window.scrollY;
  var target = window.scrollY;
  var rafId  = null;

  function maxScroll() {
    return Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
  }

  /* Skip if the event target is inside its own scrollable container */
  function isInScrollable(el) {
    while (el && el !== document.documentElement && el !== document.body) {
      var s  = window.getComputedStyle(el);
      var ov = s.overflow + s.overflowY + s.overflowX;
      if (/auto|scroll/.test(ov) &&
          (el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1)) {
        return true;
      }
      el = el.parentElement;
    }
    return false;
  }

  window.addEventListener('wheel', function (e) {
    if (e.ctrlKey || e.metaKey) return; /* allow browser pinch-zoom */
    if (isInScrollable(e.target)) return;

    e.preventDefault();
    target = Math.max(0, Math.min(target + e.deltaY, maxScroll()));
    if (!rafId) loop();
  }, { passive: false });

  function loop() {
    var d = target - curr;
    if (Math.abs(d) < 0.5) {
      curr = target;
      window.scrollTo(0, curr);
      rafId = null;
      return;
    }
    curr  += d * ease;
    window.scrollTo(0, Math.round(curr));
    rafId = requestAnimationFrame(loop);
  }

  /* Resync after keyboard arrows, Page Up/Down or scrollbar drag */
  window.addEventListener('scroll', function () {
    if (!rafId) {
      curr   = window.scrollY;
      target = window.scrollY;
    }
  }, { passive: true });

  window.addEventListener('resize', function () {
    var max = maxScroll();
    if (target > max) target = max;
    if (!rafId) curr = window.scrollY;
  }, { passive: true });
})();
