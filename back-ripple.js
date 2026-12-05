/* ============================================================
   Window-wide pixel ripple for links marked  data-window-ripple
   On click: the same pixel ripple as your cards starts at the click
   point, spreads across the ENTIRE window, then the page changes.
   Load with:  <script src="./back-ripple.js" defer></script>
   ============================================================ */
(() => {
  /* ★ SETTINGS */
  const CFG = {
    durationMs: 650,     // time for the ripple to cross the window
    pixel: 7,            // square size (same as your card ripple)
    ringWidth: 37,       // thickness of the pixel front (same as your card ripple)
    glow: '#c6d880',     // same colours as your card ripple
    spark: '#f5f7e9',
  };

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let busy = false;
  let canvas = null;

  function ripple(px, py, done) {
    canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return done();
    canvas.setAttribute('aria-hidden', 'true');
    Object.assign(canvas.style, {
      position: 'fixed', inset: '0', width: '100%', height: '100%',
      zIndex: '9999', pointerEvents: 'none', display: 'block',
    });
    const w = canvas.width  = window.innerWidth;
    const h = canvas.height = window.innerHeight;
    document.body.appendChild(canvas);

    const s = CFG.pixel;
    // Far enough that the front fully leaves the window from the farthest corner
    const reach = Math.max(
      Math.hypot(px, py), Math.hypot(w - px, py),
      Math.hypot(px, h - py), Math.hypot(w - px, h - py)
    ) + CFG.ringWidth;
    const band = CFG.ringWidth + 12;
    const t0 = performance.now();

    // Draw the squares of one row between x = xa and x = xb
    function span(xa, xb, row, j, radius) {
      xa = Math.max(0, xa - s);
      xb = Math.min(w, xb + s);
      for (let i = Math.floor(xa / s), col = i * s; col < xb; col += s, i++) {
        const hash = (j * 31 + i * 67) % 19;
        const dist = Math.hypot(col + s / 2 - px, row + s / 2 - py);
        const front = Math.max(0, 1 - Math.abs(dist - radius + hash - 9) / CFG.ringWidth);
        if (front < 0.12) continue;
        ctx.globalAlpha = front * (hash % 3 ? 0.57 : 0.85);
        ctx.fillStyle = hash % 3 ? CFG.glow : CFG.spark;
        ctx.fillRect(col, row, s, s);
      }
    }

    function frame(now) {
      const p = Math.min(1, (now - t0) / CFG.durationMs);
      const radius = p * reach;
      const outer = radius + band, inner = radius - band;

      ctx.clearRect(0, 0, w, h);
      // Only walk the squares near the front: this keeps it smooth on a full window
      for (let row = 0, j = 0; row < h; row += s, j++) {
        const dy = Math.abs(row + s / 2 - py);
        if (dy > outer) continue;
        const dxMax = Math.sqrt(outer * outer - dy * dy);
        if (inner > dy) {
          const dxMin = Math.sqrt(inner * inner - dy * dy);
          span(px - dxMax, px - dxMin, row, j, radius);   // left of the click
          span(px + dxMin, px + dxMax, row, j, radius);   // right of the click
        } else {
          span(px - dxMax, px + dxMax, row, j, radius);
        }
      }
      ctx.globalAlpha = 1;

      if (p < 1) requestAnimationFrame(frame);
      else { ctx.clearRect(0, 0, w, h); done(); }
    }
    frame(t0);
  }

  document.addEventListener('click', (event) => {
    const link = event.target.closest('a[data-window-ripple]');
    if (!link) return;
    if (event.defaultPrevented || event.button !== 0 ||
        event.metaKey || event.ctrlKey || event.shiftKey || event.altKey ||
        reduced.matches) return;                  // normal link behaviour

    event.preventDefault();
    if (busy) return;
    busy = true;

    // Start where the user clicked (or the button's centre for keyboard "Enter")
    const r  = link.getBoundingClientRect();
    const px = event.detail ? event.clientX : r.left + r.width / 2;
    const py = event.detail ? event.clientY : r.top + r.height / 2;

    ripple(px, py, () => location.assign(link.href));
  });

  // If the visitor comes back with the browser's Back button, reset everything
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) { busy = false; if (canvas) canvas.remove(); }
  });
})();
