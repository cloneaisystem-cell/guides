// One More Sun: the Director's Book. Page engine: 3D spreads, drag-follow turns, paper sound, tabs, thumbs.
(() => {
  const root = document.documentElement;
  root.classList.remove('nojs');
  const stage = document.querySelector('[data-stage]');
  const book = document.querySelector('[data-book]');
  const leaves = [...book.querySelectorAll('.leaf')];
  const faces = [...book.querySelectorAll('.face')].sort((a, b) => a.dataset.page - b.dataset.page);
  const N = faces.length, LV = leaves.length, lastSpread = Math.floor(N / 2);
  const prevB = document.querySelector('[data-prev]'), nextB = document.querySelector('[data-next]');
  const count = document.querySelector('[data-count]'), thumbs = document.querySelector('[data-thumbs]');
  const tabsEl = document.querySelector('[data-tabs]');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  let mode = null, cur = 1;

  // ---------- sound ----------
  const sndB = document.querySelector('[data-sound]');
  let soundOn = localStorage.getItem('oms-sound') !== 'off';
  const sfx = ['turn1', 'turn2', 'turn3'].map((n) => { const a = new Audio(`assets/sfx/${n}.mp3`); a.preload = 'auto'; a.volume = 0.5; return a; });
  let lastSfx = -1;
  const rustle = () => {
    if (!soundOn) return;
    let i; do { i = Math.floor(Math.random() * sfx.length); } while (i === lastSfx && sfx.length > 1);
    lastSfx = i; const a = sfx[i]; a.currentTime = 0; a.playbackRate = 0.92 + Math.random() * 0.16; a.play().catch(() => {});
  };
  const paintSound = () => sndB && sndB.setAttribute('aria-pressed', String(soundOn));
  sndB && sndB.addEventListener('click', () => { soundOn = !soundOn; localStorage.setItem('oms-sound', soundOn ? 'on' : 'off'); paintSound(); if (soundOn) rustle(); });
  paintSound();

  // ---------- thumbs + tabs ----------
  const thumbBtns = faces.map((f) => {
    const n = +f.dataset.page, b = document.createElement('button');
    b.type = 'button'; b.className = 'thumb'; b.dataset.go = n; b.title = `Page ${n}`;
    if (f.dataset.thumb) b.style.backgroundImage = `url("${f.dataset.thumb}")`;
    b.innerHTML = `<span>${n}</span>`; b.setAttribute('aria-label', `Go to page ${n}`);
    thumbs.appendChild(b); return b;
  });
  const chapters = faces.filter((f) => f.dataset.ch && f.querySelector('.pg.opener')).map((f) => ({ name: f.dataset.ch, page: +f.dataset.page }));
  const tabBtns = chapters.map((c) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'tab'; b.textContent = c.name === 'Storyboard' ? 'Board' : c.name; b.dataset.go = c.page;
    tabsEl.appendChild(b); return b;
  });
  document.addEventListener('click', (e) => {
    const g = e.target.closest('[data-go]'); if (!g) return;
    e.preventDefault(); go(+g.dataset.go, true);
  });

  // ---------- layout ----------
  // shrink type on any page whose content does not fit (small laptop screens)
  function fit() {
    faces.forEach((f) => {
      const pg = f.querySelector('.pg'); if (!pg) return;
      pg.style.removeProperty('--k');
      if (mode !== 'spread') return;
      let k = 1;
      while (pg.scrollHeight - pg.clientHeight > 2 && k > 0.62) { k -= 0.04; pg.style.setProperty('--k', k.toFixed(2)); }
    });
  }
  function layout() {
    const w = stage.clientWidth, h = stage.clientHeight;
    const next = w >= 860 && w / Math.max(h, 1) > 1.15 ? 'spread' : 'single';
    if (next === 'spread') {
      const side = w > 760 ? 250 : 20;
      let bw = Math.min(w - side, (h - 30) * 16 / 9), bh = bw * 9 / 16;
      book.style.width = `${Math.round(bw)}px`; book.style.height = `${Math.round(bh)}px`;
      tabsEl.hidden = bh < 640;
    } else {
      const bw = Math.min(w - 8, 620), bh = Math.max(h - 6, 420);
      book.style.width = `${Math.round(bw)}px`; book.style.height = `${Math.round(bh)}px`;
    }
    if (next !== mode) {
      mode = next; root.dataset.mode = mode;
      leaves.forEach((l) => l.classList.add('no-anim')); faces.forEach((f) => f.classList.add('no-anim'));
      render();
      requestAnimationFrame(() => requestAnimationFrame(() => { leaves.forEach((l) => l.classList.remove('no-anim')); faces.forEach((f) => f.classList.remove('no-anim')); }));
    }
    clearTimeout(layout.t); layout.t = setTimeout(fit, 120);
  }

  // ---------- state ----------
  const spread = () => Math.floor(cur / 2);
  const visible = () => mode === 'single' ? [cur] : [2 * spread(), 2 * spread() + 1].filter((p) => p >= 1 && p <= N);

  function render(animate) {
    const vis = visible();
    if (mode === 'spread') {
      const s = spread();
      leaves.forEach((leaf, i) => {
        const flipped = i < s, was = leaf.classList.contains('flipped');
        if (animate && flipped !== was) { leaf.classList.add('turning'); leaf.dataset.turning = '1'; }
        leaf.classList.toggle('flipped', flipped);
        leaf.style.transform = '';
        const turning = leaf.dataset.turning === '1';
        leaf.classList.toggle('far', Math.abs(i - s) > 2 && !turning);
        leaf.style.zIndex = String(turning ? LV + 10 + (flipped ? i : LV - i) : flipped ? i + 1 : LV - i);
      });
      book.style.setProperty('--shift', s === 0 ? '-25%' : (s === lastSpread && N % 2 === 0 ? '25%' : '0%'));
    } else {
      faces.forEach((f) => {
        const n = +f.dataset.page;
        f.dataset.pos = n < cur ? 'before' : n > cur ? 'after' : 'cur';
        f.classList.toggle('far', Math.abs(n - cur) > 1);
        f.style.transform = '';
      });
      book.style.setProperty('--shift', '0%');
    }
    faces.forEach((f) => {
      const on = vis.includes(+f.dataset.page);
      f.toggleAttribute('inert', !on); f.setAttribute('aria-hidden', String(!on));
      if (!on) f.querySelectorAll('video').forEach((v) => { if (!v.paused) v.pause(); });
      if (on) f.querySelectorAll('img[data-src]').forEach((im) => { im.src = im.dataset.src; im.removeAttribute('data-src'); });
      if (on) f.querySelectorAll('video[data-poster]').forEach((v) => { v.poster = v.dataset.poster; v.removeAttribute('data-poster'); });
      if (!on) f.querySelectorAll('audio').forEach((a) => { if (!a.paused) a.pause(); });
    });
    // preload images on the next spread too
    const ahead = mode === 'spread' ? [vis[vis.length - 1] + 1, vis[vis.length - 1] + 2] : [cur + 1];
    ahead.forEach((p) => faces[p - 1] && faces[p - 1].querySelectorAll('img[data-src]').forEach((im) => { im.src = im.dataset.src; im.removeAttribute('data-src'); }));
    thumbBtns.forEach((b) => b.setAttribute('aria-current', String(vis.includes(+b.dataset.go))));
    const curCh = chapters.filter((c) => c.page <= vis[vis.length - 1]).pop();
    tabBtns.forEach((b, i) => b.setAttribute('aria-current', String(curCh && chapters[i] === curCh)));
    const t = thumbBtns[vis[0] - 1]; if (t && animate) t.scrollIntoView({ block: 'nearest', inline: 'center', behavior: reduce.matches ? 'auto' : 'smooth' });
    count.textContent = vis.length === 2 ? `Pages ${vis[0]}–${vis[1]} of ${N}` : `Page ${vis[0]} of ${N}`;
    prevB.disabled = mode === 'spread' ? spread() === 0 : cur === 1;
    nextB.disabled = mode === 'spread' ? spread() === lastSpread : cur === N;
  }
  leaves.forEach((leaf, i) => leaf.addEventListener('transitionend', (e) => {
    if (e.target !== leaf || e.propertyName !== 'transform') return;
    leaf.classList.remove('turning'); delete leaf.dataset.turning;
    const s = spread(); leaf.classList.toggle('far', Math.abs(i - s) > 2);
    leaf.style.zIndex = String(i < s ? i + 1 : LV - i);
  }));

  function go(p, sound) {
    p = Math.max(1, Math.min(N, p));
    const before = visible().join(); cur = p;
    if (before === visible().join()) return;
    render(true); if (sound) rustle();
    history.replaceState(null, '', `#p${visible()[0]}`);
  }
  const step = (d) => mode === 'spread' ? go(Math.max(0, spread() + d) * 2 || 1, true) : go(cur + d, true);
  prevB.addEventListener('click', () => step(-1));
  nextB.addEventListener('click', () => step(1));

  document.addEventListener('keydown', (e) => {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.target.closest('input, textarea, select, [contenteditable="true"], video')) return;
    if (e.key === 'ArrowRight' || e.key === 'PageDown') step(1);
    else if (e.key === 'ArrowLeft' || e.key === 'PageUp') step(-1);
    else if (e.key === 'Home') go(1, true);
    else if (e.key === 'End') go(N, true);
    else return;
    e.preventDefault();
  });

  // ---------- drag-follow (finger or mouse) ----------
  const NOGRAB = 'a, button, video, input, .prompt, .ba, .strip, .toc, [data-nograb]';
  let drag = null;
  stage.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || e.target.closest(NOGRAB)) return;
    const r = book.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return;
    drag = { x: e.clientX, y: e.clientY, t: performance.now(), dir: 0, el: null, moved: false, r, id: e.pointerId };
  });
  stage.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.moved) {
      if (Math.abs(dx) < 8) return;
      if (Math.abs(dy) > Math.abs(dx)) { drag = null; return; } // vertical = scroll
      drag.moved = true; drag.dir = dx < 0 ? 1 : -1;
      if (mode === 'spread') {
        const s = spread();
        const idx = drag.dir === 1 ? s : s - 1;
        if (idx < 0 || idx >= LV) { drag = null; return; }
        drag.el = leaves[idx]; drag.el.classList.add('dragging'); drag.el.classList.remove('far');
        drag.el.style.zIndex = String(LV + 40);
      } else {
        const p = drag.dir === 1 ? cur : cur - 1;
        if (p < 1 || p >= N + (drag.dir === 1 ? 0 : 1)) { drag = null; return; }
        drag.el = faces[(drag.dir === 1 ? cur : cur - 1) - 1];
        drag.el.classList.add('dragging');
      }
      stage.setPointerCapture(e.pointerId);
    }
    const pw = mode === 'spread' ? drag.r.width / 2 : drag.r.width;
    if (mode === 'spread') {
      let a = drag.dir === 1 ? Math.min(180, Math.max(0, -dx / pw * 180)) : 180 - Math.min(180, Math.max(0, dx / pw * 180));
      drag.el.style.transform = `rotateY(${-a}deg)`;
      drag.prog = drag.dir === 1 ? a / 180 : 1 - a / 180;
    } else {
      if (drag.dir === 1) { const x = Math.min(0, dx); drag.el.style.transform = `translateX(${x}px) rotateY(${Math.min(28, -x / pw * 28)}deg)`; drag.prog = -x / pw; }
      else { const x = Math.max(0, dx); drag.el.style.transform = `translateX(${-pw * 1.12 + x * 1.12}px) rotateY(${28 - x / pw * 28}deg)`; drag.el.style.opacity = String(Math.min(1, x / pw * 1.4)); drag.prog = x / pw; }
    }
  });
  const endDrag = (e) => {
    if (!drag || (e && e.pointerId !== drag.id)) return;
    const d = drag; drag = null;
    if (!d.moved) { // a tap on the outer page edge turns the page
      const r = d.r, x = e ? e.clientX : 0;
      if (mode === 'spread' && e && !e.target.closest(NOGRAB)) {
        if (x > r.right - r.width * 0.1) step(1); else if (x < r.left + r.width * 0.1) step(-1);
      }
      return;
    }
    const v = (d.prog || 0) / Math.max(1, performance.now() - d.t) * 1000;
    const commit = (d.prog || 0) > 0.32 || v > 1.4;
    d.el.classList.remove('dragging');
    d.el.style.transform = ''; d.el.style.opacity = '';
    if (commit) step(d.dir); else render(false);
  };
  stage.addEventListener('pointerup', endDrag);
  stage.addEventListener('pointercancel', endDrag);

  // ---------- videos ----------
  document.querySelectorAll('.vid').forEach((w) => {
    const v = w.querySelector('video'), b = w.querySelector('.play');
    const start = () => { faces.forEach((f) => f.querySelectorAll('video').forEach((o) => o !== v && o.pause())); if (!v.src && v.dataset.src) v.src = v.dataset.src; v.controls = true; v.play().catch(() => {}); };
    b && b.addEventListener('click', start);
    v.addEventListener('play', () => w.classList.add('playing'));
    v.addEventListener('ended', () => w.classList.remove('playing'));
  });

  // ---------- audio chips ----------
  document.querySelectorAll('.aud').forEach((w) => {
    const a = w.querySelector('audio'), b = w.querySelector('.aplay');
    b.addEventListener('click', () => {
      document.querySelectorAll('.aud audio').forEach((o) => { if (o !== a) { o.pause(); o.closest('.aud').classList.remove('on'); } });
      if (!a.src) a.src = a.dataset.src;
      if (a.paused) { a.currentTime = 0; a.play().catch(() => {}); w.classList.add('on'); } else { a.pause(); w.classList.remove('on'); }
    });
    a.addEventListener('ended', () => w.classList.remove('on'));
  });

  // ---------- copy prompt ----------
  document.querySelectorAll('.copy').forEach((b) => b.addEventListener('click', async () => {
    const txt = b.closest('.prompt').querySelector('pre').innerText.trim();
    try { await navigator.clipboard.writeText(txt); } catch { const t = document.createElement('textarea'); t.value = txt; document.body.appendChild(t); t.select(); document.execCommand('copy'); t.remove(); }
    const was = b.textContent; b.classList.add('done'); b.textContent = 'Copied'; setTimeout(() => { b.classList.remove('done'); b.textContent = was; }, 1600);
  }));

  // ---------- before / after ----------
  document.querySelectorAll('.ba').forEach((ba) => {
    const set = (x) => { const r = ba.getBoundingClientRect(); ba.style.setProperty('--x', `${Math.max(0, Math.min(100, (x - r.left) / r.width * 100))}%`); };
    let on = false;
    ba.addEventListener('pointerdown', (e) => { on = true; ba.setPointerCapture(e.pointerId); set(e.clientX); e.stopPropagation(); });
    ba.addEventListener('pointermove', (e) => on && set(e.clientX));
    ba.addEventListener('pointerup', () => (on = false));
  });

  // ---------- fullscreen ----------
  const fullB = document.querySelector('[data-full]');
  if (fullB && document.fullscreenEnabled) {
    fullB.hidden = false;
    fullB.addEventListener('click', () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen());
  } else if (fullB) fullB.hidden = true;

  // ---------- start ----------
  const m = location.hash.match(/^#p(\d+)$/); if (m) cur = Math.max(1, Math.min(N, +m[1]));
  layout(); new ResizeObserver(layout).observe(stage);
  if (document.fonts) document.fonts.ready.then(fit);
  window.__book = () => ({ mode, cur, visible: visible(), N });
})();
