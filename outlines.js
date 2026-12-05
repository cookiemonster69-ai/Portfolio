(() => {
  if (!('ResizeObserver' in window)) return;

  document.querySelectorAll('.card').forEach((card, index) => {
    const canvas = document.createElement('canvas');
    const ink = canvas.getContext('2d');
    if (!ink) return;

    canvas.className = 'card-outline';
    canvas.setAttribute('aria-hidden', 'true');
    card.append(canvas);
    card.classList.add('has-outline');

    function draw() {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (!w || !h) return;

      const scale = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * scale);
      canvas.height = Math.round(h * scale);
      ink.setTransform(scale, 0, 0, scale, 0, 0);
      ink.lineCap = 'round';
      ink.lineJoin = 'round';
      const lean = [5, -3, 2, -4][index % 4];

      function stroke(width, opacity, path) {
        ink.lineWidth = width;
        ink.strokeStyle = `rgba(224, 229, 214, ${opacity})`;
        ink.beginPath();
        path();
        ink.stroke();
      }

      // Separate strokes leave small gaps and overlaps where a pen would lift.
      stroke(2, .86, () => {
        ink.moveTo(8, 13);
        ink.quadraticCurveTo(15, 1, 33, 5);
        ink.bezierCurveTo(w * .25, 9 + lean, w * .33, 1, w * .46, 4);
        ink.bezierCurveTo(w * .63, 12, w * .77, 1 + lean, w - 23, 7);
        ink.quadraticCurveTo(w - 8, 9, w - 6, 18);
      });
      stroke(1.6, .9, () => {
        ink.moveTo(w - 12, 13);
        ink.bezierCurveTo(w - 1, 25, w - 3, h * .34, w - 9 + lean, h * .54);
        ink.quadraticCurveTo(w - 3, h * .73, w - 6, h - 20);
        ink.quadraticCurveTo(w - 7, h - 6, w - 19, h - 7);
      });
      stroke(2.25, .79, () => {
        ink.moveTo(w - 13, h - 12);
        ink.quadraticCurveTo(w - 27, h - 4, w * .76, h - 8 - lean);
        ink.bezierCurveTo(w * .64, h - 13, w * .45, h - 1, w * .32, h - 5);
        ink.quadraticCurveTo(27, h - 10, 16, h - 6);
        ink.quadraticCurveTo(10, h - 6, 7, h - 14);
      });
      stroke(1.8, .93, () => {
        ink.moveTo(12, h - 11);
        ink.quadraticCurveTo(3, h - 16, 5, h * .71);
        ink.bezierCurveTo(10 + lean, h * .54, 1, h * .40, 4, h * .24);
        ink.quadraticCurveTo(2, 20, 11, 16);
      });
      stroke(.85, .48, () => {
        ink.moveTo(16, 10);
        ink.quadraticCurveTo(w * .17, 12, w * .35, 7);
        ink.moveTo(w - 12, h * .61);
        ink.quadraticCurveTo(w - 7, h - 25, w - 16, h - 14);
        ink.moveTo(10, h - 25);
        ink.quadraticCurveTo(14, h - 11, 29, h - 11);
      });
    }

    draw();
    new ResizeObserver(draw).observe(card);
  });
})();
