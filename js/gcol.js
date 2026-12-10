// "The Players Collection": model mencoba kacamata (mengikuti referensi "try-on").
// Kacamata aktif terpasang di wajah model; kacamata sebelum/sesudahnya samar di kiri/kanan.
// Saat ganti: kacamata baru melesat dari samping (dengan jejak gerak) dan mendarat di wajah,
// kacamata lama tetap di wajah sampai tertutup, lalu memudar dan muncul samar di sisi seberang.
// Kacamata asli di foto selalu tertutup kacamata produk (ukuran dicocokkan per gambar).
// Hanya transform + opacity → di-compose GPU.
(() => {
  const sec = document.getElementById('gcol'); if (!sec || typeof findProduct !== 'function') return;
  // [id produk, gambar, kotak kacamata di gambar (x0,y0,x1,y1), ukuran gambar]
  const LIST = [
    ['s1', '07437-nr.webp', [310, 218, 1689, 786], [2000, 1000]],
    ['s2', '48c8b-nr.webp', [199, 207, 1800, 811], [2000, 1000]],
    ['s3', '31d06-nr.webp', [307, 329, 1692, 809], [2000, 1000]],
    ['s14', 'e0260-nr.webp', [284, 253, 1715, 797], [2000, 1000]],
    ['s10', 'c914d.webp', [21, 77, 618, 306], [640, 384]]
  ].map(([id, img, b, sz]) => ({ p: findProduct(id), img, b, sz })).filter(x => x.p);
  // posisi kacamata di foto model (pecahan lebar/tinggi gambar m-tryon.webp)
  const FACE = { cx: .5025, top: .1475, w: .3561 };
  const stage = sec.querySelector('.gc-stage'), person = sec.querySelector('.gc-person');
  const nameEl = sec.querySelector('.gc-name'), priceEl = sec.querySelector('.gc-price'), countEl = sec.querySelector('.gc-count'), meta = sec.querySelector('.gc-meta');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const N = LIST.length, pad = n => String(n).padStart(2, '0'), money = n => '$' + Number(n).toFixed(2);
  const els = LIST.map(o => {
    const a = document.createElement('a'); a.className = 'gc-item'; a.href = `detail.html?id=${o.p.id}`; a.draggable = false;
    a.setAttribute('aria-label', o.p.name);
    const im = new Image(); im.src = 'assets/' + o.img; im.alt = ''; im.draggable = false; im.decoding = 'async';
    a.appendChild(im); stage.appendChild(a); return a;
  });
  let cur = 0, D = 400, busy = false, queued = 0, shown = false;
  const wrapK = k => ((k % N) + N + 2) % N - 2;               // -2..2
  const layout = () => {
    const W = sec.clientWidth, ph = person.offsetHeight, pw = ph * 1400 / 1893;
    const pl = W / 2 - pw / 2, pt = person.offsetTop;
    const fx = pl + FACE.cx * pw, fy = pt + FACE.top * ph, gw = FACE.w * pw;
    LIST.forEach((o, i) => {
      const [x0, y0, x1] = o.b, [iw, ih] = o.sz, ew = gw * iw / (x1 - x0), eh = ew * ih / iw;
      Object.assign(els[i].style, { width: ew + 'px', left: fx - (x0 + x1) / 2 / iw * ew + 'px', top: fy - y0 / ih * eh + 'px' });
    });
    D = W < 768 ? W * .46 : Math.min(470, W * .31);
  };
  const T = (k, extra = 0) => {
    const a = Math.abs(k), dx = k === 0 ? extra : Math.sign(k) * D * (a > 1 ? 1.45 : 1) + extra;
    return `translate3d(${dx.toFixed(1)}px,0,0) scale(${a === 0 ? 1 : .9})`;
  };
  const O = k => k === 0 ? 1 : Math.abs(k) === 1 ? .24 : 0;
  const place = () => els.forEach((el, i) => {
    const k = wrapK(i - cur), kk = k === 0 && !shown ? 1 : k;    // sebelum terlihat: kacamata pertama menunggu di kanan
    el.style.transform = T(kk); el.style.opacity = k === 0 && !shown ? 0 : O(kk);
    el.style.zIndex = k === 0 ? 3 : 1; el.tabIndex = k === 0 ? 0 : -1;
  });
  const setMeta = () => { const p = LIST[cur].p; nameEl.textContent = p.name; nameEl.href = `detail.html?id=${p.id}`; priceEl.textContent = money(p.price); countEl.textContent = `${pad(cur + 1)} / ${pad(N)}`; };
  layout(); place(); setMeta();

  const EZ = 'cubic-bezier(.7,0,.2,1)', DUR = 950;
  const drop = g => g.parentNode && g.parentNode.removeChild(g);
  // jejak gerak: salinan samar yang mengikuti sedikit terlambat → kesan melesat seperti referensi
  const trail = (el, kf) => [[40, .34], [85, .2], [130, .1]].forEach(([lag, op]) => {
    const g = el.cloneNode(true); g.className = 'gc-item gc-ghost'; g.removeAttribute('href'); g.tabIndex = -1; g.setAttribute('aria-hidden', 'true'); g.style.zIndex = 2;
    stage.insertBefore(g, el);
    g.animate([{ transform: kf[0].transform, opacity: 0 }, { opacity: op, offset: .2 }, { opacity: op * .7, offset: .55 }, { transform: kf[kf.length - 1].transform, opacity: 0 }],
      { duration: DUR, delay: lag, easing: EZ, fill: 'both' }).finished.then(() => drop(g), () => drop(g));
  });
  // kacamata masuk ke wajah dari sisi k0
  const flyIn = (el, k0) => {
    const kf = [{ transform: T(k0), opacity: O(k0) || .3 }, { opacity: 1, offset: .42 }, { transform: T(0), opacity: 1 }];
    trail(el, kf); return el.animate(kf, { duration: DUR, easing: EZ });
  };
  const go = d => {
    clearTimeout(timer); if (busy) { queued = d; return; }
    const prev = cur; cur = (cur + d + N) % N; busy = true;
    let last = null;
    els.forEach((el, i) => {
      const k0 = wrapK(i - prev), k1 = wrapK(i - cur);
      el.style.transform = T(k1); el.style.opacity = O(k1); el.style.zIndex = k1 === 0 ? 3 : k0 === 0 ? 2 : 1; el.tabIndex = k1 === 0 ? 0 : -1;
      if (reduce) return;
      if (k1 === 0) last = flyIn(el, k0);
      else if (k0 === 0) {
        // tetap di wajah sampai kacamata baru menutupinya, lalu memudar & muncul samar di sisi seberang
        el.animate([{ transform: T(0), opacity: 1 }, { transform: T(0), opacity: 1, offset: .5 },
          { transform: T(0, -d * 14), opacity: 0, offset: .74 }, { transform: T(k1), opacity: 0, offset: .76 }, { transform: T(k1), opacity: O(k1) }],
          { duration: DUR + 250, easing: 'linear' });
      } else if (Math.abs(k1 - k0) === 1) {
        el.animate([{ transform: T(k0), opacity: O(k0) }, { transform: T(k1), opacity: O(k1) }], { duration: DUR, easing: EZ });
      }
    });
    if (!reduce) {
      meta.getAnimations().forEach(a => a.cancel());
      const mo = meta.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-8px)' }], { duration: 240, easing: 'ease-in', fill: 'forwards' });
      mo.finished.then(() => { setMeta(); mo.cancel(); meta.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 520, delay: 200, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' }); }).catch(setMeta);
    } else setMeta();
    countEl.textContent = `${pad(cur + 1)} / ${pad(N)}`;
    const done = () => { busy = false; if (queued) { const q = queued; queued = 0; go(q); } else arm(); };
    if (last) last.finished.then(done, done); else done();
  };
  // putar otomatis: ganti kacamata tiap AUTO ms; jeda saat kursor/fokus di section, saat tidak terlihat, atau tab tersembunyi
  const AUTO = 3200; let timer = 0, hover = false, focusIn = false, inView = false;
  const arm = () => {
    clearTimeout(timer);
    if (reduce || !shown || hover || focusIn || !inView || document.hidden) return;
    timer = setTimeout(() => go(1), AUTO);
  };
  // pertama kali terlihat: kacamata pertama melesat dari kanan ke wajah model
  const io = new IntersectionObserver(es => {
    if (!es.some(e => e.isIntersecting)) return; io.disconnect(); shown = true;
    const el = els[cur]; el.style.transform = T(0); el.style.opacity = 1;
    if (!reduce) { busy = true; const a = flyIn(el, 1); const done = () => { busy = false; arm(); }; a.finished.then(done, done); }
  }, { threshold: .45 });
  io.observe(sec);
  new IntersectionObserver(es => { inView = es[es.length - 1].isIntersecting; inView && !busy ? arm() : clearTimeout(timer); }, { threshold: .3 }).observe(sec);
  document.addEventListener('visibilitychange', () => document.hidden ? clearTimeout(timer) : !busy && arm());
  const fine = matchMedia('(hover: hover)').matches;
  if (fine) { sec.addEventListener('pointerenter', () => { hover = true; clearTimeout(timer); }); sec.addEventListener('pointerleave', () => { hover = false; if (!busy) arm(); }); }
  sec.addEventListener('focusin', e => { if (!e.target.matches(':focus-visible')) return; focusIn = true; clearTimeout(timer); });
  sec.addEventListener('focusout', e => { if (!sec.contains(e.relatedTarget)) { focusIn = false; if (!busy) arm(); } });

  sec.querySelectorAll('[data-gc]').forEach(b => b.addEventListener('click', () => go(+b.dataset.gc)));
  // klik kacamata samar di samping = pindah ke sana; klik yang di wajah = buka detail
  els.forEach((el, i) => el.addEventListener('click', e => { const k = wrapK(i - cur); if (k !== 0) { e.preventDefault(); if (Math.abs(k) === 1) go(k); } }));
  // geser (swipe / drag)
  let sx = null, moved = false;
  stage.addEventListener('pointerdown', e => { sx = e.clientX; moved = false; });
  stage.addEventListener('pointerup', e => { if (sx === null) return; const dx = e.clientX - sx; sx = null; if (Math.abs(dx) > 50) { moved = true; go(dx < 0 ? 1 : -1); } });
  stage.addEventListener('pointercancel', () => { sx = null; });
  stage.addEventListener('click', e => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
  sec.addEventListener('keydown', e => { if (e.key === 'ArrowRight') go(1); else if (e.key === 'ArrowLeft') go(-1); });
  const relayout = () => { layout(); if (!busy) place(); };
  addEventListener('resize', relayout);
  if (!person.complete) person.addEventListener('load', relayout, { once: true });
})();
