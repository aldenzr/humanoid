// "The Players Collection": panggung kacamata — satu kacamata besar di tengah, tetangga samar di kiri/kanan.
// Saat ganti, kacamata baru meluncur dari samping dengan jejak gerak (motion trail) lalu mendarat di tengah.
// Hanya transform + opacity (di-compose GPU); klik beruntun melanjutkan dari posisi saat ini, tidak melompat.
(() => {
  const sec = document.getElementById('gcol'); if (!sec || typeof findProduct !== 'function') return;
  const IDS = ['s1', 's2', 's3', 's10', 's14'];
  const items = IDS.map(findProduct).filter(Boolean);
  const stage = sec.querySelector('.gc-stage'), nameEl = sec.querySelector('.gc-name'), priceEl = sec.querySelector('.gc-price'),
    countEl = sec.querySelector('.gc-count'), meta = sec.querySelector('.gc-meta');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const N = items.length, pad = n => String(n).padStart(2, '0');
  const money = n => '$' + Number(n).toFixed(2);
  const els = items.map((p, i) => {
    const a = document.createElement('a'); a.className = 'gc-item'; a.href = `detail.html?id=${p.id}`; a.draggable = false;
    a.setAttribute('aria-label', p.name);
    const im = new Image(); im.src = 'assets/' + p.img; im.alt = ''; im.draggable = false; im.decoding = 'async';
    a.appendChild(im); stage.appendChild(a); return a;
  });
  let cur = 0;
  const wrapK = k => ((k % N) + N + Math.floor(N / 2)) % N - Math.floor(N / 2);   // -2..2
  const SP = () => stage.clientWidth * (innerWidth < 768 ? .64 : .36);
  const pose = k => {
    const a = Math.abs(k), x = k * SP() * (a > 1 ? .85 : 1), s = a === 0 ? 1 : .56, o = a === 0 ? 1 : a === 1 ? .22 : 0;
    return { transform: `translate(-50%,-50%) translateX(${x.toFixed(1)}px) scale(${s})`, opacity: o };
  };
  const place = () => els.forEach((el, i) => { const p = pose(wrapK(i - cur)); el.style.transform = p.transform; el.style.opacity = p.opacity;
    el.tabIndex = i === cur ? 0 : -1; el.style.zIndex = i === cur ? 2 : 1; });
  const setMeta = () => { const p = items[cur]; nameEl.textContent = p.name; nameEl.href = `detail.html?id=${p.id}`; priceEl.textContent = money(p.price); countEl.textContent = `${pad(cur + 1)} / ${pad(N)}`; };
  place(); setMeta();

  const EZ = 'cubic-bezier(.7,0,.2,1)', DUR = 950;
  let ghosts = [];
  const clearGhosts = () => { ghosts.forEach(g => g.parentNode && g.parentNode.removeChild(g)); ghosts = []; };
  // jejak gerak: salinan samar yang mengikuti sedikit terlambat → kesan "melesat" seperti referensi
  const trail = (el, from, to) => {
    [[45, .32], [90, .18], [135, .09]].forEach(([lag, op]) => {
      const g = el.cloneNode(true); g.className = 'gc-item gc-ghost'; g.removeAttribute('href'); g.tabIndex = -1; g.setAttribute('aria-hidden', 'true');
      g.style.zIndex = 1; stage.insertBefore(g, el); ghosts.push(g);
      const a = g.animate([{ transform: from.transform, opacity: 0 }, { transform: from.transform, opacity: op * .6, offset: .08 },
        { opacity: op, offset: .45 }, { transform: to.transform, opacity: 0 }], { duration: DUR, delay: lag, easing: EZ, fill: 'both' });
      a.finished.then(() => g.parentNode && g.parentNode.removeChild(g)).catch(() => {});
    });
  };
  const go = d => {
    const prev = cur; cur = (cur + d + N) % N; clearGhosts();
    els.forEach((el, i) => {
      const cs = getComputedStyle(el), from = { transform: cs.transform === 'none' ? el.style.transform : cs.transform, opacity: +cs.opacity };
      el.getAnimations().forEach(a => a.cancel());
      const to = pose(wrapK(i - cur)), k0 = wrapK(i - prev), k1 = wrapK(i - cur);
      el.style.transform = to.transform; el.style.opacity = to.opacity; el.style.zIndex = i === cur ? 2 : 1; el.tabIndex = i === cur ? 0 : -1;
      if (reduce) return;
      // kacamata yang melompat dari satu sisi ke sisi lain (keluar layar) tidak perlu terbang melintasi panggung
      if (Math.abs(k1 - k0) > 1) { el.animate([{ opacity: 0 }, { opacity: to.opacity }], { duration: 500, delay: 300, fill: 'backwards' }); return; }
      const big = i === cur || i === prev;
      // sedikit "melar" horizontal di tengah lintasan = kecepatan
      const mid = big ? [{ transform: from.transform, opacity: from.opacity }, { opacity: i === cur ? .9 : .5, offset: .5 }, to] : [from, to];
      el.animate(mid, { duration: DUR, easing: EZ });
      if (big) trail(el, from, to);
    });
    if (!reduce) {
      meta.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `translateX(${-d * 16}px)` }], { duration: 260, easing: 'ease-in' })
        .finished.then(() => { setMeta(); meta.animate([{ opacity: 0, transform: `translateX(${d * 16}px)` }, { opacity: 1, transform: 'none' }], { duration: 520, easing: 'cubic-bezier(.16,1,.3,1)' }); }).catch(setMeta);
    } else setMeta();
  };
  sec.querySelectorAll('[data-gc]').forEach(b => b.addEventListener('click', () => go(+b.dataset.gc)));
  // klik kacamata samping = pindah ke sana; klik tengah = buka detail
  els.forEach((el, i) => el.addEventListener('click', e => { const k = wrapK(i - cur); if (k !== 0) { e.preventDefault(); go(k); } }));
  // geser (swipe / drag)
  let sx = null, moved = false;
  stage.addEventListener('pointerdown', e => { sx = e.clientX; moved = false; });
  stage.addEventListener('pointerup', e => { if (sx === null) return; const dx = e.clientX - sx; sx = null; if (Math.abs(dx) > 50) { moved = true; go(dx < 0 ? 1 : -1); } });
  stage.addEventListener('pointercancel', () => { sx = null; });
  stage.addEventListener('click', e => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
  sec.addEventListener('keydown', e => { if (e.key === 'ArrowRight') go(1); else if (e.key === 'ArrowLeft') go(-1); });
  addEventListener('resize', () => { if (!els.some(el => el.getAnimations().length)) place(); });
})();
