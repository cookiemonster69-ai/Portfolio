(() => {
  if (!document.querySelector('#grid')?.getContext('2d')) return;
  const canvas = document.querySelector('#grid');
  const context = canvas.getContext('2d');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let width, height, spacing, radius;
  let x, y, targetX, targetY;
  let amount = 0, targetAmount = 0, frame = 0, touch = null;
  let idleTimer = 0;

  function resize() {
    const bounds = canvas.getBoundingClientRect();
    width = bounds.width;
    height = bounds.height;
    const scale = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    context.setTransform(scale, 0, 0, scale, 0, 0);
    spacing = width < 500 ? 20 : 26;
    radius = Math.min(72, Math.max(48, Math.min(width, height) * .12));
    if (touch === null) {
      x = targetX = width * .62;
      y = targetY = height * .47;
    }
    draw();
  }

  function draw() {
    context.fillStyle = '#080a08';
    context.fillRect(0, 0, width, height);
    context.strokeStyle = 'rgba(169, 230, 113, .36)';
    context.lineWidth = 1;
    const force = amount * .45;
    const radiusSquared = radius * radius;
    context.beginPath();
    for (const vertical of [false, true]) {
      const lines = vertical ? width : height;
      const length = vertical ? height : width;
      const offset = (lines % spacing) / 2;
      for (let fixed = offset - spacing; fixed <= lines + spacing; fixed += spacing) {
        for (let step = -8; step < length + 16; step += 8) {
          const px = vertical ? fixed : step;
          const py = vertical ? step : fixed;
          const dx = px - x;
          const dy = py - y;
          const distance = (dx * dx + dy * dy) / radiusSquared;
          const falloff = Math.max(0, 1 - distance);
          const bend = .32 * force * falloff * falloff;
          const turn = .16 * force * falloff * falloff;
          const warpedX = px + dx * bend - dy * turn;
          const warpedY = py + dy * bend + dx * turn;
          if (step === -8) context.moveTo(warpedX, warpedY);
          else context.lineTo(warpedX, warpedY);
        }
      }
    }
    context.stroke();
  }

  function animate() {
    frame = 0;
    const ease = reducedMotion.matches ? 1 : .24;
    x += (targetX - x) * ease;
    y += (targetY - y) * ease;
    amount += (targetAmount - amount) * ease;
    if (Math.abs(targetAmount - amount) < .001) amount = targetAmount;
    draw();
    if (Math.abs(targetX - x) + Math.abs(targetY - y) > .25 || targetAmount !== amount) schedule();
  }

  function schedule() {
    if (!frame) frame = requestAnimationFrame(animate);
  }

  function position(event) {
    const bounds = canvas.getBoundingClientRect();
    targetX = event.clientX - bounds.left;
    targetY = event.clientY - bounds.top;
    schedule();
  }

  function release() {
    clearTimeout(idleTimer);
    targetAmount = 0;
    schedule();
  }


  window.addEventListener('pointerdown', event => {
    if (event.pointerType !== 'mouse' && event.isPrimary) touch = event.pointerId;
  }, { passive: true });

  window.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse' && event.pointerId !== touch) return;
    if (reducedMotion.matches) return;
    position(event);
    if (amount === 0) {
      x = targetX;
      y = targetY;
    }
    targetAmount = 1;
    clearTimeout(idleTimer);
    idleTimer = setTimeout(release, 160);
  }, { passive: true });

  for (const type of ['pointerup', 'pointercancel']) {
    window.addEventListener(type, event => {
      if (event.pointerId !== touch) return;
      touch = null;
      release();
    }, { passive: true });
  }
  document.documentElement.addEventListener('pointerleave', release);
  window.addEventListener('blur', release);
  resize();
  new ResizeObserver(resize).observe(canvas);
})();
