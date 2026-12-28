// VECTOR Recycling · Sort — zero dependencies.
// Everything on the screen is drawn from seven numbers in S, so each action can be played, interrupted and rolled back along the same way.
;(() => {
  'use strict';
  const START = { paper: 1.8, glass: 2.4, metal: 1.0, mixed: 2.8 }, ADD = { paper: 1.6, glass: .8, metal: .4, mixed: -2.8 }, TOTAL = 8, BAG = 2.8;
  const KINDS = Object.keys(START), cl = v => Math.min(1, Math.max(0, v)), mix = (a, b, p) => a + (b - a) * p;
  const out = p => 1 - (1 - p) ** 3, io = p => p < .5 ? 4 * p ** 3 : 1 - (2 - 2 * p) ** 3 / 2, lin = p => p;

  const mount = root => {
    const q = s => root.querySelector(s), qa = s => [...root.querySelectorAll(s)], app = q('.rc-app');
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const bag = q('[data-bag]'), slot = q('.rc-slot'), zone = q('[data-zone]'), stack = q('[data-stack]'), cut = q('[data-split]'), save = q('[data-save]'), live = q('.rc-live');
    // x, y: the bag's way from its place; tray: load; split: bag → materials; share: kg → %; save: 0 button, 1 circle, 2 full ring, 3 saved
    const S = { x: 0, y: 0, lift: 0, tray: 0, split: 0, share: 0, save: 0 };
    let where = 'home', done = false, saved = false, told = true, scale = 1;

    const pos = el => { const a = el.getBoundingClientRect(), b = app.getBoundingClientRect(); return { x: (a.x - b.x) / scale, y: (a.y - b.y) / scale, w: a.width / scale, h: a.height / scale }; };
    let geo;
    const measure = () => {
      scale = innerWidth > 760 ? innerWidth / 1440 : 1; root.style.setProperty('--k', scale);
      const s = pos(slot), z = pos(zone), b = pos(stack), pic = q('.rc-pic'), f = innerWidth > 760 ? 1 : .62;
      geo = { tray: { x: z.x - s.x, y: z.y - s.y }, f, items: {} };
      let sum = 0;
      for (const k of KINDS.slice(0, 3)) {
        const w = (START[k] + ADD[k]) / TOTAL, el = q(`[data-it=${k}]`);
        geo.items[k] = { x: (b.x + b.w * (sum + w / 2) - s.x - geo.tray.x - pic.offsetLeft) / f - el.offsetLeft - el.offsetWidth / 2, y: (b.y + b.h / 2 - s.y - geo.tray.y - pic.offsetTop) / f - el.offsetTop - el.offsetHeight / 2 };
        sum += w;
      }
    };

    const val = {}; KINDS.forEach(k => { val[k] = q(`[data-val=${k}]`); });
    const draw = () => {
      const st = root.style, { split, share, save: v } = S;
      bag.style.setProperty('--x', `${S.x}px`); bag.style.setProperty('--y', `${S.y}px`); bag.style.setProperty('--lift', S.lift);
      const body = 1 - cl(split / .4); bag.style.setProperty('--body', body);
      bag.style.pointerEvents = body ? '' : 'none';
      st.setProperty('--fill', S.tray); st.setProperty('--split', split); st.setProperty('--share', share);
      q('[data-tray]').textContent = (BAG * S.tray).toFixed(1);
      const away = cl(Math.hypot(S.x, S.y) / 200);
      st.setProperty('--gone', away); q('[data-gone]').textContent = split > .5 ? 'All sorted' : where === 'tray' ? 'Bag in the tray' : '';
      ['paper', 'glass', 'metal'].forEach((k, i) => {
        const p = io(cl(split * 1.4 - i * .16)), g = geo.items[k], el = q(`[data-it=${k}]`);
        el.style.transform = `translate(${g.x * p}px,${g.y * p - [190, 20, 110][i] * Math.sin(Math.PI * p)}px) rotate(${(i - 1) * 10 * Math.sin(Math.PI * p)}deg) scale(${1 - .3 * p})`;
        el.style.opacity = 1 - cl((p - .84) / .16);
        qa('.rc-in li')[i].style.setProperty('--o', out(cl((split - .42 - i * .1) / .36)));
      });
      const grow = io(cl((split - .3) / .7));
      KINDS.forEach(k => {
        const kg = START[k] + ADD[k] * grow, b = val[k];
        q(`[data-seg=${k}]`).style.width = `${kg / TOTAL * 100}%`;
        b.textContent = share < .5 ? `${Math.abs(kg).toFixed(1)} kg` : `${Math.abs(kg / TOTAL * 100).toFixed(1)}%`;
        b.style.opacity = share && share < 1 ? Math.abs(1 - 2 * share) : ''; b.style.transform = share && share < 1 ? `translateY(${share < .5 ? -26 * share : 26 * (1 - share)}px)` : '';
      });
      const ready = (TOTAL - BAG + BAG * grow); q('[data-ready]').textContent = ready.toFixed(1); st.setProperty('--ready', ready / TOTAL);
      const wide = v < 1 ? 1 - io(v) : v > 2 ? out(v - 2) : 0;
      save.style.setProperty('--w', wide); save.style.setProperty('--run', cl(v - 1));
      save.style.setProperty('--l1', 1 - cl(v * 2.2)); save.style.setProperty('--l2', v < 1 ? cl(v * 2 - 1) : 1 - cl((v - 2) * 4)); save.style.setProperty('--l3', cl((v - 2) * 2 - .5));
    };

    const jobs = new Map();
    let raf = 0;
    const step = t => { for (const [k, a] of jobs) { const p = cl((t - a.t0) / a.ms); S[k] = mix(a.from, a.to, a.ease(p)); if (p === 1) { jobs.delete(k); a.done && a.done(); } } draw(); };
    const loop = t => { step(t); raf = jobs.size && !api.manual ? requestAnimationFrame(loop) : 0; };
    const go = (k, to, ms, { ease = out, delay = 0, done } = {}) => {
      if (calm) { S[k] = to; jobs.delete(k); done && done(); draw(); return; }
      jobs.set(k, { from: S[k], to, ms, ease, done, t0: performance.now() + delay });
      if (!raf && !api.manual) raf = requestAnimationFrame(loop);
    };

    const F = 1000 / 60, say = t => { live.textContent = t; };
    const sync = () => {
      cut.disabled = where !== 'tray' || done; cut.textContent = done ? 'Separated' : 'Separate';
      save.disabled = !done; q('[data-hint]').textContent = done ? 'Three materials, 8.0 kg' : 'Sort the bag first';
      bag.disabled = done; q('[data-state]').textContent = saved && told ? 'Saved' : 'Draft'; q('[data-state]').classList.toggle('on', saved && told);
      save.setAttribute('aria-label', saved ? 'Plan saved' : 'Save plan');
    };
    const toTray = () => { where = 'tray'; zone.classList.remove('is-hot'); go('x', geo.tray.x, 14 * F); go('y', geo.tray.y, 14 * F); go('lift', 0, 14 * F); go('tray', 1, 28 * F, { ease: io }); sync(); say('Mixed bag is in the sorting tray, 2.8 kilograms'); };
    const toHome = () => { where = 'home'; zone.classList.remove('is-hot'); go('x', 0, 20 * F); go('y', 0, 20 * F); go('lift', 0, 20 * F); go('tray', 0, 20 * F); sync(); };

    // drag: the pointer holds the point of the bag it took
    let hold = null;
    const over = () => Math.abs(S.x - geo.tray.x) < 190 && Math.abs(S.y - geo.tray.y) < 170;
    bag.addEventListener('pointerdown', e => { if (done || e.button) return; hold = { id: e.pointerId, x: e.clientX / scale - S.x, y: e.clientY / scale - S.y, moved: false }; try { bag.setPointerCapture(e.pointerId); } catch {} jobs.delete('x'); jobs.delete('y'); go('lift', 1, 10 * F); });
    bag.addEventListener('pointermove', e => { if (!hold || e.pointerId !== hold.id) return; S.x = e.clientX / scale - hold.x; S.y = e.clientY / scale - hold.y; hold.moved = hold.moved || Math.hypot(S.x, S.y) > 6; zone.classList.toggle('is-hot', over()); draw(); });
    const drop = e => { if (!hold || e.pointerId !== hold.id) return; hold = null; if (e.type !== 'pointercancel' && over()) toTray(); else toHome(); };
    bag.addEventListener('pointerup', drop); bag.addEventListener('pointercancel', drop);
    bag.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && !done) { e.preventDefault(); if (where === 'home') toTray(); else toHome(); } });

    cut.addEventListener('click', () => { done = true; ['x', 'y', 'lift', 'tray'].forEach(k => jobs.delete(k)); S.x = geo.tray.x; S.y = geo.tray.y; S.lift = 0; S.tray = 1; go('split', 1, 40 * F, { ease: lin }); sync(); say('Separated: paper 1.6, glass 0.8, metal 0.4 kilograms. Ready for pickup 8.0 of 8.0'); });
    const unit = n => { qa('[data-unit]').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.unit === n))); go('share', n, 26 * F, { ease: io }); };
    qa('[data-unit]').forEach(b => b.addEventListener('click', () => unit(+b.dataset.unit)));
    const RING = p => { const f = p * 46; if (f >= 32 && !told) { told = true; sync(); say('Plan saved'); } return (f < 12 ? f / 12 : f < 32 ? 1 + (f - 12) / 20 : 2 + (f - 32) / 14) / 3; };
    save.addEventListener('click', () => { if (saved || !done) return; saved = true; told = false; go('save', 3, 46 * F, { ease: RING }); if (calm) RING(1); });
    q('[data-reset]').addEventListener('click', () => {
      hold = null; done = saved = false; zone.classList.remove('is-hot'); unit(0);
      go('save', 0, 26 * F, { ease: io }); go('split', 0, 34 * F, { ease: lin });
      const wait = S.split ? 24 * F : 0; where = 'home';
      go('x', 0, 26 * F, { ease: io, delay: wait }); go('y', 0, 26 * F, { ease: io, delay: wait }); go('tray', 0, 26 * F, { ease: io, delay: wait }); go('lift', 0, 10 * F);
      sync(); say('Demo reset');
    });

    const api = { manual: false, step, measure, draw, S, geo: () => geo,
      set: n => { jobs.clear(); measure(); const t = n > 0; where = t ? 'tray' : 'home'; done = n > 1; saved = n > 3; Object.assign(S, { x: t ? geo.tray.x : 0, y: t ? geo.tray.y : 0, lift: 0, tray: +t, split: +done, share: +(n > 2), save: saved ? 3 : 0 }); qa('[data-unit]').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.unit === S.share))); sync(); draw(); } };
    root.app = api;
    addEventListener('resize', () => { measure(); if (where === 'tray' && !hold) { S.x = geo.tray.x; S.y = geo.tray.y; } draw(); });
    api.set(0);
    if (document.fonts) document.fonts.ready.then(() => { measure(); draw(); });
  };
  document.querySelectorAll('.rc[data-live]').forEach(mount);
})();
