// The demo of the reel: ?autoplay&once&clean plays 456 frames at 60 fps, the last one equals the first. The page itself does not need this file.
;(() => {
  'use strict';
  const params = new URLSearchParams(location.search), root = document.querySelector('.rc[data-live]'), app = root.app;
  if (params.get('board')) { root.classList.add('is-reel'); app.set(+params.get('board')); root.querySelector('.rc-cur').remove(); return; }
  if (!params.has('autoplay')) return;
  const F = 1000 / 60, q = s => root.querySelector(s);
  root.classList.add('is-reel');
  app.manual = true; app.set(0);
  const io = p => p < .5 ? 4 * p ** 3 : 1 - (2 - 2 * p) ** 3 / 2, cl = v => Math.min(1, Math.max(0, v));
  const at = (s, dx = 0, dy = 0) => () => { const r = q(s).getBoundingClientRect(); return [r.x + r.width / 2 + dx, r.y + r.height / 2 + dy]; };
  const hand = q('.rc-cur'), bag = q('[data-bag]'), HOME = [520, 560], grip = at('.rc-grip', 4, 4)(), t = app.geo().tray, k = innerWidth / 1440;
  const cur = { x: HOME[0] * k, y: HOME[1] * k };
  // [from frame, to frame, point]
  const MOVES = [[6, 25, () => grip], [32, 85, () => [grip[0] + t.x * k, grip[1] + t.y * k]], [138, 158, at('[data-split]', 60, 8)], [202, 222, at('[data-unit="1"]', 14, 8)], [262, 286, at('[data-save]', 40, 8)], [334, 350, at('[data-reset]', 20, 6)], [362, 412, () => [HOME[0] * k, HOME[1] * k]]];
  const DOWN = [[28, 88], [156, 164], [220, 228], [284, 292], [348, 356]];
  const CLICKS = { 160: '[data-split]', 224: '[data-unit="1"]', 288: '[data-save]', 352: '[data-reset]' };
  const send = type => bag.dispatchEvent(new PointerEvent(type, { pointerId: 1, button: 0, clientX: cur.x, clientY: cur.y, bubbles: true }));
  let m = -1, a = null;
  const point = f => {
    const i = MOVES.findLastIndex(v => f >= v[0]);
    if (i !== m && i >= 0) { m = i; a = [cur.x, cur.y]; }
    if (i >= 0) { const [s, e, to] = MOVES[i], b = to(), p = io(cl((f - s) / (e - s))), bow = Math.sin(Math.PI * p) * .08; cur.x = a[0] + (b[0] - a[0]) * p - (b[1] - a[1]) * bow; cur.y = a[1] + (b[1] - a[1]) * p + (b[0] - a[0]) * bow; }
    const d = Math.min(...DOWN.map(([s, e]) => f < s ? s - f : f > e ? f - e : 0));
    hand.style.transform = `translate(${cur.x - 4}px,${cur.y - 3}px) scale(${1.72 + .23 * cl(d / 5)})`;
  };
  point(0);
  const t0 = performance.now() + 100;
  let last = -1;
  const timer = setInterval(() => {
    const f = Math.floor((performance.now() - t0) / F + .04);
    if (f < 0 || f === last) return;
    for (let i = last + 1; i <= f; i++) {
      point(i);
      if (i === 28) send('pointerdown'); else if (i > 28 && i < 88) send('pointermove'); else if (i === 88) send('pointerup');
      if (CLICKS[i]) q(CLICKS[i]).click();
    }
    last = f;
    app.step(performance.now());
    if (f >= 464) clearInterval(timer);
  }, 1);
})();
