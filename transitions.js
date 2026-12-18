
(() => {
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const waves = new WeakMap();
  const pending = new WeakSet();
  const duration = 460;

  function ripple(card, event) {
    waves.get(card)?.remove();

    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    if (!context) return false;

    canvas.className = 'pixel-wave';
    canvas.setAttribute('aria-hidden', 'true');

    const bounds = card.getBoundingClientRect();
    const width = canvas.width = Math.max(1, card.clientWidth);
    const height = canvas.height = Math.max(1, card.clientHeight);

    const ratioX = (event.clientX - bounds.left) / bounds.width;
    const ratioY = (event.clientY - bounds.top) / bounds.height;

    const x = event.detail
      ? Math.min(1, Math.max(0, ratioX)) * width
      : width / 2;

    const y = event.detail
      ? Math.min(1, Math.max(0, ratioY)) * height
      : height / 2;

    const reach = Math.hypot(
      Math.max(x, width - x),
      Math.max(y, height - y)
    );

    const size = 7;

    card.append(canvas);
    waves.set(card, canvas);

    const start = performance.now();

    function paint(now) {
      if (!canvas.isConnected) return;

      const progress = Math.min(1, (now - start) / duration);
      const radius = progress * (reach + 12);

      context.clearRect(0, 0, width, height);

      for (let row = 0; row < height; row += size) {
        for (let col = 0; col < width; col += size) {
          const hash = (row * 31 + col * 67) % 19;

          const distance = Math.hypot(
            col + size / 2 - x,
            row + size / 2 - y
          );

          const front = Math.max(
            0,
            1 - Math.abs(distance - radius + hash - 9) / 37
          );

          if (front < .12) continue;

          context.globalAlpha = front * (hash % 3 ? .57 : .85);
          context.fillStyle = hash % 3 ? '#c6d880' : '#f5f7e9';

          context.fillRect(col, row, size, size);
        }
      }

      if (progress < 1) {
        requestAnimationFrame(paint);
      } else {
        requestAnimationFrame(() => canvas.remove());
      }
    }

    paint(start);
    return true;
  }

  document.addEventListener('click', event => {
    if (!event.isTrusted || event.defaultPrevented || reducedMotion.matches) return;

    const link = event.target.closest('a[data-ripple]');
    const card = link?.closest('.card');

    if (!link || !card) return;

    if (pending.has(link)) {
      event.preventDefault();
      return;
    }

    if (!ripple(card, event)) return;

    // Preserve native behaviour for new tabs and modified clicks.
    const opensNewTab =
      link.target === '_blank' ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      event.button !== 0;

    if (opensNewTab) return;

    // Allow the ripple to finish before same-tab navigation.
    event.preventDefault();
    pending.add(link);

    setTimeout(() => {
      pending.delete(link);
      window.location.assign(link.href);
    }, duration + 34);
  });

  document.addEventListener('auxclick', event => {
    if (event.button !== 1 || reducedMotion.matches) return;

    const link = event.target.closest('a[data-ripple]');
    const card = link?.closest('.card');

    if (card) ripple(card, event);
  });
})();

