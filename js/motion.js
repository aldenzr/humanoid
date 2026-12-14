// Animasi & interaksi seluruh situs (dimuat setelah app.js di setiap halaman).
// Hanya menambah gerak — posisi akhir elemen tetap sama persis dengan desain.
(() => {
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Browser otomatis (tes/screenshot) & reduced-motion: tanpa animasi masuk
  if (reduce || navigator.webdriver) { root.classList.add('no-motion'); return; }
  root.classList.add('motion');

  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const vh = () => innerHeight;

  // ---------- 0. Smooth scroll berinersia (Lenis) ----------
  let lenis = null;
  if (window.Lenis && matchMedia('(pointer:fine)').matches) {
    lenis = new Lenis({ lerp: .085, wheelMultiplier: .95, smoothWheel: true,
      prevent: n => !!(n.closest && n.closest('.search-ov,[data-lenis-prevent],select')) });
    const lr = t => { lenis.raf(t); requestAnimationFrame(lr); }; requestAnimationFrame(lr);
    window.__lenis = lenis;
  }

  // ---------- 1. Transisi antar halaman ----------
  // Browser modern: View Transitions lintas halaman (native, GPU) → tanpa jeda JS.
  const VT = 'CSSViewTransitionRule' in window;
  document.body.classList.add('m-page-in');
  setTimeout(() => document.body.classList.add('m-settled'), 1200);
  if (VT) {
    root.classList.add('m-vt');
    // nama shared-element di halaman tujuan hanya berlaku saat transisi masuk
    setTimeout(() => { $$('[class*="m-vt-"]', document).length; root.className = root.className.replace(/\bm-vt-\w+/g, '').trim(); try { sessionStorage.removeItem('m-vt'); } catch (_) {} }, 1600);
    addEventListener('pageshow', e => { if (e.persisted) $$('[style*="view-transition-name"]').forEach(el => { el.style.viewTransitionName = ''; }); });
  }
  // (no fade-out before leaving a page: it flashed the white background)

  // ---------- 1b. "Shop Now" → tirai koleksi ----------
  // Tombol ditekan & terisi hitam, lalu MEMBESAR jadi tirai hitam selayar (morph dari bentuk tombol);
  // section di belakang terdorong mundur; nama koleksi naik per kata + garis progres.
  // Halaman tujuan dibuka dengan tirai & judul yang sama → judul naik keluar, tirai tersibak ke atas.
  const SHOP_SEL = '.sec.hero .hero-copy .btn, .sec.air .air-copy .btn, .sec.find .btn, .golf .btn';
  const words = t => t.trim().split(/\s+/).map(w => `<span class="m-shw"><span>${w.replace(/[<&]/g, '')}</span></span>`).join(' ');
  const shopPanel = title => {
    const bg = document.createElement('div'); bg.className = 'm-shop-bg';
    const pn = document.createElement('div'); pn.className = 'm-shop';
    pn.innerHTML = `<div class="m-shop-in"><small>Shop the collection</small><h2>${words(title)}</h2><i class="m-shop-bar"></i></div>`;
    document.body.append(bg, pn); pn.bg = bg; return pn;
  };
  let shopGoing = false;
  document.addEventListener('click', e => {
    const a = e.target.closest(SHOP_SEL);
    if (!a || shopGoing || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    e.preventDefault(); e.stopPropagation(); shopGoing = true;
    const sec = a.closest('.sec, .golf');
    const hd = sec && sec.querySelector('h1, h2, .h1');
    const title = (hd && hd.innerHTML.replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim()) || 'Shop';
    const r = a.getBoundingClientRect(), br = parseFloat(getComputedStyle(a).borderRadius) || 0;
    const EZ = 'cubic-bezier(.76,0,.24,1)', OUT = 'cubic-bezier(.16,1,.3,1)';
    // 1) tombol: tekan + terisi hitam
    a.animate([{ transform: 'scale(1)' }, { transform: 'scale(.94)', offset: .4 }, { transform: 'scale(1)' }], { duration: 380, easing: 'cubic-bezier(.3,1.4,.5,1)' });
    a.animate([{ backgroundColor: getComputedStyle(a).backgroundColor, color: getComputedStyle(a).color }, { backgroundColor: '#0d0d0d', color: '#fff' }], { duration: 160, fill: 'forwards' });
    // 2) tirai tumbuh dari bentuk tombol
    const pn = shopPanel(title);
    const lb = document.createElement('b'); lb.className = 'm-shop-lb'; lb.textContent = a.textContent.trim();
    const cs = getComputedStyle(a); Object.assign(lb.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px', font: cs.font, letterSpacing: cs.letterSpacing, textTransform: cs.textTransform });
    pn.appendChild(lb);
    lb.animate([{ opacity: 1, transform: 'none' }, { opacity: 1, offset: .3 }, { opacity: 0, transform: 'translateY(-14px)' }], { duration: 520, delay: 60, easing: 'cubic-bezier(.5,0,.75,0)', fill: 'forwards' });
    const from = `translate(${r.left}px,${r.top}px) scale(${r.width / innerWidth},${r.height / innerHeight})`;
    pn.bg.animate([{ transform: from }, { transform: from, offset: .12 }, { transform: 'translate(0px,0px) scale(1,1)' }], { duration: 900, easing: EZ, fill: 'forwards' });
    // 3) section di belakang terdorong mundur
    if (sec) sec.animate([{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(.93)', opacity: .5 }], { duration: 900, easing: EZ, fill: 'forwards' });
    // 4) isi tirai: label, judul per kata, garis progres
    const sm = pn.querySelector('small'), bar = pn.querySelector('.m-shop-bar');
    sm.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: .6, transform: 'none' }], { duration: 600, delay: 520, easing: OUT, fill: 'both' });
    $$('.m-shw>span', pn).forEach((w, i) => w.animate([{ transform: 'translateY(110%) rotate(4deg)' }, { transform: 'none' }], { duration: 900, delay: 560 + i * 70, easing: OUT, fill: 'both' }));
    bar.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: 900, delay: 600, easing: 'cubic-bezier(.65,0,.35,1)', fill: 'both' });
    try { sessionStorage.setItem('m-shop', JSON.stringify({ title, t: Date.now() })); } catch (_) {}
    const nvt = document.createElement('style'); nvt.className = 'm-nvt'; nvt.textContent = '@view-transition{navigation:none}'; document.head.appendChild(nvt);
    root.classList.add('m-going');
    setTimeout(() => { location.href = a.href; }, 1450);
  }, true);
  addEventListener('pageshow', e => {
    if (!e.persisted || !shopGoing) return;
    shopGoing = false; root.classList.remove('m-going');
    $$('.m-shop,.m-shop-bg,style.m-nvt').forEach(x => x.remove());
    $$(SHOP_SEL).forEach(a => { a.getAnimations().forEach(x => x.cancel()); const s = a.closest('.sec, .golf'); s && s.getAnimations().forEach(x => x.cancel()); });
  });
  // kedatangan: tirai yang sama tersibak
  {
    let sh = null;
    try { sh = JSON.parse(sessionStorage.getItem('m-shop') || 'null'); sessionStorage.removeItem('m-shop'); } catch (_) {}
    if (sh && Date.now() - sh.t < 5000) {
      addEventListener('pagereveal', e => { try { e.viewTransition && e.viewTransition.skipTransition(); } catch (_) {} });
      const pn = shopPanel(sh.title);
      pn.bg.style.transform = 'none';
      $$('.m-shw>span', pn).forEach(w => { w.style.transform = 'none'; });
      pn.querySelector('small').style.opacity = '.6';
      root.classList.remove('m-shop-pre');
      const EZ = 'cubic-bezier(.76,0,.24,1)';
      const go = () => {
        const ws = $$('.m-shw>span', pn);
        ws.forEach((w, i) => w.animate([{ transform: 'none' }, { transform: 'translateY(-110%) rotate(-3deg)' }], { duration: 650, delay: i * 45, easing: 'cubic-bezier(.7,0,.84,0)', fill: 'forwards' }));
        pn.querySelector('small').animate([{ opacity: .6 }, { opacity: 0 }], { duration: 300, fill: 'forwards' });
        pn.querySelector('.m-shop-bar').animate([{ transform: 'scaleX(1)', transformOrigin: '100% 50%' }, { transform: 'scaleX(0)', transformOrigin: '100% 50%' }], { duration: 500, easing: EZ, fill: 'forwards' });
        const d = 360 + ws.length * 45;
        pn.bg.animate([{ transform: 'translateY(0%)' }, { transform: 'translateY(-100%)' }], { duration: 950, delay: d, easing: EZ, fill: 'forwards' })
          .onfinish = () => { pn.bg.remove(); pn.remove(); };
        // halaman di bawah ikut naik sedikit → terasa satu gerakan
        const main = document.querySelector('main, .shop, #pd, body > section') || document.body;
        main.animate([{ transform: 'translateY(60px)' }, { transform: 'none' }], { duration: 1200, delay: d, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' });
      };
      (document.readyState === 'complete' ? Promise.resolve() : new Promise(r => addEventListener('load', r, { once: true }))).then(() => setTimeout(go, 120));
    }
  }

  // ---------- 2. Muncul saat di-scroll (reveal) ----------
  const REVEAL = [
    '.sec.frames .row-head', '.sec.frames .cards', '.sutro-copy', '.sec.sutro .side',
    '.sec.review h2', '.quote', '.features>div',
    '.foot .ftop', '.foot .fcopy', '.foot .big', '.foot .fbot',
    '.filter', '.toolbar', '.golf', '.pdx-more h2', '.pdx-cards .pc', '#grid .pc', '.pdx-promo',
    '.cart-head', '.line', '.summary', '.cx-form section', '.wrap>h1', '.wrap>section', '.wrap>div'
  ].join(',');
  const FIRST_IN = '#grid .pc, #grid .golf, .pdx-cards .pc';
  const io = new IntersectionObserver(es => es.forEach(en => {
    if (!en.isIntersecting) return;
    en.target.classList.add('m-shown'); io.unobserve(en.target);
  }), { rootMargin: '0px 0px -8% 0px' });
  const arm = (el, i = 0) => {
    if (el.dataset.mrv) return; el.dataset.mrv = '1';
    const r = el.getBoundingClientRect();
    if (r.top < vh() * .92) {   // sudah terlihat di layar pertama
      // product cards on screen at load still animate in (the grid's card pop, staggered) instead of just appearing
      if (el.matches(FIRST_IN)) { el.style.setProperty('--d', Math.min(i, 10) * 60 + 'ms'); el.classList.add('m-pop'); }
      return;
    }
    // hide instantly (no visible fade-out of items peeking in at the bottom edge), then let the reveal transition run as usual
    el.style.transition = 'none'; el.classList.add('m-rv'); el.style.setProperty('--d', (i % 6) * 70 + 'ms'); void el.offsetWidth; el.style.transition = '';
    io.observe(el);
  };
  const scan = () => {
    const groups = new Map();
    $$(REVEAL).forEach(el => { const p = el.parentElement; groups.set(p, (groups.get(p) ?? -1) + 1); arm(el, groups.get(p)); });
  };
  requestAnimationFrame(scan); addEventListener('load', scan);

  // ---------- 3. Hero home: satu foto (tanpa slide) — dihidupkan oleh bagian 21 ----------
  document.querySelector('.sec.hero:not(.banner)')?.classList.add('m-hero-anim');
  // Banner shop: zoom pelan
  document.querySelector('.sec.hero.banner')?.classList.add('m-hero-anim');

  // ---------- 4. Section Sutro: lihat bagian 20 (ganti kacamata + bar) ----------

  // ---------- 5. Carousel kartu "Express yourself": slide FLIP sinematik ----------
  //   Kartu yang tetap tampil meluncur 1 slot, kartu lama keluar dari tepi,
  //   kartu baru masuk berayun; kacamata punya "inersia" 3D lalu settle.
  //   Hanya transform + opacity (ringan, di-compose GPU).
  const cards = document.getElementById('cards');
  if (cards && document.querySelector('[data-scroll]')) {
    const SL = 'cubic-bezier(.22,1,.36,1)';
    let dir = 1, snap = null;
    const key = c => c.getAttribute('href');
    document.addEventListener('click', e => {
      const b = e.target.closest('[data-scroll]'); if (!b) return;
      dir = +b.dataset.scroll;
      const pr = cards.parentNode.getBoundingClientRect();
      snap = { pr, list: $$('.card', cards).map(c => ({ k: key(c), r: c.getBoundingClientRect(), el: c })) };
      $$('.m-cghost', cards.parentNode).forEach(g => g.parentNode.removeChild(g));
    }, true);
    new MutationObserver(() => {
      const sn = snap; snap = null; if (!sn) return;
      const now = $$('.card', cards), keys = new Set(now.map(key));
      const slot = now.length > 1 ? now[1].getBoundingClientRect().left - now[0].getBoundingClientRect().left : 300;
      // kartu yang keluar: hantu absolut di posisi lama, meluncur keluar
      sn.list.filter(o => !keys.has(o.k)).forEach((o, i) => {
        const g = o.el; g.classList.remove('m-on'); g.classList.add('m-cghost');
        const cs = getComputedStyle(cards.firstElementChild || g);
        Object.assign(g.style, { position: 'absolute', margin: 0, pointerEvents: 'none', left: (o.r.left - sn.pr.left) + 'px', top: (o.r.top - sn.pr.top) + 'px',
          width: o.r.width + 'px', height: o.r.height + 'px', boxSizing: 'border-box', willChange: 'transform,opacity', zIndex: 0 });
        cards.parentNode.appendChild(g);
        const a = g.animate([{ transform: 'none', opacity: 1 }, { opacity: .35, offset: .3 }, { transform: `translateX(${-dir * slot * .7}px) scale(.92)`, opacity: 0, offset: .62 }, { transform: `translateX(${-dir * slot * .7}px) scale(.92)`, opacity: 0 }],
          { duration: 620, delay: i * 30, easing: 'cubic-bezier(.4,0,.6,1)', fill: 'forwards' });
        const gm = g.querySelector('.meta'); gm && gm.animate([{ opacity: 1 }, { opacity: 0, offset: .25 }, { opacity: 0 }], { duration: 620, fill: 'forwards' });
        const ph = g.querySelector('.ph');
        ph && ph.animate([{ transform: 'none' }, { transform: `perspective(800px) rotateY(${dir * 38}deg) translateX(${-dir * 30}px)` }],
          { duration: 620, delay: i * 30, easing: 'cubic-bezier(.4,0,.6,1)', fill: 'forwards' });
        a.onfinish = () => g.parentNode && g.parentNode.removeChild(g);
      });
      const old = new Map(sn.list.map(o => [o.k, o.r]));
      let n = 0; const base = now.some(c => old.has(key(c))) ? 140 : 230;
      now.forEach((c, i) => {
        const ph = c.querySelector('.ph'), meta = c.querySelector('.meta'), r = c.getBoundingClientRect(), o = old.get(key(c));
        if (o) {
          // FLIP: dari posisi lama ke slot baru, kacamata tertinggal sedikit (inersia) lalu memantul pelan
          const dx = o.left - r.left;
          c.animate([{ transform: `translateX(${dx}px)` }, { transform: 'none' }], { duration: 820, delay: 40 + Math.abs(i - (dir > 0 ? 0 : 3)) * 35, easing: SL, fill: 'backwards' });
          ph && ph.animate([
            { transform: 'none' },
            { transform: `perspective(800px) translateX(${dir * 14}px) rotateY(${-dir * 16}deg)`, offset: .3 },
            { transform: `perspective(800px) translateX(${-dir * 3}px) rotateY(${dir * 4}deg)`, offset: .72 },
            { transform: 'none' }], { duration: 1000, delay: 40, easing: 'cubic-bezier(.33,0,.2,1)' });
        } else {
          // kartu baru: masuk dari tepi, berayun 3D, teks menyusul
          const d = base + n++ * 70;
          c.animate([{ transform: `translateX(${dir * slot * .6}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 900, delay: d, easing: SL, fill: 'backwards' });
          ph && ph.animate([
            { transform: `perspective(800px) translateX(${dir * 60}px) rotateY(${-dir * 42}deg) scale(.9)` },
            { transform: `perspective(800px) translateX(${-dir * 4}px) rotateY(${dir * 6}deg) scale(1.01)`, offset: .7 },
            { transform: 'none' }], { duration: 1100, delay: d, easing: 'cubic-bezier(.2,.8,.25,1)', fill: 'backwards' });
          meta && meta.animate([{ transform: 'translateY(10px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 600, delay: d + 260, easing: SL, fill: 'backwards' });
        }
      });
    }).observe(cards, { childList: true });

    // Layar sentuh: saat baris digeser, kacamata "berayun" mengikuti kecepatan geser (pegas)
    if (!matchMedia('(pointer:fine)').matches) {
      let lx = cards.scrollLeft, v = 0, a = 0, va = 0, raf = 0, lt = 0;
      const tick = t => {
        const dt = Math.min(48, t - (lt || t - 16)) / 16.67; lt = t;
        const x = cards.scrollLeft; v = (x - lx) / dt; lx = x;
        const tgt = Math.max(-14, Math.min(14, -v * .6));
        va += ((tgt - a) * .12 - va * .32) * dt; a += va * dt;
        const tf = Math.abs(a) < .05 && Math.abs(va) < .05 && Math.abs(v) < .1 ? '' : `perspective(800px) rotateY(${a.toFixed(2)}deg)`;
        $$('.card>.ph', cards).forEach(p => { p.style.transform = tf; });
        raf = tf ? requestAnimationFrame(tick) : 0; if (!raf) lt = 0;
      };
      cards.addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(tick); }, { passive: true });
    }
  }

  // ---------- 6. Review: teks berganti dengan fade ----------
  const rvText = document.getElementById('rv-text');
  if (rvText) {
    const q = rvText.closest('.quote');
    new MutationObserver(() => { q.classList.remove('m-swap'); void q.offsetWidth; q.classList.add('m-swap'); })
      .observe(rvText, { childList: true, characterData: true, subtree: true });
  }

  // ---------- 7. Grid produk: kartu muncul bertahap saat filter berubah ----------
  const grid = document.getElementById('grid');
  if (grid) {
    let last = 0;
    new MutationObserver(() => {
      if (Date.now() - last < 400) return; last = Date.now();
      $$('.pc,.golf', grid).forEach((c, i) => { c.style.setProperty('--d', Math.min(i, 10) * 40 + 'ms'); c.classList.add('m-pop'); });
    }).observe(grid, { childList: true });
  }

  // ---------- 8. Badge cart / wishlist memantul saat berubah ----------
  const bump = sel => $$(sel).forEach(b => { b.classList.remove('m-bump'); void b.offsetWidth; b.classList.add('m-bump'); });
  document.addEventListener('cartchange', () => bump('[data-cart-count]'));
  document.addEventListener('wishchange', () => bump('[data-wish-count]'));
  // Tombol "Add to chart" / ADD TO CHART: efek tekan
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-add],#addc,.pdx-buy,.cx-pay,.b-black,.pbtn');
    if (b) { b.classList.remove('m-press'); void b.offsetWidth; b.classList.add('m-press'); }
  });

  // ---------- 9. Detail: foto utama crossfade saat ganti thumbnail ----------
  const pd = document.getElementById('pd');
  if (pd) {
    let lastSrc = pd.querySelector('.main')?.className || '';
    new MutationObserver(() => {
      const m = pd.querySelector('.main'); if (!m) return;
      const key = m.className;
      if (lastSrc && key !== lastSrc) m.classList.add('m-swap');
      lastSrc = key;
    }).observe(pd, { childList: true });
  }

  // ---------- 10. Accordion <details> buka-tutup halus ----------
  document.addEventListener('click', e => {
    const s = e.target.closest('details>summary'); if (!s) return;
    const d = s.parentElement, body = [...d.children].filter(c => c !== s);
    if (!body.length) return;
    e.preventDefault();
    const wrapH = () => body.reduce((h, c) => h + c.offsetHeight, 0);
    const start = d.offsetHeight;
    if (d.open) {
      const end = s.offsetHeight + parseFloat(getComputedStyle(d).paddingTop) + parseFloat(getComputedStyle(d).paddingBottom);
      d.animate({ height: [start + 'px', end + 'px'] }, { duration: 260, easing: 'cubic-bezier(.2,.7,.2,1)' }).onfinish = () => { d.open = false; };
      d.style.overflow = 'hidden';
      setTimeout(() => { d.style.overflow = ''; }, 270);
    } else {
      d.open = true; const end = d.offsetHeight; d.style.overflow = 'hidden';
      const a = d.animate({ height: [start + 'px', end + 'px'] }, { duration: 300, easing: 'cubic-bezier(.2,.7,.2,1)' });
      a.onfinish = () => { d.style.overflow = ''; };
      body.forEach(c => c.animate({ opacity: [0, 1], transform: ['translateY(-4px)', 'none'] }, { duration: 300, easing: 'ease-out' }));
      void wrapH;
    }
  });

  // ---------- 11. Filter Shop: grup buka-tutup halus ----------
  document.addEventListener('click', e => {
    const t = e.target.closest('[data-toggle]'); if (!t) return;
    requestAnimationFrame(() => {
      const b = document.querySelector(`[data-toggle="${t.dataset.toggle}"]`)?.closest('.grp')?.querySelector('.gbody');
      if (b && b.offsetHeight) b.animate({ opacity: [0, 1], transform: ['translateY(-6px)', 'none'] }, { duration: 260, easing: 'ease-out' });
    });
  });

  // ---------- 12. Cart: baris keluar dengan geser saat Remove / Save ----------
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-rm],[data-later]'); if (!b || b.dataset.go) return;
    const line = b.closest('.line'); if (!line) return;
    e.stopImmediatePropagation(); e.preventDefault();
    line.animate([{ opacity: 1, transform: 'none', height: line.offsetHeight + 'px' },
      { opacity: 0, transform: 'translateX(40px)', height: line.offsetHeight + 'px', offset: .55 },
      { opacity: 0, transform: 'translateX(40px)', height: '0px', marginTop: '0px', marginBottom: '0px', paddingTop: '0px', paddingBottom: '0px' }],
      { duration: 420, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' })
      .onfinish = () => { b.dataset.go = '1'; b.click(); };
  }, true);

  // ---------- 13. Payment: konten berganti dengan fade ----------
  const main = document.getElementById('main');
  if (main && document.body.classList.contains('gx-body')) {
    new MutationObserver(() => {
      const t = main.querySelector('.gx-banks,.gx-list,.gx-detail,.gx-ok');
      $$('.ac.open>div,.gx-detail,.gx-ok', main).forEach(el => el.classList.add('m-fadein'));
      void t;
    }).observe(main, { childList: true });
  }

  // ---------- 14. Navbar: bayangan saat scroll ----------
  const nav = document.querySelector('.nav-light');
  if (nav) addEventListener('scroll', () => nav.classList.toggle('m-scrolled', scrollY > 4), { passive: true });

  // ---------- 15. Shop by category: kartu "roda" (terinspirasi waverunmedia) ----------
  // Saat section masuk layar, kartu berayun dari kipas melingkar (poros jauh di bawah)
  // ke posisi lurus sesuai desain. Posisi akhir = transform kosong → layout tidak berubah.
  const cats = document.querySelector('.sec.cats');
  if (cats) {
    const row = cats.querySelector('.catrow'), cards = $$('.cat', row), title = cats.querySelector('h2');
    // judul: kata per kata muncul dengan blur
    title.innerHTML = title.textContent.trim().split(/\s+/).map((w, i) => `<span class="m-word" style="--i:${i}">${w}</span>`).join(' ');
    new IntersectionObserver((es, o) => es.forEach(e => { if (e.isIntersecting) { title.classList.add('m-words-in'); o.disconnect(); } }), { threshold: .6 }).observe(title);

    const mid = (cards.length - 1) / 2, CMOB = matchMedia('(max-width:767px)').matches;
    const st = cards.map(() => ({ p: 0, rx: 0, ry: 0, tx: 0, ty: 0, hov: 0, th: 0 }));
    let target = 0, raf = 0;
    const ease = t => 1 - Math.pow(1 - t, 3);
    const progress = () => { // 0 = section baru muncul di bawah layar, 1 = kartu sudah naik ~45% layar
      const r = row.getBoundingClientRect();
      return Math.min(1, Math.max(0, (innerHeight - r.top) / (innerHeight * .55)));
    };
    const tick = () => {
      raf = 0; let moving = false;
      cards.forEach((c, i) => {
        const s = st[i], d = i - mid;
        // tiap kartu sedikit tertunda (stagger) dari kartu tengah ke pinggir
        const want = Math.min(1, Math.max(0, target * 1.25 - Math.abs(d) * .08));
        s.p += (want - s.p) * .09; s.rx += (s.tx - s.rx) * .12; s.ry += (s.ty - s.ry) * .12; s.hov += (s.th - s.hov) * .14;
        if (Math.abs(want - s.p) > .0005 || Math.abs(s.tx - s.rx) > .01 || Math.abs(s.ty - s.ry) > .01 || Math.abs(s.th - s.hov) > .001) moving = true;
        const k = 1 - ease(s.p);
        if (k < .001 && Math.abs(s.rx) < .01 && Math.abs(s.ry) < .01 && s.hov < .001) {
          c.style.transform = ''; c.style.filter = ''; c.style.opacity = ''; c.style.removeProperty('--hov'); return;
        }
        const rot = d * (CMOB ? 7 : 14) * k, lift = (CMOB ? 46 + Math.abs(d) * 18 : 90 + Math.abs(d) * 50) * k, blur = 10 * k;
        c.style.transform = `translateY(${lift - s.hov * 10}px) rotate(${rot}deg) perspective(900px) rotateX(${s.rx}deg) rotateY(${s.ry}deg) scale(${1 - .08 * k + s.hov * .02})`;
        c.style.filter = blur > .05 ? `blur(${blur}px)` : '';
        c.style.opacity = String(Math.min(1, .15 + ease(s.p) * 1.2));
        c.style.setProperty('--hov', s.hov.toFixed(3));
      });
      if (moving) raf = requestAnimationFrame(tick);
    };
    const kick = () => { if (!raf) raf = requestAnimationFrame(tick); };
    const onScroll = () => { target = progress(); kick(); };
    addEventListener('scroll', onScroll, { passive: true }); addEventListener('resize', onScroll);
    cats.classList.add('m-wheel'); onScroll();
    // hover: tilt 3D mengikuti kursor + kilau cahaya, kartu lain meredup
    cards.forEach((c, i) => {
      c.addEventListener('pointermove', e => {
        const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        st[i].ty = (x - .5) * 10; st[i].tx = (.5 - y) * 8; st[i].th = 1;
        c.style.setProperty('--mx', x * 100 + '%'); c.style.setProperty('--my', y * 100 + '%'); kick();
      });
      c.addEventListener('pointerleave', () => { st[i].tx = st[i].ty = 0; st[i].th = 0; kick(); });
    });
    // Layar sentuh: kartu di tengah baris otomatis 'disorot' (miring 3D + kilau) seperti hover di desktop
    if (!matchMedia('(pointer:fine)').matches) {
      let cq = 0;
      const pickC = () => {
        cq = 0; const sr = cats.getBoundingClientRect(), vis = sr.top < innerHeight * .7 && sr.bottom > innerHeight * .3, cx = innerWidth / 2;
        let bi = -1, bd = 1e9;
        if (vis) cards.forEach((c, i) => { const r = c.getBoundingClientRect(), d = Math.abs(r.left + r.width / 2 - cx); if (d < bd) { bd = d; bi = i; } });
        cards.forEach((c, i) => { const on = i === bi; st[i].th = on ? 1 : 0;
          if (on) { const r = c.getBoundingClientRect(), off = (r.left + r.width / 2 - cx) / r.width; st[i].ty = Math.max(-8, Math.min(8, off * 18)); st[i].tx = 3;
            c.style.setProperty('--mx', (50 - off * 60) + '%'); c.style.setProperty('--my', '30%'); }
          else { st[i].tx = st[i].ty = 0; } });
        kick();
      };
      const qc = () => { if (!cq) cq = requestAnimationFrame(pickC); };
      row.addEventListener('scroll', qc, { passive: true }); addEventListener('scroll', qc, { passive: true }); qc();
    }

    // ---------- 16. Klik kartu: kartu "terbang" jadi banner halaman Shop ----------
    let flying = false;
    row.addEventListener('click', e => {
      const c = e.target.closest('.cat');
      if (!c || flying || e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault(); e.stopPropagation(); flying = true;
      const idx = cards.indexOf(c), r = c.getBoundingClientRect(), href = c.href;
      const img = c.querySelector('img'), label = c.querySelector('span');
      const EASE = 'cubic-bezier(.76,0,.24,1)';

      if (VT) {
        // Native: kartu lain jatuh berputar, kartu dipilih terangkat → morph GPU ke banner Shop
        cards.forEach((o, i) => {
          if (o === c) return;
          const d = i - idx, dist = Math.abs(d);
          o.animate([{ transform: o.style.transform || 'none', opacity: 1 },
            { transform: `translateY(${120 + dist * 40}px) rotate(${Math.sign(d) * (16 + dist * 6)}deg) scale(.9)`, opacity: 0 }],
            { duration: 520, delay: dist * 40, easing: 'cubic-bezier(.55,0,.1,1)', fill: 'forwards' });
        });
        title.animate([{ opacity: 1 }, { opacity: 0, transform: 'translateY(-12px)' }], { duration: 300, fill: 'forwards' });
        label.animate([{ opacity: 1, letterSpacing: getComputedStyle(label).letterSpacing }, { opacity: 0, letterSpacing: '6px' }], { duration: 320, fill: 'forwards' });
        c.animate([{ transform: c.style.transform || 'none', boxShadow: '0 0 0 rgba(0,0,0,0)' }, { transform: 'translateY(-14px) scale(1.04)', boxShadow: '0 30px 60px rgba(0,0,0,.3)' }],
          { duration: 420, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'forwards' });
        c.style.viewTransitionName = 'm-cat';
        try { sessionStorage.setItem('m-vt', 'cat'); } catch (_) {}
        setTimeout(() => { location.href = href; }, 430);
        return;
      }

      // salinan kartu, posisi fixed tepat di atas kartu asli
      const fly = c.cloneNode(true); fly.className = 'cat m-fly'; fly.removeAttribute('href');
      Object.assign(fly.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px', transform: '', filter: '', opacity: '' });
      document.body.appendChild(fly); c.style.visibility = 'hidden';
      const fImg = fly.querySelector('img'), fLabel = fly.querySelector('span');

      // kartu lain jatuh berputar seperti roda (yang terdekat duluan)
      cards.forEach((o, i) => {
        if (o === c) return;
        const d = i - idx, dist = Math.abs(d);
        o.animate([{ transform: o.style.transform || 'none', opacity: 1 },
          { transform: `translateY(${140 + dist * 40}px) rotate(${Math.sign(d) * (18 + dist * 6)}deg) scale(.88)`, opacity: 0 }],
          { duration: 700, delay: dist * 60, easing: 'cubic-bezier(.55,0,.1,1)', fill: 'forwards' });
      });
      title.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-12px)' }], { duration: 400, easing: 'ease-in', fill: 'forwards' });

      // 1) terangkat & sedikit membesar  2) terbang mengisi area banner Shop (atas layar, tinggi 354)
      const W = document.documentElement.clientWidth, H = 354;
      fly.animate([
        { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px', transform: 'translateY(0px) scale(1)', boxShadow: '0 0 0 rgba(0,0,0,0)', borderRadius: '0px', offset: 0 },
        { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px', transform: 'translateY(-18px) scale(1.04)', boxShadow: '0 30px 60px rgba(0,0,0,.35)', borderRadius: '6px', offset: .22 },
        { left: '0px', top: '0px', width: W + 'px', height: H + 'px', transform: 'translateY(0px) scale(1)', boxShadow: '0 0 0 rgba(0,0,0,0)', borderRadius: '0px', offset: 1 }
      ], { duration: 1050, easing: EASE, fill: 'forwards' });
      fImg.animate([{ transform: 'scale(1.08)' }, { transform: 'scale(1.12)', offset: .22 }, { transform: 'scale(1)' }], { duration: 1050, easing: EASE, fill: 'forwards' });
      fLabel.animate([{ opacity: 1, transform: 'none', letterSpacing: getComputedStyle(label).letterSpacing },
        { opacity: 0, transform: 'translateY(-30px)', letterSpacing: '8px' }], { duration: 500, easing: 'ease-in', fill: 'forwards' });

      try { sessionStorage.setItem('m-fly', JSON.stringify({ src: img.currentSrc || img.src, pos: getComputedStyle(img).objectPosition, t: Date.now() })); } catch (_) {}
      setTimeout(() => { location.href = href; }, 1080);
    });
    // kembali pakai tombol Back (bfcache): pulihkan section
    addEventListener('pageshow', e => {
      if (!e.persisted) return;
      flying = false;
      $$('.m-fly,.m-veil').forEach(x => x.parentNode.removeChild(x));
      [...cards, title].forEach(x => { x.getAnimations().forEach(a => a.cancel()); x.style.visibility = ''; });
    });
  }

  // ---------- 17. Shop setelah klik kategori: foto kartu melebur ke banner ----------
  const banner = document.querySelector('.sec.hero.banner');
  let fromFly = null;
  try { fromFly = JSON.parse(sessionStorage.getItem('m-fly') || 'null'); sessionStorage.removeItem('m-fly'); } catch (_) {}
  if (!VT && banner && fromFly && Date.now() - fromFly.t < 4000) {
    root.classList.add('m-from-fly');
    const ov = document.createElement('img'); ov.className = 'm-fly-land'; ov.src = fromFly.src; ov.alt = '';
    ov.style.objectPosition = fromFly.pos || '';
    banner.querySelector('.grad').before(ov);
    ov.animate([{ opacity: 1, transform: 'scale(1)' }, { opacity: 1, transform: 'scale(1.03)', offset: .35 }, { opacity: 0, transform: 'scale(1.06)' }],
      { duration: 1100, delay: 150, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' }).onfinish = () => ov.parentNode && ov.parentNode.removeChild(ov);
  }

  // ======================================================================
  // 18. SHOWROOM — "Express yourself in these frames"
  //     Hover : berkas cahaya volumetrik + debu melayang, kacamata naik dengan
  //             fisika pegas (spring), tilt 3D, kilau lensa, pantulan rak kaca.
  //     Klik  : kartu lain tersibak, kacamata terangkat → morph native (View
  //             Transitions) langsung jadi foto utama di halaman Detail.
  // ======================================================================
  const showroom = document.getElementById('cards');
  if (showroom && showroom.closest('.sec.frames')) {
    const sec = showroom.closest('.sec.frames');
    sec.classList.add('m-show');
    const S = new Map(); // state pegas per kartu

    const dress = () => $$('.card', showroom).forEach(c => {
      const ph = c.querySelector('.ph'), img = ph && ph.querySelector(':scope>img');
      if (!img || ph.querySelector('.m-floor')) return;
      ph.insertAdjacentHTML('afterbegin', '<i class="m-floor"></i>');   // tanpa lampu sorot dari atas
      const glint = document.createElement('i'); glint.className = 'm-glint';
      glint.style.webkitMaskImage = glint.style.maskImage = `url("${img.currentSrc || img.src}")`;
      ph.append(glint);
      S.set(c, { y: 0, vy: 0, s: 1, vs: 0, rx: 0, vrx: 0, ry: 0, vry: 0, h: 0, vh: 0, ty: 0, ts: 1, trx: 0, try: 0, th: 0 });
    });
    dress(); new MutationObserver(dress).observe(showroom, { childList: true });

    // pegas: kaku & redaman dipilih agar ada sedikit "bounce" yang alami
    let fdt = 1;   // langkah waktu relatif 60fps
    const spring = (st, k, v, t, K = .075, D = .8) => {
      for (let i = 0, n = Math.max(1, Math.round(fdt)); i < n; i++) { st[v] = st[v] * D + (st[t] - st[k]) * K; st[k] += st[v]; }
      return Math.abs(st[v]) + Math.abs(st[t] - st[k]);
    };
    const settle = st => { st.y = st.ty; st.s = st.ts; st.rx = st.trx; st.ry = st.try; st.h = st.th; st.vy = st.vs = st.vrx = st.vry = st.vh = 0; };
    let raf3 = 0, t0 = performance.now(), last3 = 0;
    const place = (c, st) => {
      const img = c.querySelector('.ph>img'), glint = c.querySelector('.ph>.m-glint');
      if (!img) return;
      const tf = `translate3d(0,${st.y.toFixed(3)}px,0) perspective(900px) rotateX(${st.rx.toFixed(3)}deg) rotateY(${st.ry.toFixed(3)}deg) scale(${st.s.toFixed(5)})`;
      img.style.transform = tf;   // selalu terpasang (tak pernah dilepas) -> tanpa lompatan saat berhenti
      if (glint) Object.assign(glint.style, { left: img.offsetLeft + 'px', top: img.offsetTop + 'px', width: img.offsetWidth + 'px', height: img.offsetHeight + 'px', transform: tf });
      c.style.setProperty('--h', st.h.toFixed(3));
    };
    const tick3 = now => {
      raf3 = 0; let busy = false; const t = (now - t0) / 1000;
      fdt = last3 ? Math.min(3, (now - last3) / 16.667) : 1; last3 = now;
      S.forEach((st, c) => {
        if (!c.isConnected) { S.delete(c); return; }
        const on = c.classList.contains('m-on');
        st.th = on ? 1 : 0;
        st.ty = on ? -18 + Math.sin(t * 1.9) * 5 : 0;            // melayang naik-turun
        st.ts = on ? 1.08 : 1;
        if (!on) { st.trx = 0; st.try = 0; }
        let e = spring(st, 'y', 'vy', 'ty') + spring(st, 's', 'vs', 'ts', .07, .78) * 40 +
          spring(st, 'rx', 'vrx', 'trx', .06, .8) + spring(st, 'ry', 'vry', 'try', .06, .8) + spring(st, 'h', 'vh', 'th', .06, .82) * 20;
        if (!on && e < .004) settle(st);   // sangat dekat: kunci ke posisi akhir
        place(c, st);
        if (on || e >= .004) busy = true;
      });
      if (busy) raf3 = requestAnimationFrame(tick3); else last3 = 0;
    };
    const kick3 = () => { if (!raf3) raf3 = requestAnimationFrame(tick3); };

    let cur = null;
    showroom.addEventListener('pointermove', e => {
      const c = e.target.closest('.card'); if (!c || !S.has(c)) return;
      if (cur !== c) { cur && cur.classList.remove('m-on'); cur = c; c.classList.add('m-on'); showroom.classList.add('m-any');
        const g = c.querySelector('.m-glint'); if (g) { g.classList.remove('m-sweep'); void g.offsetWidth; g.classList.add('m-sweep'); } }
      const r = c.querySelector('.ph').getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      const st = S.get(c); st.try = (x - .5) * 26; st.trx = (.5 - y) * 16;
      c.style.setProperty('--sx', (x * 100).toFixed(1) + '%'); c.style.setProperty('--sk', ((.5 - x) * 16).toFixed(1) + 'deg');
      kick3();
    });
    showroom.addEventListener('pointerleave', () => { if (going) return; cur &&cur.classList.remove('m-on'); cur = null; showroom.classList.remove('m-any'); kick3(); });

    // klik: tirai terbuka → morph ke Detail
    let going = false;
    showroom.addEventListener('click', e => {
      const c = e.target.closest('a.card');
      if (!c || going || e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault(); e.stopPropagation(); going = true;
      const all = $$('.card', showroom), idx = all.indexOf(c), img = c.querySelector('.ph>img');
      // klik: sorotan, lampu, debu & kilau padam cepat -> kacamata berangkat tanpa cahaya
      c.querySelectorAll('.m-glint').forEach(el => el.animate([{ opacity: getComputedStyle(el).opacity }, { opacity: 0 }], { duration: 220, easing: 'ease-out', fill: 'forwards' }));
      showroom.classList.remove('m-any');
      all.forEach((o, i) => {
        if (o === c) return;
        const d = i - idx;
        o.animate([{ transform: 'none', opacity: getComputedStyle(o).opacity },
          { transform: `translateX(${Math.sign(d) * (180 + Math.abs(d) * 70)}px) perspective(900px) rotateY(${-Math.sign(d) * 35}deg) scale(.86)`, opacity: 0 }],
          { duration: 700, delay: Math.abs(d) * 35, easing: 'cubic-bezier(.6,0,.15,1)', fill: 'forwards' });
      });
      [c.querySelector('.meta'), c.querySelector('.tags'), sec.querySelector('.row-head')].forEach(el => el && el.animate(
        [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(12px)' }], { duration: 300, easing: 'ease-in', fill: 'forwards' }));

      // Sinematik (semua browser): kartu meluas jadi "studio foto", lampu meredup -> sorotan,
      // kacamata melambung ke tengah sambil memutar, kilatan cahaya, lalu pindah ke Detail.
      const r = img.getBoundingClientRect(), pr = c.querySelector('.ph').getBoundingClientRect();
      const W = Math.min(innerWidth * (matchMedia('(max-width:767px)').matches ? .86 : .52), 760), H = W * r.height / r.width;
      const end = { left: (innerWidth - W) / 2, top: (innerHeight - H) / 2 - 20, width: W, height: H };
      const EZ = 'cubic-bezier(.76,0,.18,1)', DUR = 1050;
      // panggung: kotak solid yang membesar dari kartu ke layar penuh lewat transform (GPU, tanpa repaint)
      const stage = document.createElement('div'); stage.className = 'm-stage';
      Object.assign(stage.style, { transformOrigin: '0 0', willChange: 'transform,opacity' });
      document.body.appendChild(stage);
      stage.animate([
        { transform: `translate(${pr.left}px,${pr.top}px) scale(${pr.width / innerWidth},${pr.height / innerHeight})`, opacity: 0 },
        { opacity: 1, offset: .35 },
        { transform: 'translate(0px,0px) scale(1,1)', opacity: 1 }], { duration: DUR, delay: 60, easing: EZ, fill: 'both' });
      // cahaya studio di lapisan terpisah (tidak ikut diskalakan)
      const fx = document.createElement('div'); fx.className = 'm-stage m-stage-fx';
      fx.innerHTML = '<i class="m-stage-streak"></i>';
      document.body.appendChild(fx);
      const streak = fx.querySelector('.m-stage-streak');
      streak.style.top = end.top + end.height * .42 + 'px';
      streak.animate([{ opacity: 0, transform: 'scaleX(0)' }, { opacity: 1, transform: 'scaleX(1)', offset: .35 }, { opacity: 0, transform: 'scaleX(1.2)' }],
        { duration: 520, delay: DUR - 260, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'both' });
      const sh = document.createElement('i'); sh.className = 'm-fly-sh';
      Object.assign(sh.style, { left: end.left + end.width * .12 + 'px', top: end.top + end.height * .92 + 'px', width: end.width * .76 + 'px', height: end.height * .22 + 'px' });
      document.body.appendChild(sh);
      sh.animate([{ opacity: 0, transform: 'scale(.4)' }, { opacity: 0, offset: .5 }, { opacity: 1, transform: 'scale(1)' }], { duration: DUR, delay: 60, easing: EZ, fill: 'both' });
      const fly = document.createElement('div'); fly.className = 'm-fly-p';
      Object.assign(fly.style, { left: end.left + 'px', top: end.top + 'px', width: W + 'px', height: H + 'px' });
      const fi = img.cloneNode(); fi.removeAttribute('style'); fi.removeAttribute('class'); fi.alt = '';
      // kartu memakai versi kecil; saat kacamata membesar, versi penuh didekode di luar main thread lalu ditukar (gambar sama, hanya lebih tajam)
      if (img.dataset.full) { const hi = new Image(); hi.src = img.dataset.full; hi.decode().then(() => { fi.src = hi.src; }).catch(() => {}); }
      const fg = document.createElement('i'); fg.className = 'm-glint';
      fg.style.webkitMaskImage = fg.style.maskImage = `url("${img.currentSrc || img.src}")`;
      fly.append(fi, fg); document.body.appendChild(fly); img.style.visibility = 'hidden';
      const sx = r.width / W, dx = r.left - end.left, dy = r.top - end.top;
      fly.animate([
        { transform: `translate(${dx}px,${dy}px) scale(${sx}) perspective(1200px) rotateY(0deg) rotateZ(0deg)` },
        { transform: `translate(${dx}px,${dy + 14}px) scale(${sx * .95}) perspective(1200px) rotateY(0deg) rotateZ(0deg)`, offset: .14 },
        { transform: `translate(${dx * .4}px,${dy * .4 - 70}px) scale(${(sx + 1) * .5}) perspective(1200px) rotateY(-28deg) rotateZ(-5deg)`, offset: .55 },
        { transform: 'translate(0px,0px) scale(1) perspective(1200px) rotateY(0deg) rotateZ(0deg)' }],
        { duration: DUR, delay: 60, easing: 'cubic-bezier(.6,0,.25,1)', fill: 'both' });
      setTimeout(() => fg.classList.add('m-sweep'), DUR - 300);
      try { sessionStorage.setItem('m-prod', JSON.stringify({ src: img.dataset.full ? new URL(img.dataset.full, location.href).href : img.currentSrc || img.src, rect: end, t: Date.now() })); } catch (_) {}
      // transisi bawaan browser dimatikan untuk navigasi ini (panggung kita yang menyambung ke Detail)
      const nvt = document.createElement('style'); nvt.className = 'm-nvt'; nvt.textContent = '@view-transition{navigation:none}'; document.head.appendChild(nvt);
      root.classList.add('m-going');
      setTimeout(() => { location.href = c.href; }, DUR + 380);
    });
    addEventListener('pageshow', e => {
      if (!e.persisted) return;
      going = false; root.classList.toggle('m-going', false); $$('.m-prod-fly,.m-veil,.m-stage,.m-fly-p,.m-fly-sh,style.m-nvt').forEach(x => x.parentNode.removeChild(x));
      $$('.card, .card *, .row-head', sec).forEach(x => { x.getAnimations().forEach(a => a.cancel()); x.style.visibility = ''; x.style.viewTransitionName = ''; });
    });

    // Layar sentuh (tanpa hover): sorotan lampu otomatis pada kartu yang ada di tengah
    // layar saat baris digeser / halaman di-scroll — efek sama seperti hover di desktop.
    if (!matchMedia('(pointer:fine)').matches) {
      let pq = 0;
      const pick = () => {
        pq = 0; if (going) return;
        const sr = sec.getBoundingClientRect(), vis = sr.top < innerHeight * .72 && sr.bottom > innerHeight * .3;
        let best = null, bd = 1e9; const cx = innerWidth / 2;
        if (vis) $$('.card', showroom).forEach(c => { const r = c.getBoundingClientRect(), d = Math.abs(r.left + r.width / 2 - cx); if (d < bd) { bd = d; best = c; } });
        if (best !== cur) {
          cur && cur.classList.remove('m-on'); cur = best;
          if (best && S.has(best)) { best.classList.add('m-on'); showroom.classList.add('m-any'); best.style.setProperty('--sx', '50%'); best.style.setProperty('--sk', '0deg');
            const g = best.querySelector('.m-glint'); if (g) { g.classList.remove('m-sweep'); void g.offsetWidth; g.classList.add('m-sweep'); } }
          else showroom.classList.remove('m-any');
        }
        if (best && S.has(best)) { const r = best.getBoundingClientRect(), off = (r.left + r.width / 2 - cx) / r.width; const st = S.get(best); st.try = Math.max(-14, Math.min(14, off * 30)); st.trx = 4; }
        kick3();
      };
      const q = () => { if (!pq) pq = requestAnimationFrame(pick); };
      showroom.addEventListener('scroll', q, { passive: true }); addEventListener('scroll', q, { passive: true });
      new MutationObserver(q).observe(showroom, { childList: true }); q();
    }
  }

  // ---------- Kursor "View" di atas kartu (hanya mouse) ----------
  if (matchMedia('(pointer:fine)').matches) {
    const cu = document.createElement('div'); cu.className = 'm-cursor'; cu.innerHTML = '<span>View</span>'; document.body.appendChild(cu);
    const p = { x: -100, y: -100, cx: -100, cy: -100 }; let rq = 0, shown = false;
    const run = () => { rq = 0; p.cx += (p.x - p.cx) * .2; p.cy += (p.y - p.cy) * .2;
      cu.style.transform = `translate3d(${p.cx.toFixed(1)}px,${p.cy.toFixed(1)}px,0)`;
      if (Math.abs(p.x - p.cx) + Math.abs(p.y - p.cy) > .2) rq = requestAnimationFrame(run); };
    document.addEventListener('pointermove', e => {
      p.x = e.clientX; p.y = e.clientY;
      const t = e.target.closest && e.target.closest('#cards .card, .catrow .cat, .sec.air .dot');
      const label = t ? (t.classList.contains('dot') ? (t.closest('.m-zoom') ? 'Close' : 'Open') : t.classList.contains('cat') ? 'Explore' : 'View') : '';
      if (label) cu.firstChild.textContent = label;
      if (!!t !== shown) { shown = !!t; cu.classList.toggle('on', shown); if (shown) { p.cx = p.x; p.cy = p.y; } }
      if (!rq) rq = requestAnimationFrame(run);
    }, { passive: true });
    document.addEventListener('pointerdown', () => cu.classList.add('down'));
    document.addEventListener('pointerup', () => cu.classList.remove('down'));
  }

  // 18b. Halaman Detail: kacamata dari Home mendarat di foto utama
  let prod = null;
  try { prod = JSON.parse(sessionStorage.getItem('m-prod') || 'null'); sessionStorage.removeItem('m-prod'); } catch (_) {}
  const pdMain = document.querySelector('.pdx-media .main');
  if (pdMain && prod && Date.now() - prod.t < 4000) {
    root.classList.add('m-from-fly', 'm-land', 'm-land-go');
    // transisi lintas-halaman bawaan browser dilewati: panggung kita yang menyambung
    addEventListener('pagereveal', e => { try { e.viewTransition && e.viewTransition.skipTransition(); } catch (_) {} });
    pdMain.style.opacity = '0';
    const s = prod.rect;
    const stage = document.createElement('div'); stage.className = 'm-stage'; document.body.appendChild(stage);
    const sh = document.createElement('i'); sh.className = 'm-fly-sh';
    Object.assign(sh.style, { left: s.left + s.width * .12 + 'px', top: s.top + s.height * .92 + 'px', width: s.width * .76 + 'px', height: s.height * .22 + 'px' });
    document.body.appendChild(sh);
    const fly = document.createElement('div'); fly.className = 'm-fly-p';
    Object.assign(fly.style, { left: s.left + 'px', top: s.top + 'px', width: s.width + 'px', height: s.height + 'px' });
    const fi = document.createElement('img'); fi.decoding = 'async'; fi.src = prod.src; fi.alt = ''; fly.append(fi); document.body.appendChild(fly);
    root.classList.toggle('m-land-pre', false);   // pengganti statis dari <head> diambil alih panggung
    const land = () => {
      const t = pdMain.getBoundingClientRect(), m = pdMain.closest('.pdx-media').getBoundingClientRect();
      const k = t.width / s.width, h = s.height * k, top = t.top + (t.height - h) / 2;
      const EZ = 'cubic-bezier(.7,0,.16,1)', DUR = 1000;
      // panggung mengecil ke kotak foto lewat transform (GPU) — bukan clip-path yang repaint tiap frame
      stage.style.transformOrigin = '0 0'; stage.style.willChange = 'transform';
      stage.animate([{ transform: 'none' },
        { transform: `translate(${m.left}px,${m.top}px) scale(${m.width / innerWidth},${m.height / innerHeight})` }], { duration: DUR, easing: EZ, fill: 'forwards' });
      fly.animate([{ transform: 'none' }, { transform: `translate(${t.left - s.left}px,${top - s.top}px) scale(${k})` }], { duration: DUR, easing: EZ, fill: 'forwards' });
      sh.animate([{ opacity: 1 }, { opacity: 0 }], { duration: DUR * .6, easing: EZ, fill: 'forwards' });
      setTimeout(() => {
        // foto asli muncul halus tepat di bawah kacamata terbang → serah-terima tanpa kedip
        pdMain.style.transition = 'opacity .35s ease'; pdMain.style.opacity = '';
        setTimeout(() => fly.parentNode && fly.parentNode.removeChild(fly), 380);
        [sh, stage].forEach(el => { el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 380, easing: 'ease-out', fill: 'forwards' }).onfinish = () => el.parentNode && el.parentNode.removeChild(el); });
      }, DUR + 20);
    };
    // tunggu foto utama & kacamata terbang selesai DIDEKODE (di luar main thread) → tidak ada
    // decode mendadak di tengah animasi mendarat yang membuat satu frame tersendat
    const dec = im => im.decode ? im.decode().catch(() => {}) : Promise.resolve();
    Promise.race([Promise.all([dec(pdMain), dec(fi)]), new Promise(r => setTimeout(r, 1500))])
      .then(() => new Promise(r => setTimeout(r, 140))).then(() => requestAnimationFrame(land));
  }

  // ======================================================================
  // 19. AIRBRAKE — klik titik hotspot: kamera zoom ke foto + panel produk
  // ======================================================================
  const air = document.querySelector('.sec.air');
  if (air) {
    const bg = air.querySelector('.bg'), dot = air.querySelector('.dot'), tag = air.querySelector('.tag'), inn = air.querySelector('.in');
    const p = findProduct('airbrake-mx');

    // Masuk saat di-scroll — terikat posisi scroll (mulus, ikut maju/mundur):
    // 1) section membuka dari "kartu" membulat jadi selebar layar,
    // 2) kamera mundur dari close-up goggle ke foto penuh (titik goggle tetap di tempat),
    // 3) setelah cukup terbuka: judul naik per baris dari balik masker, teks & tombol menyusul,
    //    garis penunjuk tergambar, titik meletup, kartu produk meluncur masuk.
    // Hanya transform & opacity (GPU).
    {
      const line = air.querySelector('.abs[src$="23e4a.svg"]'), shade = air.querySelector('.shade'), gl = air.querySelector('.air-glint');
      const h = air.querySelector('.air-copy .h1');
      if (h && !h.querySelector('.m-ln')) h.innerHTML = h.innerHTML.split(/<br\s*\/?>/i).map(t => `<span class="m-ln"><span>${t.trim()}</span></span>`).join('');
      const MOBA = () => matchMedia('(max-width:767px)').matches;
      let geo = null, cur = -1, raf = 0, armed = false, revealed = false;
      const measure = () => {
        const fx = MOBA() ? [.5797, .154] : [.4856, .432];
        const [ox, oy] = getComputedStyle(bg).transformOrigin.split(' ').map(parseFloat);
        const L = bg.offsetLeft, T = bg.offsetTop, w = bg.offsetWidth, hh = bg.offsetHeight;
        geo = { gx: L + w * fx[0], gy: T + hh * fx[1], ox: L + ox, oy: T + oy };
      };
      const target = () => {
        const r = air.getBoundingClientRect(), end = Math.max(innerHeight * .1, (innerHeight - r.height) / 2);
        return Math.min(1, Math.max(0, (innerHeight - r.top) / (innerHeight - end)));
      };
      const ease = t => t * t * (3 - 2 * t);
      const apply = p => {
        const e = ease(p), k = 1 + .5 * (1 - e);
        if (e >= .999) {
          air.style.transform = air.style.borderRadius = '';
          [bg, gl].forEach(el => el && (el.style.scale = el.style.translate = ''));
          if (shade) shade.style.opacity = '';
        } else {
          air.style.transform = `scale(${(.9 + .1 * e).toFixed(4)})`; air.style.borderRadius = (28 * (1 - e)).toFixed(1) + 'px';
          if (!geo) measure();
          const tx = (geo.gx - geo.ox) * (1 - k), ty = (geo.gy - geo.oy) * (1 - k);
          [bg, gl].forEach(el => el && (el.style.scale = k.toFixed(4), el.style.translate = `${tx.toFixed(1)}px ${ty.toFixed(1)}px`));
          if (shade) shade.style.opacity = e.toFixed(3);
        }
        if (armed && !revealed && p > .55) { revealed = true; air.classList.add('m-air-in'); }
        if (armed && revealed && !hs && p > .985) hotspot();
      };
      let hs = false;
      // titik, garis & kartu baru muncul setelah foto diam di posisi akhir (supaya pas dengan goggle)
      const hotspot = () => {
        hs = true; air.classList.add('m-air-hs');
        const ring = document.createElement('i'); ring.className = 'm-air-ring'; dot.appendChild(ring);
        ring.animate([{ transform: 'scale(.6)', opacity: .9 }, { transform: 'scale(4)', opacity: 0 }], { duration: 1100, delay: 150, easing: 'cubic-bezier(.2,.6,.3,1)', fill: 'both' })
          .onfinish = () => ring.parentNode && ring.parentNode.removeChild(ring);
        // selesai: lepas kelas supaya transisi/hover normal kembali
        setTimeout(() => air.classList.remove('m-air-pre', 'm-air-in', 'm-air-hs'), 2000);
      };
      const tick = () => {
        raf = 0;
        if (air.classList.contains('m-zoom') || document.documentElement.classList.contains('m-going')) return;
        const t = target();
        cur = cur < 0 ? t : cur + (t - cur) * .16;
        if (Math.abs(t - cur) < .0008) cur = t;
        apply(cur);
        if (cur !== t) raf = requestAnimationFrame(tick);
      };
      const kick = () => { if (!raf) raf = requestAnimationFrame(tick); };
      // sudah terlihat saat halaman dibuka → tampil normal tanpa menyembunyikan apa pun
      if (target() < .55) { armed = true; air.classList.add('m-air-pre'); }
      let near = false;
      new IntersectionObserver(es => es.forEach(en => { near = en.isIntersecting; if (near) kick(); }), { rootMargin: '20% 0px 20% 0px' }).observe(air);
      addEventListener('scroll', () => { if (near) kick(); }, { passive: true });
      addEventListener('resize', () => { geo = null; kick(); });
      kick();
    }

    dot.setAttribute('role', 'button'); dot.setAttribute('tabindex', '0'); dot.setAttribute('aria-label', 'Lihat Airbrake MX Goggles');
    const panel = document.createElement('div'); panel.className = 'abs m-hot';
    panel.innerHTML = `<button type="button" class="m-hot-x" aria-label="Tutup">✕</button>
      <span class="m-hot-pill">SALE ${p.discount}% OFF</span><h3>${esc(p.name)}</h3>
      <p>${esc(p.desc)}</p>
      <div class="m-hot-row"><b>${money(p.price)}</b><s>${money(p.base)}</s><span>★ ${p.rating}</span></div>
      <div class="m-hot-sw">${p.lenses.map((l, i) => `<button type="button" title="${l}" class="${i ? '' : 'on'}" style="background:${LENSES[l]}"></button>`).join('')}</div>
      <div class="m-hot-btns"><button type="button" class="m-hot-add">+ Add to chart</button><a href="detail.html?id=${p.id}">View detail</a></div>`;
    inn.appendChild(panel);
    const airPre = new Image(); airPre.src = "assets/" + (p.detailImg || p.img); airPre.decode && airPre.decode().catch(() => {}); // siapkan gambar goggle untuk transisi "View detail"
    let lens = p.lenses[0];
    // spotlight: gelap di sekeliling, terang di titik fokus
    const vig = document.createElement('i'); vig.className = 'm-vig'; air.querySelector('.shade').after(vig);
    const open = () => {
      const ar = air.getBoundingClientRect(), dr = dot.getBoundingClientRect();
      const fx = dr.left - ar.left + dr.width / 2, fy = dr.top - ar.top + dr.height / 2;
      const amob = matchMedia('(max-width:767px)').matches; // mobile: foto digeser/di-crop → titik fokus relatif ke foto
      bg.style.transformOrigin = `${fx - bg.offsetLeft - (amob ? 0 : 120)}px ${fy - bg.offsetTop + (amob ? 0 : 40)}px`;
      const gl = air.querySelector('.air-glint'); if (gl) gl.style.transformOrigin = bg.style.transformOrigin; // kilau lensa ikut zoom
      air.style.setProperty('--fx', fx + 'px'); air.style.setProperty('--fy', fy + 'px');
      air.classList.add('m-zoom');
      // blur kaca panel baru dinyalakan setelah zoom selesai (blur di atas foto yang bergerak = berat)
      clearTimeout(air._zt); air._zt = setTimeout(() => air.classList.contains('m-zoom') && air.classList.add('m-zoom-done'), 1300);
      // riak cahaya dari titik
      [0, 180, 360].forEach(d => {
        const ring = document.createElement('i'); ring.className = 'm-ring';
        Object.assign(ring.style, { left: fx + 'px', top: fy + 'px' }); air.appendChild(ring);
        ring.animate([{ transform: 'translate(-50%,-50%) scale(.3)', opacity: .9 }, { transform: 'translate(-50%,-50%) scale(9)', opacity: 0 }],
          { duration: 1400, delay: d, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'both' }).onfinish = () => ring.parentNode && ring.parentNode.removeChild(ring);
      });
    };
    const close = () => { clearTimeout(air._zt); air.classList.remove('m-zoom', 'm-zoom-done'); };
    dot.addEventListener('click', () => air.classList.contains('m-zoom') ? close() : open());
    dot.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
    panel.addEventListener('click', e => {
      const sw = e.target.closest('.m-hot-sw button');
      if (sw) { $$('.m-hot-sw button', panel).forEach(b => b.classList.toggle('on', b === sw)); lens = sw.title; }
      if (e.target.closest('.m-hot-x')) close();
      if (e.target.closest('.m-hot-add')) Cart.add(p.id, { lens, size: p.sizes[0] });
    });

    // "View detail": kamera menyelam ke lensa goggle → kilatan cahaya dari lensa membuka
    // "studio" putih (iris), goggle produk muncul dari lensa, berputar & melayang ke tengah,
    // lalu mendarat di foto utama halaman Detail (disambung oleh bagian 18b).
    let airGoing = false;
    const vd = panel.querySelector('.m-hot-btns a');
    vd.addEventListener('click', e => {
      if (airGoing || e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault(); airGoing = true;
      clearTimeout(air._zt); air.classList.remove('m-zoom-done'); // matikan blur kaca sebelum kamera bergerak
      const MOBV = matchMedia('(max-width:767px)').matches, EZ = 'cubic-bezier(.76,0,.18,1)', DUR = 1150;
      // titik lensa goggle di layar (ikut skala zoom foto saat ini)
      const br = bg.getBoundingClientRect(), fxr = MOBV ? [.5797, .154] : [.4856, .432];
      const gx = br.left + br.width * fxr[0], gy = br.top + br.height * fxr[1];
      // tombol ditekan: terisi putih
      vd.animate([{ transform: 'scale(1)', background: 'rgba(255,255,255,0)', color: '#fff' }, { transform: 'scale(.95)', background: '#fff', color: '#000', offset: .4 },
        { transform: 'scale(1)', background: '#fff', color: '#000' }], { duration: 380, easing: 'cubic-bezier(.3,1.4,.5,1)', fill: 'forwards' });
      // panel & titik pergi
      panel.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(14px) scale(.97)' }],
        { duration: 420, delay: 160, easing: 'cubic-bezier(.5,0,.75,0)', fill: 'forwards' });
      [dot, tag, air.querySelector('.air-copy')].forEach(el => el && el.animate([{ opacity: getComputedStyle(el).opacity }, { opacity: 0 }], { duration: 300, delay: 120, fill: 'forwards' }));
      // kamera menyelam ke lensa
      // (zoom tambahan k di sekitar titik lensa tanpa mengubah transform-origin zoom yang sedang aktif)
      const gl = air.querySelector('.air-glint'), sr = air.getBoundingClientRect(), K = 1.9;
      const [ox, oy] = getComputedStyle(bg).transformOrigin.split(' ').map(parseFloat);
      const Ox = sr.left + bg.offsetLeft + ox, Oy = sr.top + bg.offsetTop + oy;
      const tx = (gx - Ox) * (1 - K), ty = (gy - Oy) * (1 - K);
      [bg, gl].forEach(el => el && el.animate([{ translate: '0px 0px', scale: '1' }, { translate: `${tx}px ${ty}px`, scale: String(K) }],
        { duration: DUR, delay: 120, easing: EZ, fill: 'forwards' }));
      // iris studio putih terbuka dari lensa
      // (lingkaran di-scale via transform → dijalankan GPU, mulus; bukan clip-path yang repaint tiap frame)
      const R = Math.hypot(Math.max(gx, innerWidth - gx), Math.max(gy, innerHeight - gy)) + 40;
      const stage = document.createElement('div'); stage.className = 'm-stage m-air-iris';
      Object.assign(stage.style, { inset: 'auto', left: gx - R + 'px', top: gy - R + 'px', width: 2 * R + 'px', height: 2 * R + 'px', borderRadius: '50%', willChange: 'transform' });
      document.body.appendChild(stage);
      stage.animate([{ transform: 'scale(0)' }, { transform: 'scale(1)' }], { duration: 950, delay: 420, easing: 'cubic-bezier(.65,0,.25,1)', fill: 'both' });
      // goggle produk lahir dari lensa → berputar & melayang ke tengah
      const W = Math.min(innerWidth * (MOBV ? .86 : .52), 760), H = W * (airPre.naturalWidth ? airPre.naturalHeight / airPre.naturalWidth : .5);
      const end = { left: (innerWidth - W) / 2, top: (innerHeight - H) / 2 - 20, width: W, height: H };
      const sh = document.createElement('i'); sh.className = 'm-fly-sh';
      Object.assign(sh.style, { left: end.left + end.width * .12 + 'px', top: end.top + end.height * .92 + 'px', width: end.width * .76 + 'px', height: end.height * .22 + 'px' });
      document.body.appendChild(sh);
      sh.animate([{ opacity: 0, transform: 'scale(.4)' }, { opacity: 1, transform: 'scale(1)' }], { duration: 600, delay: DUR + 60, easing: EZ, fill: 'both' });
      const src = new URL('assets/' + (p.detailImg || p.img), location.href).href;
      const fly = document.createElement('div'); fly.className = 'm-fly-p';
      Object.assign(fly.style, { left: end.left + 'px', top: end.top + 'px', width: W + 'px', height: H + 'px' });
      const fi = new Image(); fi.src = src; fi.alt = '';
      fly.append(fi); document.body.appendChild(fly);
      const s0 = .16, dx = gx - end.left - W * s0 / 2, dy = gy - end.top - H * s0 / 2;
      fly.animate([
        { transform: `translate(${dx}px,${dy}px) scale(${s0}) perspective(1200px) rotateY(70deg) rotateZ(-12deg)`, opacity: 0 },
        { transform: `translate(${dx}px,${dy}px) scale(${s0 * 1.4}) perspective(1200px) rotateY(55deg) rotateZ(-10deg)`, opacity: 1, offset: .22 },
        { transform: `translate(${dx * .35}px,${dy * .35 - 90}px) scale(.7) perspective(1200px) rotateY(-24deg) rotateZ(4deg)`, opacity: 1, offset: .62 },
        { transform: 'translate(0px,0px) scale(1) perspective(1200px) rotateY(0deg) rotateZ(0deg)', opacity: 1 }],
        { duration: DUR + 150, delay: 330, easing: 'cubic-bezier(.55,0,.2,1)', fill: 'both' });
      try { sessionStorage.setItem('m-prod', JSON.stringify({ src, rect: end, t: Date.now() })); } catch (_) {}
      const nvt = document.createElement('style'); nvt.className = 'm-nvt'; nvt.textContent = '@view-transition{navigation:none}'; document.head.appendChild(nvt);
      document.documentElement.classList.add('m-going');
      setTimeout(() => { location.href = vd.href; }, DUR + 700);
    });
    addEventListener('pageshow', e => {
      if (!e.persisted || !airGoing) return;
      airGoing = false; document.documentElement.classList.toggle('m-going', false);
      $$('.m-stage,.m-fly-p,.m-fly-sh,.m-air-flare,style.m-nvt').forEach(x => x.parentNode.removeChild(x));
      [vd, panel, dot, tag, bg, air.querySelector('.air-glint'), air.querySelector('.air-copy')].forEach(el => el && el.getAnimations().forEach(a => a.cancel()));
    });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
    // keluar dari section → zoom kembali normal
    new IntersectionObserver(es => es.forEach(en => { if (!en.isIntersecting) close(); }), { threshold: .25 }).observe(air);
    void tag;
  }

  // ======================================================================
  // 20. SUTRO — "Liquid collection swap" (WebGL)
  //     Kacamata lama meleleh seperti cairan, terurai jadi serpihan bercahaya
  //     warna lensanya sambil melesat keluar (motion smear + RGB split);
  //     kacamata baru merakit diri dari serpihan cahaya dan meluncur ke tengah.
  //     Hover: lensa beriak seperti cairan mengikuti kursor. Drag/swipe: kaca
  //     "molor" mengikuti tangan. Semua digambar GPU dalam satu kanvas → 60fps.
  //     Saat diam yang tampil <img> asli → slide 1 persis Figma.
  // ======================================================================
  const sutroSec = document.querySelector('.sec.sutro');
  const sg = sutroSec?.querySelector('.sutro-copy img');
  // dua konteks WebGL + kompilasi shader baru disiapkan saat seksi mendekati layar
  // (bukan saat halaman dimuat) → muat awal & intro hero tidak tersendat
  const lazyInit = (el, fn) => { const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); fn(); } }, { rootMargin: '150% 0px 150% 0px' }); io.observe(el); };
  // decode gambar di luar main thread: fetch (dari cache) → Blob → createImageBitmap
  const bmp = (src, o) => (window.createImageBitmap && window.fetch) ? fetch(src).then(r => r.ok ? r.blob() : Promise.reject(r.status)).then(b => createImageBitmap(b, o)) : Promise.reject(0);
  const nextFrame = () => new Promise(r => requestAnimationFrame(() => r()));
  if (sg) lazyInit(sutroSec, () => {
    sutroSec.classList.add('m-sutro');
    const copy = sg.parentElement, side = sutroSec.querySelector('.side'), sideImg = side.querySelector('img');
    const bars = $$('.bars i', sutroSec), arrows = $$('.bars .arrows img', sutroSec);
    const btn = copy.querySelector('.btn');
    const V = [
      // kacamata + palet lensa (gelap, tengah, terang, aksen tepi) untuk lensa di wajah model
      { id: 's1', src: sg.getAttribute('src'), c: [1, .28, .62], pal: null },
      { id: 's2', src: 'assets/48c8b-nr.webp', c: [.25, .75, 1], pal: [[.05, .2, .58], [.2, .66, 1], [.66, 1, 1], [.66, .45, 1]] },
      { id: 's10', src: 'assets/c914d.webp', c: [1, .62, .12], pal: [[.55, .27, .02], [.98, .66, .14], [1, .94, .6], [1, .5, .1]] }
    ];
    const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
    const eio3 = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    const eo4 = t => 1 - Math.pow(1 - t, 4);
    const ei2 = t => t * t;

    // --- teks: tiap kata bisa bergerak (inline-block → posisi tetap sama) ---
    const wrap = el => [...el.childNodes].forEach(c => {
      if (c.nodeType === 3 && c.textContent.trim()) {
        const f = document.createDocumentFragment();
        c.textContent.split(/(\s+)/).forEach(w => { if (!w) return; if (/^\s+$/.test(w)) f.appendChild(document.createTextNode(w)); else { const sp = document.createElement('span'); sp.className = 'm-w'; sp.textContent = w; f.appendChild(sp); } });
        c.replaceWith(f);
      } else if (c.nodeType === 1 && c.tagName !== 'BR') wrap(c);
    });
    const tEls = [...copy.querySelectorAll('h2, p')].map(el => { const cl = el.cloneNode(true); wrap(cl); return { el, orig: el.innerHTML, wrapped: cl.innerHTML }; });
    let tTok = 0;
    // kata-kata turun-naik bergelombang; setelah selesai HTML asli dikembalikan (persis Figma)
    const textSwap = dl => {
      const tok = ++tTok, ps = []; let i = 0;
      tEls.forEach(t => { t.el.innerHTML = t.wrapped; t.el.querySelectorAll('.m-w').forEach(w => ps.push(w.animate([
        { transform: 'translateY(0px)', opacity: 1 },
        { transform: 'translateY(-14px)', opacity: 0, offset: .3, easing: 'steps(1,end)' },
        { transform: 'translateY(16px)', opacity: 0, offset: .31, easing: 'cubic-bezier(.16,1,.3,1)' },
        { transform: 'translateY(0px)', opacity: 1 }
      ], { duration: 1100, delay: dl + Math.min(i++, 40) * 11, easing: 'cubic-bezier(.5,0,.2,1)' }).finished)); });
      Promise.all(ps).then(() => { if (tok === tTok) tEls.forEach(t => { t.el.innerHTML = t.orig; }); }).catch(() => {});
    };

    // --- lensa di wajah model ikut berubah sesuai produk (WebGL) ---
    const NOISE = `float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float fbm(vec2 p){return n(p)*.5+n(p*2.03+3.1)*.3+n(p*4.01+7.7)*.2;}`;
    const VS = 'attribute vec2 p;uniform vec2 uR;varying vec2 vP;void main(){vP=(p*.5+.5)*uR;vP.y=uR.y-vP.y;gl_Position=vec4(p,0,1);}';
    const prog = (g, fsrc, names) => {
      const sh = (ty, src) => { const o = g.createShader(ty); g.shaderSource(o, src); g.compileShader(o); if (!g.getShaderParameter(o, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(o)); return o; };
      const pr = g.createProgram(); g.attachShader(pr, sh(g.VERTEX_SHADER, VS)); g.attachShader(pr, sh(g.FRAGMENT_SHADER, fsrc)); g.linkProgram(pr); g.useProgram(pr);
      const bf = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, bf); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), g.STATIC_DRAW);
      const ap = g.getAttribLocation(pr, 'p'); g.enableVertexAttribArray(ap); g.vertexAttribPointer(ap, 2, g.FLOAT, false, 0, 0);
      const U = {}; names.forEach(k => U[k] = g.getUniformLocation(pr, k)); return U;
    };
    const scv = document.createElement('canvas'); scv.className = 'm-side-cv'; scv.setAttribute('aria-hidden', 'true');
    side.insertBefore(scv, side.querySelector('.mark'));
    const sgl = scv.getContext('webgl', { alpha: false, antialias: false, preserveDrawingBuffer: true });
    const MB = [396, 636, 408, 192], FOC = [600, 735];   // kotak masker lensa & titik fokus (px foto)
    let sdraw = null, sgeo = { w: 1, h: 1 }, sideState = { A: V[0], B: V[0], p: 1, lin: 1, dir: 1, t: 0 };
    if (sgl) try {
      const U = prog(sgl, `precision highp float;
uniform vec2 uR,uI;uniform vec4 uMB;uniform sampler2D uImg,uMask,uMat;uniform float uP,uT,uDir,uKA,uKB,uZ,uFl;uniform vec2 uF;
uniform vec3 uA0,uA1,uA2,uA3,uB0,uB1,uB2,uB3,uC;varying vec2 vP;
${NOISE}
vec3 pal(vec3 c,vec3 p0,vec3 p1,vec3 p2,vec3 p3,float k,vec2 lp){
  // luminansi asli dipertahankan (bagian gelap tetap gelap & bertekstur, pantulan tetap terang)
  float L=pow(smoothstep(0.,.75,dot(c,vec3(.299,.587,.114))),.62);
  vec3 g=L<.5?mix(p0*.22,p1,L*2.):mix(p1,p2,L*2.-1.);
  float ed=smoothstep(.25,.5,abs(lp.x-.42))*.35; g=mix(g,p3*(.2+L*.8),ed*(1.-L*.6));
  return mix(c,g,k);}
void main(){
  float s=max(uR.x/uI.x,uR.y/uI.y); vec2 o=(uR-uI*s)*.5; vec2 f=o+uF*s;
  vec2 px=f+(vP-f)/uZ; vec2 ip=(px-o)/s;
  vec3 c=texture2D(uImg,ip/uI).rgb;
  vec2 lp=(ip-uMB.xy)/uMB.zw; vec2 inb=step(vec2(0.),lp)*step(lp,vec2(1.));
  float m=texture2D(uMask,clamp(lp,0.,1.)).r*inb.x*inb.y;
  float xx=uDir>0.?1.-lp.x:lp.x;
  float d=xx*.72+fbm(lp*vec2(5.,3.)+vec2(0.,uT*.4))*.28;
  float th=uP*1.3-.15, live=step(.001,uP)*step(uP,.999);
  float showB=1.-smoothstep(th-.05,th,d);
  vec2 wob=vec2((fbm(lp*7.+uT)-.5)*.012,0.)*(1.-smoothstep(0.,.12,abs(d-th)))*live*uMB.z;
  vec3 cw=texture2D(uImg,(ip+wob)/uI).rgb;
  vec3 A=pal(cw,uA0,uA1,uA2,uA3,uKA,lp), B=pal(cw,uB0,uB1,uB2,uB3,uKB,lp);
  vec3 lens=mix(A,B,showB);
  float front=(1.-smoothstep(0.,.035,abs(d-th)))*live, halo=(1.-smoothstep(0.,.16,abs(d-th)))*live;
  lens+=uC*(front*1.3+halo*.35)+vec3(front*.5);
  float gp=clamp((uP-.55)/.45,0.,1.); float band=lp.x+lp.y*.35-mix(-.4,1.5,gp);
  lens+=vec3(1.,.97,.9)*exp(-band*band*90.)*sin(3.14159*gp)*.85;
  vec3 col=mix(c,lens,m);
  float v=sin(3.14159*uP)*.32; float r=length((vP-f)/uR);
  col*=1.-v*smoothstep(.15,.85,r);
  if(uFl>.001){
    // colour flash behind the rider (person cut-out) + thin rim light on his outline
    vec2 uv=clamp(ip/uI,0.,1.); float pm=texture2D(uMat,uv).r;
    vec2 lc=vec2(.53,.34)*uI; vec2 dl=(ip-lc)/uI.y; float rr=length(dl);
    vec2 q=ip-normalize(ip-lc+.001)*uI.y*.007; float pq=texture2D(uMat,clamp(q/uI,0.,1.)).r;
    float glow=exp(-rr*rr*7.)*1.15+exp(-rr*rr*1.6)*.4;
    vec3 add=uC*(glow*(1.-pm)+pm*(1.-pq)*1.1)*uFl;
    col=1.-(1.-col)*(1.-clamp(add,0.,1.));
    col=mix(col,col*(.75+uC*.5),(1.-pm)*uFl*.35);}
  gl_FragColor=vec4(col,1.);}`, ['uR', 'uI', 'uMB', 'uImg', 'uMask', 'uMat', 'uP', 'uT', 'uDir', 'uKA', 'uKB', 'uZ', 'uF', 'uFl', 'uA0', 'uA1', 'uA2', 'uA3', 'uB0', 'uB1', 'uB2', 'uB3', 'uC']);
      sgl.uniform1i(U.uImg, 0); sgl.uniform1i(U.uMask, 1); sgl.uniform1i(U.uMat, 2);
      const tex = (unit, src, cb) => { const el = () => { const im = new Image(); im.src = src; return im.decode().then(() => im); };
        bmp(src, { premultiplyAlpha: 'none' }).catch(el).then(im => nextFrame().then(() => im)).then(b => { const im = b.naturalWidth ? b : { naturalWidth: b.width, naturalHeight: b.height, b };
        const tx = sgl.createTexture(); sgl.activeTexture(sgl.TEXTURE0 + unit); sgl.bindTexture(sgl.TEXTURE_2D, tx); sgl.texImage2D(sgl.TEXTURE_2D, 0, sgl.RGBA, sgl.RGBA, sgl.UNSIGNED_BYTE, im.b || im);
        [[sgl.TEXTURE_MIN_FILTER, sgl.LINEAR], [sgl.TEXTURE_MAG_FILTER, sgl.LINEAR], [sgl.TEXTURE_WRAP_S, sgl.CLAMP_TO_EDGE], [sgl.TEXTURE_WRAP_T, sgl.CLAMP_TO_EDGE]].forEach(([k, v]) => sgl.texParameteri(sgl.TEXTURE_2D, k, v));
        cb(im); }).catch(() => {}); };
      let ready = 0, isz = [1280, 1920];
      tex(0, sideImg.getAttribute('src'), im => { isz = [im.naturalWidth, im.naturalHeight]; ready++; });
      tex(1, 'assets/m-lensmask.webp?v=3', () => ready++);
      tex(2, 'assets/m-sutro-matte.webp?v=1', () => ready++);
      const t0 = performance.now(), Z = [0, 0, 0], ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
      sdraw = () => {
        if (ready < 3) return false;
        const { A, B, p, dir } = sideState, pa = A.pal || [Z, Z, Z, Z], pb = B.pal || [Z, Z, Z, Z];
        sgl.uniform2f(U.uR, sgeo.w, sgeo.h); sgl.uniform2f(U.uI, ...isz); { const k = isz[0] / 1280; sgl.uniform4f(U.uMB, ...MB.map(v => v * k)); sgl.uniform2f(U.uF, FOC[0] * k, FOC[1] * k); }   // MB/FOC diukur di foto 1280px → skala ke ukuran foto sebenarnya
        sgl.uniform1f(U.uP, p); sgl.uniform1f(U.uFl, reduce || p >= 1 ? 0 : ss(.26, .44, sideState.lin) * Math.pow(1 - ss(.44, .98, sideState.lin), 1.25)); sgl.uniform1f(U.uT, (performance.now() - t0) / 1000); sgl.uniform1f(U.uDir, dir);
        sgl.uniform1f(U.uKA, A.pal ? 1 : 0); sgl.uniform1f(U.uKB, B.pal ? 1 : 0);
        sgl.uniform1f(U.uZ, 1 + Math.sin(Math.PI * p) * .16);
        ['uA0', 'uA1', 'uA2', 'uA3'].forEach((k, i) => sgl.uniform3f(U[k], ...pa[i])); ['uB0', 'uB1', 'uB2', 'uB3'].forEach((k, i) => sgl.uniform3f(U[k], ...pb[i]));
        sgl.uniform3f(U.uC, ...B.c);
        sgl.drawArrays(sgl.TRIANGLE_STRIP, 0, 4); return true;
      };
    } catch (e) { sdraw = null; }
    const slayout = () => { const w = side.clientWidth, h = side.clientHeight, dpr = Math.min(2, devicePixelRatio || 1); scv.width = Math.round(w * dpr); scv.height = Math.round(h * dpr); sgeo = { w, h }; if (sgl) { sgl.viewport(0, 0, scv.width, scv.height); if (sdraw && sideState.B.pal) sdraw(); } };
    slayout(); addEventListener('resize', slayout);
    let sideTr = false;
    const sideSwap = (from, to, dir) => {
      if (!sdraw) return;
      Object.assign(sideState, { A: from, B: to, p: 0, lin: 0, dir }); sideTr = true;
      if (sdraw()) scv.style.opacity = 1;
    };
    // p 0→1 mengikuti transisi kacamata; slide 1 → kanvas disembunyikan (foto asli persis Figma)
    const sideStep = (p, lin = p) => {
      if (!sideTr) return; sideState.p = p; sideState.lin = lin; if (!sdraw()) return;
      if (p >= 1) { sideTr = false; if (!sideState.B.pal) requestAnimationFrame(() => { if (!sideTr) scv.style.opacity = 0; }); }
    };

    // --- kanvas WebGL ---
    const cv = document.createElement('canvas'); cv.className = 'm-gl-cv'; cv.setAttribute('aria-hidden', 'true');
    copy.appendChild(cv);
    const gl = cv.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: false });
    const PAD_L = 40, PAD_Y = 110, CW = 980;
    let geo = null;
    const layout = () => {
      const w = sg.offsetWidth, h = sg.offsetHeight, l = sg.offsetLeft, t = sg.offsetTop;
      const cw = CW, ch = h + PAD_Y * 2, dpr = Math.min(2, devicePixelRatio || 1);
      Object.assign(cv.style, { left: `${l - PAD_L}px`, top: `${t - PAD_Y}px`, width: `${cw}px`, height: `${ch}px` });
      cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr);
      geo = { w, h, cx: PAD_L + w / 2, cy: PAD_Y + h / 2, cw, ch };
      if (gl) gl.viewport(0, 0, cv.width, cv.height);
    };

    let draw = null;
    if (gl) {
      const vs = 'attribute vec2 p;uniform vec2 uR;varying vec2 vP;void main(){vP=(p*.5+.5)*uR;vP.y=uR.y-vP.y;gl_Position=vec4(p,0,1);}';
      const fs = `precision highp float;
uniform vec2 uR,uC,uS;uniform sampler2D uA,uB;uniform vec4 uLA,uLB;uniform vec3 uCA,uCB,uM;uniform float uT,uDir,uGlow;varying vec2 vP;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float fbm(vec2 p){return n(p)*.5+n(p*2.03+3.1)*.3+n(p*4.01+7.7)*.2;}
vec4 S(sampler2D t,vec2 q){vec2 e=step(vec2(0),q)*step(q,vec2(1));return texture2D(t,q)*e.x*e.y;}
vec4 layer(sampler2D t,vec4 L,vec3 col,float sd){
  if(L.y<=0.) return vec4(0);
  vec2 q=(vP-uC-vec2(L.x,0.))/(uS*L.y)+.5; float a=L.z;
  vec2 dm=vP-uM.xy; float dd=length(dm);
  q+=dm/(dd+1.)*uM.z*.022*exp(-dd*dd/9000.)*sin(dd*.075-uT*5.);
  float f=fbm(q*vec2(4.,2.)+vec2(uT*.35*sd,uT*.1));
  q.x+=(f-.5)*a*.42; q.y+=(fbm(q*vec2(3.,5.)+11.)-.5)*a*.16;
  vec4 m=vec4(0); for(int i=0;i<6;i++){float k=float(i)/5.; m+=S(t,q+vec2(k*sd*a*.11,0.));} m/=6.;
  float s=a*.022+uM.z*.004;
  vec4 c0=mix(S(t,q),m,clamp(a*1.6,0.,1.)); vec4 r=S(t,q+vec2(s,0.)); vec4 b=S(t,q-vec2(s,0.));
  vec4 o=vec4(r.r,c0.g,b.b,max(c0.a,max(r.a,b.a)));
  float xx=uDir>0.?1.-q.x:q.x;
  float d=fbm(q*vec2(14.,7.)+vec2(0.,uT*.25))*.42+xx*.58; float th=L.w*1.25-.2;
  float vis=smoothstep(th,th+.05,d);
  float live=step(.002,L.w)*step(L.w,.998); float dd2=abs(d-th-.025);
  float edge=(1.-smoothstep(0.,.022,dd2))*live; float soft=(1.-smoothstep(0.,.11,dd2))*live;
  o*=vis; float ga=max(c0.a,m.a);
  o.rgb+=(col*(edge*1.5+soft*.55)+vec3(edge*.35))*ga; o.a=max(o.a,(edge*.9+soft*.35)*ga);
  return o;}
void main(){
  vec4 A=layer(uA,uLA,uCA,-uDir); vec4 B=layer(uB,uLB,uCB,uDir);
  vec4 o=B+A*(1.-B.a);
  vec2 g=(vP-uC-vec2(uLB.x*.6,0.))/(uS*vec2(.75,.9)); float gl=exp(-dot(g,g)*1.6)*uGlow;
  vec3 gc=mix(uCA,uCB,clamp(uGlow*1.5,0.,1.));
  o+=vec4(gc*gl*.55,gl*.45)*(1.-o.a);
  gl_FragColor=o;}`;
      const sh = (ty, src) => { const s = gl.createShader(ty); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
      try {
        const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(pr); gl.useProgram(pr);
        const bf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
        const ap = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(ap); gl.vertexAttribPointer(ap, 2, gl.FLOAT, false, 0, 0);
        const U = {}; ['uR', 'uC', 'uS', 'uA', 'uB', 'uLA', 'uLB', 'uCA', 'uCB', 'uM', 'uT', 'uDir', 'uGlow'].forEach(k => U[k] = gl.getUniformLocation(pr, k));
        gl.uniform1i(U.uA, 0); gl.uniform1i(U.uB, 1);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
        const blank = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, blank); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
        // tiap kacamata: decode + perkecil di luar main thread, lalu diunggah satu per frame
        let vq = Promise.resolve();
        V.forEach(v => {
          v.tex = blank;
          const el = () => { const im = new Image(); im.src = v.src; return im.decode().then(() => im); };
          const pre = bmp(v.src).then(b => { const k = Math.min(1024 / b.width, 512 / b.height); return createImageBitmap(b, { resizeWidth: Math.round(b.width * k), resizeHeight: Math.round(b.height * k), resizeQuality: 'high' }); }).catch(el);
          vq = vq.then(() => pre).then(im => nextFrame().then(() => im)).then(im => {
            const nw = im.naturalWidth || im.width, nh = im.naturalHeight || im.height;
            const c2 = document.createElement('canvas'); c2.width = 1024; c2.height = 512; const k = Math.min(1024 / nw, 512 / nh), dw = nw * k, dh = nh * k; c2.getContext('2d').drawImage(im, (1024 - dw) / 2, (512 - dh) / 2, dw, dh);
            const tx = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tx); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c2);
            gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
            v.tex = tx;
          }).catch(() => {});
        });
        const t0 = performance.now();
        draw = st => {
          gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
          gl.uniform2f(U.uR, geo.cw, geo.ch); gl.uniform2f(U.uC, geo.cx, geo.cy); gl.uniform2f(U.uS, geo.w, geo.h);
          gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, st.A ? st.A.tex : blank);
          gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, st.B ? st.B.tex : blank);
          gl.uniform4f(U.uLA, st.ax, st.A ? st.as : 0, st.aa, st.ad); gl.uniform4f(U.uLB, st.bx, st.B ? st.bs : 0, st.ba, st.bd);
          const ca = (st.A || st.B || V[0]).c, cb = (st.B || st.A || V[0]).c;
          gl.uniform3f(U.uCA, ...ca); gl.uniform3f(U.uCB, ...cb);
          gl.uniform3f(U.uM, st.mx, st.my, st.mz); gl.uniform1f(U.uT, (performance.now() - t0) / 1000);
          gl.uniform1f(U.uDir, st.dir); gl.uniform1f(U.uGlow, st.glow);
          gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        };
      } catch (e) { draw = null; }
    }
    layout(); addEventListener('resize', layout);

    // --- state & loop ---
    let cur = 0, seen = false, raf = 0, tr = null, live = false;
    const st = { A: V[0], B: null, ax: 0, as: 1, aa: 0, ad: 0, bx: 0, bs: 1, ba: 0, bd: 1, mx: -999, my: -999, mz: 0, tmz: 0, dir: 1, glow: 0 };
    const show = on => { if (on === live) return; live = on; cv.style.opacity = on ? 1 : 0; sg.style.opacity = on ? 0 : ''; };
    const finish = () => { tr = null; st.A = st.B; st.B = null; Object.assign(st, { ax: 0, as: 1, aa: 0, ad: 0, glow: 0 }); };
    const tick = now => {
      raf = 0;
      if (tr) {
        const p = clamp((now - tr.t0) / tr.dur), d = tr.dir;
        const pa = clamp(p / .58), pb = clamp((p - .2) / .8);
        st.ax = tr.x0 + (-d * 260 - tr.x0) * eio3(pa); st.as = 1 - .14 * eio3(pa); st.aa = clamp(tr.a0 + ei2(pa) * 1.2, 0, 1); st.ad = ei2(pa) * 1.05;
        const e = eo4(pb); st.bx = d * 300 * (1 - e); st.bs = .86 + .14 * e; st.ba = Math.pow(1 - pb, 2.2); st.bd = clamp(1 - pb * 1.45);
        st.glow = Math.sin(Math.PI * clamp(p * 1.15)) * .95;
        sideStep(eio3(clamp((p - .04) / .9)), clamp((p - .04) / .9));
        if (p >= 1) finish();
      }
      st.mz += (st.tmz - st.mz) * .08;
      if (draw) draw(st);
      if (tr || drag.on || st.tmz > 0 || st.mz > .003 || st.aa > .002 || Math.abs(st.ax) > .4) raf = requestAnimationFrame(tick);
      else { st.mz = 0; show(false); }
    };
    const kick = () => { show(true); if (!raf) raf = requestAnimationFrame(tick); };

    // fallback tanpa WebGL: geser + fade (transform/opacity)
    const fallback = (from, to, dir) => new Promise(r => {
      sg.animate([{ transform: 'translateX(0px) scale(1)', opacity: 1 }, { transform: `translateX(${-dir * 120}px) scale(.9)`, opacity: 0 }], { duration: 420, easing: 'cubic-bezier(.7,0,.8,.3)' })
        .finished.then(() => { sg.src = to.src; return sg.animate([{ transform: `translateX(${dir * 160}px) scale(.9)`, opacity: 0 }, { transform: 'translateX(0px) scale(1)', opacity: 1 }], { duration: 900, easing: 'cubic-bezier(.16,1,.3,1)' }).finished; }).then(r, r);
    });

    const go = (dir, x0 = 0, a0 = 0, from = V[cur]) => {
      if (tr) { from = st.B; finish(); }   // transisi sebelumnya langsung dianggap selesai
      cur = (cur + dir + V.length) % V.length; const to = V[cur];
      setBar(cur); btn.href = `detail.html?id=${to.id}`;
      if (sideTr) sideStep(1);
      textSwap(from ? 120 : 0); if (from) sideSwap(from, to, dir);
      if (!draw) { if (from) fallback(from, to, dir); return; }
      sg.src = to.src;
      st.A = from; st.B = to; st.dir = dir; st.bd = 1;
      tr = { t0: performance.now(), dur: from ? 1650 : 1500, dir, x0, a0 };
      kick();
    };

    // bar desain = progress autoplay
    const setBar = n => { bars.forEach((b, j) => { b.classList.toggle('on', j < n); b.classList.remove('m-run'); }); void bars[n].offsetWidth; bars[n].classList.add('m-run'); };
    bars.forEach((b, j) => b.addEventListener('animationend', e => { if (e.animationName === 'barfill' && j === cur && seen) go(1); }));
    setBar(0);
    new IntersectionObserver(([e]) => {
      sutroSec.classList.toggle('m-pause', !e.isIntersecting);
      if (e.isIntersecting && !seen) { seen = true; cur = V.length - 1; go(1, 0, 0, null); }
    }, { threshold: .45 }).observe(sutroSec);
    copy.addEventListener('pointerenter', () => sutroSec.classList.add('m-hold'));
    copy.addEventListener('pointerleave', () => sutroSec.classList.remove('m-hold'));

    arrows.forEach((a, k) => {
      const d = k ? 1 : -1;
      a.setAttribute('role', 'button'); a.setAttribute('tabindex', '0'); a.setAttribute('aria-label', d > 0 ? 'Kacamata berikutnya' : 'Kacamata sebelumnya');
      a.addEventListener('click', () => go(d));
      a.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(d); } });
    });

    // hover: riak cairan di lensa mengikuti kursor
    const pos = e => { const r = cv.getBoundingClientRect(); st.mx = e.clientX - r.left; st.my = e.clientY - r.top; };
    sg.addEventListener('pointerenter', e => { if (!draw || !matchMedia('(pointer:fine)').matches) return; pos(e); st.tmz = 1; kick(); });
    sg.addEventListener('pointermove', e => { if (draw) pos(e); });
    sg.addEventListener('pointerleave', e => { if (e.pointerType !== 'touch') st.tmz = 0; });
    // layar sentuh: riak muncul di titik sentuhan & mengikuti jari, memudar setelah dilepas
    let rt = 0;
    sg.addEventListener('pointerdown', e => { if (!draw || e.pointerType === 'mouse') return; clearTimeout(rt); pos(e); st.tmz = 1; kick(); });
    ['pointerup', 'pointercancel'].forEach(n => sg.addEventListener(n, e => { if (e.pointerType === 'mouse') return; clearTimeout(rt); rt = setTimeout(() => { st.tmz = 0; }, 700); }));

    // drag / swipe: kaca molor mengikuti tangan, lepas → lanjut ke berikutnya
    const drag = { on: false, sx: 0, dx: 0, lx: 0, lt: 0, v: 0 };
    sg.draggable = false; sg.classList.add('m-drag');
    sg.addEventListener('pointerdown', e => {
      if (!draw || tr) return; drag.on = true; drag.sx = drag.lx = e.clientX; drag.lt = e.timeStamp; drag.dx = drag.v = 0;
      sg.setPointerCapture(e.pointerId); sutroSec.classList.add('m-hold'); kick();
    });
    sg.addEventListener('pointermove', e => {
      if (!drag.on) return; drag.dx = (e.clientX - drag.sx) * .8;
      drag.v = (e.clientX - drag.lx) / Math.max(8, e.timeStamp - drag.lt); drag.lx = e.clientX; drag.lt = e.timeStamp;
      st.ax = drag.dx; st.aa = clamp(Math.abs(drag.dx) / 520 + Math.abs(drag.v) * .12, 0, .75); st.dir = drag.dx < 0 ? 1 : -1;
    });
    const up = () => {
      if (!drag.on) return; drag.on = false; sutroSec.classList.remove('m-hold');
      if (Math.abs(drag.dx) > 70 || Math.abs(drag.v) > .9) go(drag.dx < 0 ? 1 : -1, drag.dx, st.aa);
      else { const x0 = st.ax, a0 = st.aa, t0 = performance.now(); const back = now => { const p = clamp((now - t0) / 650), e = 1 - Math.pow(1 - p, 3) * Math.cos(p * 4.5); st.ax = x0 * (1 - e); st.aa = a0 * (1 - p); if (p < 1 && !drag.on) requestAnimationFrame(back); }; requestAnimationFrame(back); }
    };
    sg.addEventListener('pointerup', up); sg.addEventListener('pointercancel', up);

    // "Shop Now" → Detail: "Prizm Shift".
    // Tombol ditekan, teks runtuh per kata, foto model menyelam; kacamata terangkat lalu
    // berputar 360° ke tengah sementara gelombang warna lensa produk (Prizm) meledak dari
    // kacamata dan menyapu layar jadi studio putih; kilatan cahaya, lalu mendarat di
    // foto utama halaman Detail (disambung bagian 18b). Hanya transform & opacity.
    let sGoing = false;
    btn.addEventListener('click', e => {
      if (sGoing || e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault(); sGoing = true;
      if (tr) finish();
      sutroSec.classList.add('m-hold'); bars.forEach(b => b.classList.remove('m-run'));
      const MOB = matchMedia('(max-width:767px)').matches, EZ = 'cubic-bezier(.76,0,.18,1)', DUR = 1250, v = V[cur];
      const rgb = (c, k = 1, w = 0) => `rgb(${c.map(x => Math.round((x * k * (1 - w) + w) * 255)).join(',')})`;
      // 1) tombol menekan lalu pudar
      btn.animate([{ transform: 'scale(1)' }, { transform: 'scale(.93)', offset: .35 }, { transform: 'scale(1)' }], { duration: 420, easing: 'cubic-bezier(.3,1.4,.5,1)' });
      btn.animate([{ opacity: 1 }, { opacity: 1, offset: .5 }, { opacity: 0 }], { duration: 640, easing: 'ease-in', fill: 'forwards' });
      // 2) kata-kata runtuh bergelombang
      tTok++; tEls.forEach(t => { t.el.innerHTML = t.wrapped; });
      $$('.m-w', copy).forEach((w, i) => w.animate([{ transform: 'translateY(0px) rotate(0deg)', opacity: 1 }, { transform: `translateY(${34 + (i % 3) * 8}px) rotate(${(i % 2 ? 1 : -1) * 6}deg)`, opacity: 0 }],
        { duration: 520, delay: 40 + Math.min(i, 36) * 9, easing: 'cubic-bezier(.55,0,.8,.3)', fill: 'forwards' }));
      $$('.bars', sutroSec).forEach(b => b.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: 'forwards' }));
      // 3) foto model menyelam & meredup
      [sideImg, side.querySelector('.m-side-cv')].forEach(el => { if (!el) return; const o0 = +getComputedStyle(el).opacity;
        el.animate([{ transform: 'scale(1)', opacity: o0 }, { transform: 'scale(1.22)', opacity: o0 * .35 }], { duration: DUR, easing: EZ, fill: 'forwards' }); });
      // 4) kacamata terbang
      const r = sg.getBoundingClientRect();
      const W = Math.min(innerWidth * (MOB ? .86 : .52), 760), H = W * r.height / r.width;
      const end = { left: (innerWidth - W) / 2, top: (innerHeight - H) / 2 - 20, width: W, height: H };
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      // gelombang Prizm: warna lensa → warna lensa terang → studio putih
      const R = Math.hypot(Math.max(cx, innerWidth - cx), Math.max(cy, innerHeight - cy)) + 40;
      [[rgb(v.c, .55), 0], [rgb(v.c, 1, .15), 120], ['#f6f6f6', 250]].forEach(([col, dl], i) => {
        const w = document.createElement('div'); w.className = 'm-stage m-prizm';
        Object.assign(w.style, { inset: 'auto', left: cx - R + 'px', top: cy - R + 'px', width: 2 * R + 'px', height: 2 * R + 'px', borderRadius: '50%', background: col, zIndex: 9995 + i, willChange: 'transform' });
        document.body.appendChild(w);
        w.animate([{ transform: 'scale(0)' }, { transform: 'scale(1)' }], { duration: 900, delay: 260 + dl, easing: 'cubic-bezier(.6,0,.2,1)', fill: 'both' });
      });
      const streak = document.createElement('div'); streak.className = 'm-stage m-prizm'; streak.style.background = 'transparent'; streak.style.zIndex = 9998;
      streak.innerHTML = '<i class="m-stage-streak"></i>'; document.body.appendChild(streak);
      const sk = streak.firstChild; sk.style.top = end.top + end.height * .42 + 'px';
      sk.animate([{ opacity: 0, transform: 'scaleX(0)' }, { opacity: 1, transform: 'scaleX(1)', offset: .35 }, { opacity: 0, transform: 'scaleX(1.2)' }],
        { duration: 560, delay: DUR - 220, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'both' });
      const sh = document.createElement('i'); sh.className = 'm-fly-sh';
      Object.assign(sh.style, { left: end.left + end.width * .12 + 'px', top: end.top + end.height * .92 + 'px', width: end.width * .76 + 'px', height: end.height * .22 + 'px' });
      document.body.appendChild(sh);
      sh.animate([{ opacity: 0, transform: 'scale(.4)' }, { opacity: 0, offset: .55 }, { opacity: 1, transform: 'scale(1)' }], { duration: DUR, delay: 80, easing: EZ, fill: 'both' });
      const fly = document.createElement('div'); fly.className = 'm-fly-p';
      Object.assign(fly.style, { left: end.left + 'px', top: end.top + 'px', width: W + 'px', height: H + 'px' });
      const fi = new Image(); fi.src = new URL(v.src, location.href).href; fi.alt = '';
      const fg = document.createElement('i'); fg.className = 'm-glint';
      fg.style.webkitMaskImage = fg.style.maskImage = `url("${fi.src}")`;
      fly.append(fi, fg); document.body.appendChild(fly);
      sg.style.visibility = 'hidden'; cv.style.visibility = 'hidden';
      const sx = r.width / W, dx = r.left - end.left, dy = r.top - end.top;
      const T = (x, y, s, ry, rz) => `translate(${x}px,${y}px) scale(${s}) perspective(1200px) rotateY(${ry}deg) rotateZ(${rz}deg)`;
      fly.animate([
        { transform: T(dx, dy, sx, 0, 0) },
        { transform: T(dx, dy + 12, sx * .94, 0, 0), offset: .12 },
        { transform: T(dx, dy - 40, sx * 1.08, -20, -4), offset: .3 },
        { transform: T(dx * .35, dy * .35 - 60, (sx + 1) * .55, -250, 3), offset: .7 },
        { transform: T(0, 0, 1, -360, 0) }],
        { duration: DUR, delay: 80, easing: 'cubic-bezier(.55,0,.2,1)', fill: 'both' });
      setTimeout(() => fg.classList.add('m-sweep'), DUR - 200);
      try { sessionStorage.setItem('m-prod', JSON.stringify({ src: fi.src, rect: end, t: Date.now() })); } catch (_) {}
      const nvt = document.createElement('style'); nvt.className = 'm-nvt'; nvt.textContent = '@view-transition{navigation:none}'; document.head.appendChild(nvt);
      document.documentElement.classList.add('m-going');
      setTimeout(() => { location.href = btn.href; }, DUR + 420);
    });
    addEventListener('pageshow', e => {
      if (!e.persisted || !sGoing) return;
      sGoing = false; document.documentElement.classList.toggle('m-going', false); sutroSec.classList.remove('m-hold');
      $$('.m-prizm,.m-fly-p,.m-fly-sh,style.m-nvt').forEach(x => x.remove());
      [btn, sideImg, side.querySelector('.m-side-cv'), ...$$('.bars', sutroSec)].forEach(el => el && el.getAnimations().forEach(a => a.cancel()));
      tEls.forEach(t => { t.el.innerHTML = t.orig; }); sg.style.visibility = cv.style.visibility = ''; setBar(cur);
    });
  });
  // ======================================================================
  // 21. HERO — "Hero hidup" + INTRO sinematik (semirip jjettas.com)
  //     Loader: logo terisi putih dari bawah + persen unduhan nyata. Sapuan
  //     miring membuka video main salju berkacamata ber-grade biru berkabut +
  //     garis cahaya terowongan → warna bergeser hangat → cut ke klip aksi →
  //     glitch tarikan piksel → ternyata itu pantulan di lensa model hero →
  //     kamera mundur halus
  //     (zoom logaritmik + mipmap) sampai komposisi foto hero Figma.
  //     Sesudahnya hero tetap hidup: lensa memutar video (loop), di belakang
  //     model huruf raksasa "KATO / LUNAR" bergeser pelan + cahaya mengalir +
  //     bayangan model + parallax mouse. Model dipisah dengan mask orang.
  // ======================================================================
  const heroI = document.querySelector('.sec.hero:not(.banner)');
  const heroBase = heroI && heroI.querySelector('.bg');
  const LMB = [1700, 570, 680, 460];   // kotak mask lensa di foto 74029 (px gambar asli; foto dicerminkan → kacamata di kanan)
  // mobile: foto hero di-crop rata kiri (object-position:0 0, lihat m/home.css) → kanvas WebGL ikut
  const HMOB = matchMedia('(max-width:767px)').matches, HPX = HMOB ? .8 : .5, HOX = `*vec2(${HPX},.5)`;   // mobile: crop 80% (= object-position di m/home.css) → kacamata utuh di kanan
  const LS = 4.37;                     // m-reel.mp4: 0–4.37 dtk pembuka (main salju berkacamata, Pexels), sisanya klip aksi (di-loop di lensa)
  const CUTS = [4.367, 5.833];
  // hero backdrop option: ?hero=b (light through glass, default) / ?hero=a (rays + dust); remembered for the session
  const HFX = (() => { try { const m = location.search.match(/[?&]hero=([ab])/); if (m) sessionStorage.setItem('m-hero', m[1]); return sessionStorage.getItem('m-hero') || 'b'; } catch (_) { return 'b'; } })();
  const HERO_GLSL = `${HFX === 'b' ? '\n#define FX_B' : ''}
uniform sampler2D uV,uV2,uPh,uMk,uPm,uTx;uniform vec2 uI,uMs;uniform vec4 uMB;uniform float uClk,uLive,uXf;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return n2(p)*.55+n2(p*2.1+3.1)*.28+n2(p*4.3+7.7)*.17;}
vec2 lensUV(vec2 lp){
  vec2 p=(lp-vec2(.52,.47))*vec2(680.,460.); float a=-.2; p=mat2(cos(a),sin(a),-sin(a),cos(a))*p;
  p/=vec2(780.,439.); p*=1.-.22*dot(p,p); return clamp(p+.5,.002,.998);}
vec3 lensCol(vec3 ph,vec3 v,vec2 lp,float t){
  float l=dot(v,vec3(.299,.587,.114));
  vec3 g=mix(vec3(.13,.02,.09),vec3(.92,.16,.2),smoothstep(.03,.5,l)); g=mix(g,vec3(1.,.74,.38),smoothstep(.5,.95,l));
  vec3 vc=mix(g,v*vec3(1.2,.82,.72),.42);
  float e=smoothstep(0.,.3,lp.x)*smoothstep(1.,.78,lp.x)*smoothstep(0.,.28,lp.y)*smoothstep(1.,.7,lp.y);
  vec3 c=mix(ph*.55,vc,.5+.42*e);
  c+=max(ph-.6,0.)*1.3;
  float s=lp.x+lp.y*.55-fract(t*.11)*3.4+.7; c+=vec3(1.,.86,.74)*exp(-s*s*60.)*.22;
  return c;}
uniform vec4 uTW;uniform vec2 uTF;uniform float uTZ;
float txt(vec2 ip,float t){
  vec2 p=uTF+(ip-uTF)*uTZ+uMs*vec2(26.,16.); float a=0.,H=800.;
  float y=(p.y-20.)/H; if(y>0.&&y<1.) a=max(a,texture2D(uTx,vec2(fract((p.x+t*34.)/(H*uTW.z))*uTW.x,y*.5)).r);
  y=(p.y-850.)/H; if(y>0.&&y<1.) a=max(a,texture2D(uTx,vec2(fract((p.x-t*34.)/(H*uTW.w)+.37)*uTW.y,.5+y*.5)).r);
  return a;}
// backdrop life (behind the model only): warm studio light rays from the top right + drifting bokeh dust at 3 depths
#ifdef FX_B
// option B: light refracted through glass — slow caustic patterns with a faint chromatic edge + a breathing backlight behind the head
float caus(vec2 p,float t){
  vec2 w=p;
  for(int n=0;n<3;n++){ float fn=float(n); w+=vec2(sin(w.y*1.3+t*.9+fn*1.7),cos(w.x*1.1-t*.7+fn*2.3))*.55; }
  float v=abs(sin(w.x*1.6)*cos(w.y*1.4));
  return pow(1.-smoothstep(0.,.22,v),2.2);}
vec3 heroLife(vec2 q,float t){
  vec2 p=q*2.6+uMs*vec2(.12,.08); float tt=t*.35+23.;
  vec3 k=vec3(caus(p+vec2(.025,0.),tt),caus(p,tt),caus(p-vec2(.025,0.),tt));
  float fade=smoothstep(1.15,.25,q.y)*(.55+.45*smoothstep(.0,.9,fbm(q*1.2+vec2(t*.02,0.))));   // strongest in the open upper backdrop, gone near the text
  vec3 col=k*vec3(1.,.86,.66)*fade*.22;
  vec2 hd=(q-vec2(.86,.34))*vec2(.8,1.); float halo=exp(-dot(hd,hd)*3.2)*(.75+.25*sin(t*.7));
  return col+vec3(1.,.78,.5)*halo*.12;}
#else
vec3 heroLife(vec2 q,float t){
  vec2 d=q-vec2(1.62,-.28); float ang=atan(d.y,d.x), r=length(d);
  float ry=n2(vec2(ang*24.,t*.16))*.6+n2(vec2(ang*57.+3.,-t*.21))*.4;
  ry=smoothstep(.5,.95,ry)*exp(-r*.6)*(.75+.25*sin(t*.4));
  vec3 col=vec3(1.,.8,.56)*ry*.2;
  float du=0.;
  for(int L=0;L<3;L++){
    float fl=float(L), sc=16.-fl*5.;
    vec2 p=q*sc+uMs*(2.+fl*4.)+vec2(t*(.03+.02*fl),-t*(.1+.06*fl)), id=floor(p), fp=fract(p)-.5;
    float rn=h(id+fl*17.3), rad=.05+.06*fl+.03*h(id+5.);
    float dd=length(fp-(vec2(h(id+3.1),h(id+7.7))-.5)*.6);
    float tw=.55+.45*sin(t*(.5+rn)+rn*40.);
    du+=smoothstep(rad,rad*(.35-.25*fl/2.),dd)*step(.62,rn)*tw*(.5-fl*.12);
  }
  return col+vec3(1.,.9,.76)*du*.3;}
#endif
vec3 heroCol(vec2 ip,vec3 ph,vec4 ov){
  vec3 c=ph; float t=uClk;
  if(uLive>.001){
    float pm=texture2D(uPm,clamp(ip/uI,0.,1.)).r;
    float a0=0., a1=0., a2=0.;   // huruf latar "KATO / LUNAR" dihapus
    vec3 bg=ph*(1.-.12*a0)+vec3(1.,.9,.8)*clamp(a0-a1,0.,1.)*.07-vec3(.05)*clamp(a0-a2,0.,1.);
    float sh=texture2D(uPm,clamp((ip-vec2(-70.,26.)-uMs*vec2(14.,8.))/uI,0.,1.)).r; bg*=1.-.16*sh*a0-.05*sh;
    vec2 q=ip/uI.y; float f=fbm(q*1.4+vec2(t*.05,-t*.032));
    bg*=1.+(f-.5)*.18;
    float d=dot(q-vec2(fract(t*.04)*3.4-1.,0.),normalize(vec2(1.,.38))); bg+=vec3(1.,.8,.58)*exp(-d*d*16.)*.08;
    bg=mix(bg,bg*vec3(1.12,.9,.78),smoothstep(.42,.72,fbm(q*.9+vec2(-t*.03,t*.021)))*.4);   // slow warm colour drift
    bg+=heroLife(q,t);
    c=mix(ph,bg,(1.-pm)*uLive);
  }
  vec2 lp=(ip-uMB.xy)/uMB.zw; vec2 ee=step(vec2(0.),lp)*step(lp,vec2(1.));
  float m=texture2D(uMk,clamp(lp,0.,1.)).r*ee.x*ee.y;
  vec2 lq=vec2(1.-lp.x,lp.y);   // foto dicerminkan: koordinat lensa asli (video tetap tidak terbalik)
  if(m>0.){ vec2 vu=lensUV(clamp(lq,0.,1.)); vu.x=1.-vu.x; vec3 L=ov.a<.999?lensCol(ph,mix(texture2D(uV2,vu).rgb,texture2D(uV,vu).rgb,uXf),lq,t):ov.rgb; c=mix(c,mix(L,ov.rgb,ov.a),m); }
  return c;}`;
  const glProg = (gl, vs, fs, names) => {
    const sh = (ty, src) => { const s = gl.createShader(ty); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
    const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(pr); gl.useProgram(pr);
    const bf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const ap = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(ap); gl.vertexAttribPointer(ap, 2, gl.FLOAT, false, 0, 0);
    const U = {}; names.split(' ').forEach(k => U[k] = gl.getUniformLocation(pr, k)); return U;
  };
  const glCtx = cv => { const o = { alpha: true, premultipliedAlpha: true, antialias: false }; const g2 = cv.getContext('webgl2', o); return g2 ? [g2, true] : [cv.getContext('webgl', o), false]; };
  const glTex = (gl, src, mip) => {
    const tx = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tx);
    [[gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(([k, v]) => gl.texParameteri(gl.TEXTURE_2D, k, v));
    if (src) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([20, 17, 31, 255]));
    if (mip) gl.generateMipmap(gl.TEXTURE_2D);
    return tx;
  };
  const imgLoad = src => new Promise(r => { const im = new Image(); im.src = src; im.decode().then(() => r(im)).catch(() => r(null)); });
  // huruf latar raksasa dihapus → tekstur teks hanya 1×1 (shader tetap sama, tanpa unggah 4096 px)
  const TW = [1, 1, 8, 8];
  const textCanvas = () => { const c = document.createElement('canvas'); c.width = c.height = 1; return c; };
  // sumber tekstur bersama (dipakai kanvas hero & kanvas intro)
  const HERO_SRC = heroBase ? Promise.all([
    heroBase.decode ? heroBase.decode().then(() => heroBase, () => imgLoad(heroBase.src)) : imgLoad(heroBase.src),
    imgLoad('assets/m-heromask.webp?v=2'), imgLoad('assets/m-heroperson.webp?v=2'),
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(textCanvas)
  ]).then(r => {
    if (!r.every(Boolean)) return null;
    // siapkan ImageBitmap di luar main thread → unggah tekstur jauh lebih cepat (tanpa tersendat)
    if (!window.createImageBitmap || !window.fetch) return r;
    const srcs = [heroBase.currentSrc || heroBase.src, 'assets/m-heromask.webp?v=2', 'assets/m-heroperson.webp?v=2'];
    return Promise.all([...srcs.map((u, i) => fetch(u).then(x => x.blob()).then(b => createImageBitmap(b, { premultiplyAlpha: 'none' })).catch(() => r[i])), r[3]]).then(b => { r.bm = b; return r; });
  }) : Promise.resolve(null);
  // unggah 4 tekstur besar satu per frame (bukan sekaligus) → tidak ada frame panjang saat hero mulai
  const heroTex = (gl, mip, r) => new Promise(done => {
    const src = r.bm || r, jobs = [[1, src[0], mip], [2, src[1]], [3, src[2]], [4, src[3]]];
    const step = () => { const [u, im, m] = jobs.shift(); gl.activeTexture(gl.TEXTURE0 + u); glTex(gl, im, m); gl.activeTexture(gl.TEXTURE0); if (jobs.length) requestAnimationFrame(step); else done(); };
    step();
  });
  const heroUnits = (gl, U) => { gl.uniform1i(U.uV, 0); gl.uniform1i(U.uPh, 1); gl.uniform1i(U.uMk, 2); gl.uniform1i(U.uPm, 3); gl.uniform1i(U.uTx, 4); gl.uniform1i(U.uV2, 5); gl.uniform1f(U.uXf, 1); };
  const HU = 'uV uV2 uPh uMk uPm uTx uI uMs uMB uClk uLive uXf uTW uTF uTZ';
  // scene cuts in m-reel.mp4 (s); in the lens each cut dissolves from the last frame of the old clip
  const REEL_CUTS = [4.367, 5.833, 8, 9.967, 11.933], XF = 450;
  // parallax mouse (dihaluskan), dipakai bersama
  const MS = { x: 0, y: 0, tx: 0, ty: 0, step() { this.x += (this.tx - this.x) * .06; this.y += (this.ty - this.y) * .06; } };
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { MS.tx = e.clientX / innerWidth * 2 - 1; MS.ty = e.clientY / innerHeight * 2 - 1; } }, { passive: true });

  // ---------- 21a. Hero hidup: kanvas di atas foto hero ----------
  const LL = heroBase ? (() => {
    const vid = document.createElement('video');
    vid.muted = true; vid.playsInline = true; vid.preload = 'auto'; vid.setAttribute('muted', ''); vid.setAttribute('playsinline', '');
    // diunduh utuh jadi blob → selalu bisa di-seek (loop ke klip aksi) & progres unduhan nyata untuk loader
    const api0 = { progress: 0 };
    const SRC = 'assets/m-reel.mp4';
    const setSrc = u => { vid.src = u; vid.load(); };
    fetch(SRC).then(async res => {
      if (!res.ok || !res.body) throw 0;
      const n = +res.headers.get('content-length') || 2.2e6, rd = res.body.getReader(), parts = []; let got = 0;
      for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); got += value.length; api0.progress = Math.min(1, got / n); }
      api0.progress = 1; setSrc(URL.createObjectURL(new Blob(parts, { type: 'video/mp4' })));
    }).catch(() => { api0.progress = 1; setSrc(SRC); });
    let vT = 0, vN = 0; const onVF = (n, md) => { vT = md.mediaTime; vN++; vid.requestVideoFrameCallback(onVF); };
    if (vid.requestVideoFrameCallback) vid.requestVideoFrameCallback(onVF);
    const ready = new Promise(r => {
      if (vid.readyState >= 4) r(true);
      vid.addEventListener('canplaythrough', () => r(true), { once: true }); vid.addEventListener('error', () => r(false), { once: true });
      setTimeout(() => r(vid.readyState >= 3), 12000);
    });
    vid.addEventListener('ended', () => { vid.currentTime = LS; vid.play().catch(() => {}); });
    const api = { vid, ready, prog: () => api0.progress, vtime: () => vid.requestVideoFrameCallback ? vT : vid.currentTime, start() {}, feed() {} };

    const cv = document.createElement('canvas'); cv.className = 'm-lens-cv'; heroBase.after(cv);
    const [gl, gl2] = glCtx(cv);
    let U;
    try {
      U = glProg(gl, 'attribute vec2 p;varying vec2 vU;void main(){vU=p*.5+.5;vU.y=1.-vU.y;gl_Position=vec4(p,0,1);}',
        `precision highp float;uniform vec2 uBS;varying vec2 vU;${HERO_GLSL}
void main(){vec2 bp=vU*uBS;float s=max(uBS.x/uI.x,uBS.y/uI.y);vec2 ip=(bp-(uBS-uI*s)${HOX})/s;
gl_FragColor=vec4(heroCol(ip,texture2D(uPh,ip/uI).rgb,vec4(0.)),1.);}`, HU + ' uBS');
    } catch (e) { cv.remove(); return api; }
    heroUnits(gl, U);
    gl.activeTexture(gl.TEXTURE0); let vtx = glTex(gl); gl.activeTexture(gl.TEXTURE5); let vHeld = glTex(gl); gl.activeTexture(gl.TEXTURE0);
    let xf0 = -1e9;
    // upload the current video frame; at a scene cut keep the previous frame as 'held' and dissolve from it
    const feed = () => {
      if (vid.readyState < 2 || vid.currentTime === lastVT || (vid.requestVideoFrameCallback && vN === lastVN)) return;
      lastVN = vN; const t = vid.currentTime;
      if (lastVT >= 0 && (t < lastVT - .05 || REEL_CUTS.some(c => lastVT < c - .02 && t >= c - .02))) { [vtx, vHeld] = [vHeld, vtx]; xf0 = performance.now(); }
      lastVT = t; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, vtx); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, vid);
    };
    let IW = 2880, IH = 1916, texOk = false;
    HERO_SRC.then(r => { if (!r) return; heroTex(gl, gl2, r).then(() => { IW = r[0].naturalWidth; IH = r[0].naturalHeight; texOk = true; kick(); }); });
    let BW = 0, BH = 0;
    const layout = () => {
      BW = heroBase.offsetWidth; BH = heroBase.offsetHeight; const d = Math.min(innerWidth < 800 ? 1.25 : 1.5, devicePixelRatio || 1);
      cv.width = Math.round(BW * d); cv.height = Math.round(BH * d); gl.viewport(0, 0, cv.width, cv.height);
      Object.assign(cv.style, { left: heroBase.offsetLeft + 'px', top: heroBase.offsetTop + 'px', width: BW + 'px', height: BH + 'px' });
    };
    layout(); addEventListener('resize', layout);
    var lastVT = -1, lastVN = -1; let run = false, vis = true, raf = 0, live = 0, t0 = 0;
    let lastDraw = 0;
    const draw = now => {
      raf = 0; if (!run || !vis || !texOk) return;
      if (HMOB && now - lastDraw < 30 && now - xf0 > XF) { raf = requestAnimationFrame(draw); return; }   // phones: ~30 fps (= the video), lighter on the GPU
      lastDraw = now;
      if (root.classList.contains('m-going')) { vid.pause(); return; }
      if (vid.paused) vid.play().catch(() => {});
      feed();
      { const k = Math.min(1, (now - xf0) / XF); gl.uniform1f(U.uXf, k * k * (3 - 2 * k)); }
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, vtx); gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, vHeld); gl.activeTexture(gl.TEXTURE0);
      if (live < 1) live = Math.min(1, (now - t0) / 1600);
      MS.step();
      gl.uniform2f(U.uBS, BW, BH); gl.uniform2f(U.uI, IW, IH); gl.uniform4f(U.uTW, ...TW); gl.uniform1f(U.uTZ, 1); gl.uniform4f(U.uMB, ...LMB); gl.uniform2f(U.uMs, MS.x, MS.y);
      gl.uniform1f(U.uClk, now / 1000); gl.uniform1f(U.uLive, live * live * (3 - 2 * live));
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      if (!cv.classList.contains('m-on')) cv.classList.add('m-on');
      raf = requestAnimationFrame(draw);
    };
    const kick = () => { if (!raf && run && vis) raf = requestAnimationFrame(draw); };
    new IntersectionObserver(([e]) => { vis = e.isIntersecting; if (!vis) vid.pause(); kick(); }).observe(heroI);
    api.feed = () => { if (texOk) feed(); };   // the intro keeps the hero's frames current, so a cut during the hand-over dissolves too
    api.start = fromIntro => {
      if (run) return; run = true; t0 = performance.now(); if (fromIntro) live = 1;
      if (!fromIntro || vid.currentTime < LS) vid.currentTime = LS; kick();
    };
    return api;
  })() : null;
  if (LL && !root.classList.contains('m-intro')) LL.ready.then(() => LL.start());

  // ---------- 21b. Intro ----------
  if (heroI && LL && root.classList.contains('m-intro')) (() => {
    const vid = LL.vid;
    const end = () => { root.classList.remove('m-intro', 'm-intro-ui', 'm-intro-run', 'm-intro-pull', 'm-intro-win', 'm-intro-wdone'); try { sessionStorage.setItem('m-intro', '1'); } catch (_) {} };
    const cv = document.createElement('canvas'); cv.className = 'm-intro-cv'; document.body.appendChild(cv);
    const [gl, gl2] = glCtx(cv);
    const bail = () => { cv.remove(); lenis && lenis.start(); end(); LL.ready.then(() => LL.start()); };
    if (!gl) { bail(); return; }
    scrollTo(0, 0); lenis && lenis.stop();

    const VS = 'attribute vec2 p;uniform vec2 uR;varying vec2 vP;void main(){vP=(p*.5+.5)*uR;vP.y=uR.y-vP.y;gl_Position=vec4(p,0,1);}';
    const FS = `precision highp float;
uniform vec2 uR,uIS,uF,uC,uBP,uBS;
uniform float uT,uZ,uFull,uWipe,uVel,uHB,uTint,uShot,uPush,uSmear,uX,uFlash,uRot,uPortal,uRim,uFlare,uZS;uniform vec2 uVB;varying vec2 vP;
${HERO_GLSL}
vec3 vid(vec2 uv){
  vec2 p=(uv-.5)/uPush+.5; float A=uR.x/uR.y,B=uIS.x/uIS.y;
  if(A>B) p.y=(p.y-.5)*B/A+.5; else p.x=(p.x-.5)*A/B+.5;
  return texture2D(uV,clamp(p,.001,.999)).rgb;}
// garis cahaya terowongan persegi (seperti jjettas): garis memanjang menuju titik hilang + bingkai cahaya yang melintas
float streaks(vec2 uv,float t){
  vec2 p=(uv-vec2(.5,.46))*vec2(uR.x/uR.y,1.); float rl=length(p), r=max(abs(p.x)*.6,abs(p.y));
  float an=atan(p.y,p.x)/6.2832+.5, N=64., id=floor(an*N), rnd=h(vec2(id,4.1));
  float wall=abs(abs(p.x)*.6-abs(p.y))/(r+.001);                   // 0 di sudut terowongan → garis lebih rapat di sudut
  float on=step(.42-.3*smoothstep(.5,0.,wall),rnd);
  float d=abs(fract(an*N)-.5)/N*6.2832*rl;                          // jarak piksel ke garis (lebar konstan)
  float core=smoothstep(.0028,.0,d), glow=exp(-d*d*9e4)*.35;
  float seg=fract(log(r+.02)*1.7-t*(.9+rnd*1.3)+rnd*7.);
  float dash=smoothstep(0.,.04,seg)*smoothstep(.97,.5,seg);
  float L1=(core+glow)*on*dash*smoothstep(.17,.55,r);
  float fr=0.;
  for(int k=0;k<3;k++){float f=fract(t*.32+float(k)/3.); float rr=.04*exp(3.6*f); float w=.0015+rr*.006;
    fr+=exp(-pow((r-rr)/w,2.))*(1.-f)*smoothstep(.22,.5,rr)*.7;}
  return L1+fr;}
vec3 reel(vec2 uv){
  vec3 c=vid(uv), Y=vec3(.299,.587,.114);
  // satu tema warna untuk semua klip (grade hangat yang sama dengan klip aksi)
  float l=dot(c,Y);
  float bl=smoothstep(0.,.18,c.b-max(c.r,c.g)*.92);               // area dominan biru (langit, salju bayangan)
  c=mix(vec3(l),c,.74*(1.-bl*.92));                                // biru dibuang → jadi netral, lalu ikut tint hangat
  c*=vec3(1.1,.97,.72); c=c*.84+vec3(.09,.065,.03);
  vec2 d=uv-.5; c*=1.-dot(d,d)*.55;
  c+=(h(uv*uR+fract(uT*7.)*91.)-.5)*.055+uFlash;
  return clamp(c,0.,1.);}
vec3 smear(vec2 uv){
  float id=floor(uv.x*170.), ys=uSmear*(.12+.6*h(vec2(id,7.))+.12*h(vec2(floor(uv.x*23.),3.)));
  float st=step(uv.y,ys); vec2 s=vec2(uv.x,mix(uv.y,ys,st));
  return reel(s)+st*vec3(.05,.04,.03);}
vec2 toImg(vec2 q){float s=max(uBS.x/uI.x,uBS.y/uI.y);vec2 off=(uBS-uI*s)${HOX};return (q-uBP-off)/s;}
float mk(vec2 lp){vec2 e=step(vec2(0.),lp)*step(lp,vec2(1.));return texture2D(uMk,clamp(lp,0.,1.)).r*e.x*e.y;}
void main(){
  vec2 uv=vP/uR; vec4 o;
  if(uFull>.5){
    // no sliding sweep: the video fades up under the humanoid logo overlay
    float zk=1.-uWipe; o=vec4(smear((uv-.5)/(1.+.07*zk*zk)+.5)*uWipe,1.);   // video brightens and settles from a slight zoom
  } else {
    // kamera: roll halus + zoom-out; video = "jendela" yang menempel di lensa (portal)
    vec2 v=vP-uC; float cs=cos(uRot),sn=sin(uRot); v=mat2(cs,sn,-sn,cs)*v;
    vec2 q=uF+v/uZ;
    vec3 ph=vec3(0.); for(int i=0;i<8;i++){ph+=texture2D(uPh,toImg(uF+v*(1.-float(i)*uVel*.012)/uZ)/uI).rgb;} ph/=8.;
    float ca=uVel*.012; ph.r=mix(ph.r,texture2D(uPh,toImg(uF+v*(1.+ca)/uZ)/uI).r,.6); ph.b=mix(ph.b,texture2D(uPh,toImg(uF+v*(1.-ca)/uZ)/uI).b,.6);
    vec2 pv=v/uZ/uVB+.5;
    vec3 sv=smear(pv)*step(0.,pv.x)*step(pv.x,1.)*step(0.,pv.y)*step(pv.y,1.);
    vec2 ip=toImg(q);
    vec3 c=heroCol(ip,ph,vec4(sv,uPortal));
    vec2 lp=(ip-uMB.xy)/uMB.zw; float m0=mk(lp);
    float rim=clamp((abs(m0-mk(lp+vec2(10./uMB.z,0.)))+abs(m0-mk(lp+vec2(0.,10./uMB.w))))*1.6,0.,1.);
    c+=vec3(1.,.86,.72)*rim*uRim;
    vec2 fd=vP-uC;
    c+=vec3(1.,.72,.45)*exp(-abs(fd.y)/(3.+26.*uFlare))*exp(-abs(fd.x)/650.)*uFlare*.75+vec3(1.,.85,.65)*exp(-length(fd)/140.)*uFlare*.35;
    float gy=clamp((q.y-(uHB-293.))/293.,0.,1.); c=mix(c,vec3(0.),gy/1.2321);
    o=vec4(c,1.)*step(q.y,uHB)*step(uBP.y,q.y);
  }
  gl_FragColor=o;}`;
    let U;
    try { U = glProg(gl, VS, FS, HU + ' uR uIS uF uC uBP uBS uT uZ uFull uWipe uVel uHB uTint uShot uPush uSmear uX uFlash uRot uPortal uRim uFlare uZS uVB'); }
    catch (e) { bail(); return; }
    heroUnits(gl, U);
    gl.activeTexture(gl.TEXTURE0); const vtx = glTex(gl); gl.activeTexture(gl.TEXTURE5); glTex(gl); gl.activeTexture(gl.TEXTURE0);
    const base = heroBase;
    let T = null, loaded = 0;
    const track = p => p.then(v => { loaded++; return v; });
    Promise.all([track(LL.ready), track(HERO_SRC)]).then(([ok, r]) => {
      if (!ok || !r) return;
      heroTex(gl, gl2, r).then(() => { T = { w: r[0].naturalWidth, h: r[0].naturalHeight }; });
    });

    const FI = [2040, 790], ZS = 10, LZ = Math.log(ZS);   // titik fokus lensa (foto dicerminkan)
    const size = () => { const d = Math.min(1.5, devicePixelRatio || 1); cv.width = Math.round(innerWidth * d); cv.height = Math.round(innerHeight * d); gl.viewport(0, 0, cv.width, cv.height);
      cv.style.width = innerWidth + 'px'; cv.style.height = innerHeight + 'px'; };   // match the visible screen (on phones 100vh is taller than it)
    size(); addEventListener('resize', size);
    const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
    const eio = t => t < .5 ? 4 * t ** 3 : 1 - Math.pow(-2 * t + 2, 3) / 2;
    // kurva kamera mundur: halus (kecepatan kontinu) tapi tetap cepat di tengah
    const pullE = p => { const q = Math.pow(p, .78); return q * q * q * (q * (q * 6 - 15) + 10); };   // smootherstep miring: tanpa sentakan di awal & akhir
    // detik setelah sapuan dimulai (≈ waktu video)
    const R = { wipe: .8, tint0: 3.55, tint1: 4.15, sm0: 6.3, sm1: 6.75, pull: 6.6, pullD: 1.4, ui: 7.55, end: 8.05 };
    let velS = 0, t = 0, last = performance.now(), speed = 1, p = 0, t0 = -1, prevLZ = LZ, uiOn = false, played = false, lastVT = -1;
    const skip = () => { speed = 3.2; vid.playbackRate = 3.2; };
    ['pointerdown', 'wheel', 'keydown', 'touchstart'].forEach(e => addEventListener(e, skip, { passive: true, once: true }));
    const upload = () => { LL.feed(); if (played && vid.currentTime >= 8 - .02 && vid.currentTime < 8.6) return;   // lens holds its last frame before the 8 s cut; the hero canvas dissolves on from it
      if (vid.readyState >= 2 && vid.currentTime !== lastVT) { lastVT = vid.currentTime; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, vtx); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, vid); } };

    // "logo as a window": the video first plays inside the letters of the wordmark, then the wordmark flies
    // toward the camera through the bottom bar of the "a" (vector CSS mask → crisp at any size) and dissolves into the full video
    const LGW = 'url("assets/brand/humanoid-wordmark-white.svg")', LF = [(225.4 - 43) / 359, (77.2 - 40) / 43];
    const WZ0 = 1.35, WZ1 = 2.95, KMAX = 42;   // zoom window (s after the video starts) and final scale
    let winOn = true;
    const logoWin = (r, W, H) => {
      if (!winOn) return;
      { const g = clamp((r - .8) / 1); root.style.setProperty('--m-lgo', (1 - g * g * (3 - 2 * g)).toFixed(3)); }   // white logo melts as the video fills the letters
      const lw = W <= 767 ? W * .62 : Math.min(W * .46, 460), lh = lw * 43 / 359;
      const z = clamp((r - WZ0) / (WZ1 - WZ0)), ze = z * z * z * (z * (z * 6 - 15) + 10);   // smootherstep → no jolt at either end
      const k = Math.exp(Math.log(KMAX) * ze);                                                 // log-space zoom → constant perceived speed
      const fx = W / 2 + (LF[0] - .5) * lw, fy = H / 2 + (LF[1] - .5) * lh;                     // the focus point inside the "a"
      const cx = fx + (W / 2 - fx) * ze, cy = fy + (H / 2 - fy) * ze;                           // drifts to the centre while zooming
      const a = clamp((z - .5) / .45); const fill = a * a * (3 - 2 * a);                         // dissolve to the full frame in the second half
      if (z >= 1) { winOn = false; cv.style.webkitMask = cv.style.mask = ''; root.classList.add('m-intro-wdone'); root.style.removeProperty('--m-lgo'); return; }
      const m = `${LGW} ${cx - LF[0] * lw * k}px ${cy - LF[1] * lh * k}px / ${lw * k}px ${lh * k}px no-repeat, linear-gradient(rgba(0,0,0,${fill.toFixed(3)}),rgba(0,0,0,${fill.toFixed(3)}))`;
      cv.style.webkitMask = m; cv.style.mask = m;
    };
    root.classList.add('m-intro-win');
    const frame = now => {
      const dt = Math.min(.05, (now - last) / 1000); last = now; t += dt * speed;
      const W = innerWidth, H = innerHeight;
      // ---- tunggu muat (tanpa logo loader): begitu video & tekstur siap, video langsung tampil ----
      if (t0 < 0) {
        if (T && performance.now() > 1700) { t0 = t + .06; upload(); }   // the wordmark gets its full reveal before the video sweeps in
        if (t > 13 && !T) { finish(); return; }
        gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
        requestAnimationFrame(frame); return;
      }
      const r = t - t0;
      if (r < 0) { upload(); requestAnimationFrame(frame); return; }   // jeda: frame video pertama sudah di GPU
      if (!played) { played = true; vid.currentTime = 0; vid.playbackRate = speed; vid.play().catch(() => {}); root.classList.add('m-intro-run'); }
      const vt = LL.vtime();
      upload(); MS.step();
      const br = base.getBoundingClientRect(), hb = heroI.getBoundingClientRect();
      const wipe = .5 - .5 * Math.cos(Math.PI * clamp(r / 1.2));   // gentle 1.2 s fade-up (sine in-out)
      logoWin(r, W, H);
      const lc = CUTS.filter(c => vt >= c - .01).pop();
      gl.uniform4f(U.uTW, ...TW); gl.uniform2f(U.uR, W, H); gl.uniform2f(U.uIS, vid.videoWidth || 1280, vid.videoHeight || 720); gl.uniform2f(U.uI, T.w, T.h);
      gl.uniform2f(U.uBP, br.left, br.top); gl.uniform2f(U.uBS, br.width, br.height); gl.uniform4f(U.uMB, ...LMB); gl.uniform1f(U.uHB, hb.bottom);
      gl.uniform1f(U.uT, t); gl.uniform1f(U.uClk, now / 1000); gl.uniform2f(U.uMs, MS.x, MS.y);
      gl.uniform1f(U.uTint, eio(clamp((r - R.tint0) / (R.tint1 - R.tint0))));
      const shotB = vt >= LS - .01;
      gl.uniform1f(U.uShot, shotB ? 1 : 0);
      gl.uniform1f(U.uPush, shotB ? 1.04 + (vt - lc) * .05 : 1 + .16 * eio(clamp(vt / LS)));
      gl.uniform1f(U.uFlash, lc !== undefined ? clamp(1 - (vt - lc) / .14) * .16 : 0);
      gl.uniform1f(U.uSmear, eio(clamp((r - R.sm0) / (R.sm1 - R.sm0))) * (1 - eio(clamp((r - R.pull - .25) / .7))));
      gl.uniform1f(U.uWipe, wipe);
      // kamera: dari close-up lensa mundur ke posisi foto hero (zoom di ruang log → laju terasa konstan & halus)
      const s = Math.max(br.width / T.w, br.height / T.h), Fs = [br.left + (br.width - T.w * s) * HPX + FI[0] * s, br.top + (br.height - T.h * s) / 2 + FI[1] * s];
      const e = pullE(clamp((r - R.pull) / R.pullD)), lz = LZ * (1 - e), Z = Math.exp(lz);
      const C = [W / 2 + (Fs[0] - W / 2) * e, H / 2 + (Fs[1] - H / 2) * e];
      gl.uniform2f(U.uF, ...Fs); gl.uniform2f(U.uC, ...C); gl.uniform1f(U.uZ, Z);
      velS += (clamp(Math.abs(prevLZ - lz) / Math.max(dt, .001) / 3.2) - velS) * Math.min(1, dt * 12); gl.uniform1f(U.uVel, velS * .9); prevLZ = lz;
      gl.uniform1f(U.uLive, eio(clamp((r - R.pull - .2) / (R.pullD - .2))));
      gl.uniform1f(U.uFull, r < R.pull ? 1 : 0);
      gl.uniform1f(U.uX, 0); gl.uniform1f(U.uZS, ZS);
      { // bidang video menempel di lensa: dari selebar layar (Z=ZS) → menutup kotak lensa (cover), di ruang log
        const A = W / H, lw = LMB[2] * s * 1.06, lh = LMB[3] * s * 1.06;
        const ew = lw / lh > A ? lw : lh * A;
        const vw = Math.max(ew, W * (1 + .35 * clamp(e / .12)) / Z);   // selalu menutup layar dulu, lalu ikut ukuran lensa → tanpa tepi/kotak
        gl.uniform2f(U.uVB, vw, vw / A); }
      const bump = (x, a, b) => { const k = clamp((x - a) / (b - a)); return Math.sin(Math.PI * k); };
      gl.uniform1f(U.uRot, -.075 * bump(e, 0, 1));                                        // roll kamera, kembali lurus
      { const k = clamp((e - .12) / .6); gl.uniform1f(U.uPortal, 1 - k * k * (3 - 2 * k)); } // video → pantulan lensa
      gl.uniform1f(U.uRim, bump(e, .05, .95) * .55);                                     // pinggir lensa berpendar
      gl.uniform1f(U.uFlare, bump(e, .55, 1) * .9);                                      // flare anamorfik saat mendarat
      gl.uniform2f(U.uTF, ...FI); gl.uniform1f(U.uTZ, Math.pow(Z, .22));                 // huruf belakang: parallax kedalaman
      if (r >= R.pull) root.classList.add('m-intro-pull');
      if (r >= R.ui && !uiOn) { uiOn = true; root.classList.add('m-intro-ui'); }
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      if (r >= R.end) { finish(); return; }
      requestAnimationFrame(frame);
    };
    let done = false;
    const finish = () => {
      if (done) return; done = true;
      vid.playbackRate = 1; LL.start(true);
      // kanvas hero hidup (gambar sama persis) mengambil alih → kanvas intro dilepas 2 frame kemudian
      requestAnimationFrame(() => requestAnimationFrame(() => { cv.remove(); lenis && lenis.start(); end(); }));
    };
    requestAnimationFrame(frame);
  })();
  // ======================================================================
  // 23. AIRBRAKE — salju
  //     Sebelum "Open": salju tipis turun pelan (3 lapis kedalaman).
  //     Setelah "Open" (m-zoom): angin menerpa — salju makin rapat & cepat,
  //     butiran jadi garis gerak (streak), beberapa kepingan besar buram
  //     melayang dekat "kamera". Close → kembali tenang (transisi halus).
  //     Satu kanvas 2D, sprite pra-render, berhenti saat section tak terlihat.
  // ======================================================================
  (() => {
    const air = document.querySelector('.sec.air'); if (!air) return;
    const cv = document.createElement('canvas'); cv.className = 'm-snow'; cv.setAttribute('aria-hidden', 'true');
    const anchor = air.querySelector('.in'); air.insertBefore(cv, anchor);
    const ctx = cv.getContext('2d');
    const MOB = matchMedia('(max-width:767px)').matches, DPR = Math.min(devicePixelRatio || 1, 1.5);
    // sprite kepingan (lembut) — digambar sekali
    const sp = document.createElement('canvas'); sp.width = sp.height = 64; const sx = sp.getContext('2d');
    const g = sx.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.35, 'rgba(255,255,255,.85)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    sx.fillStyle = g; sx.fillRect(0, 0, 64, 64);
    let W = 0, H = 0;
    const size = () => { W = air.clientWidth; H = air.clientHeight; cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR); };
    size(); addEventListener('resize', size, { passive: true });
    const N = MOB ? 70 : 140, BASE = MOB ? 34 : 64, NB = MOB ? 4 : 7;
    const rnd = (a, b) => a + Math.random() * (b - a);
    const mk = (f, top) => {
      const z = Math.random() ** 1.6;                      // 0 = jauh, 1 = dekat
      Object.assign(f, { x: rnd(-40, W + 40), y: top ? rnd(-40, -4) : rnd(-20, H), z,
        r: .9 + z * 2.5, vy: 14 + z * 34, sw: rnd(0, 6.28), sf: rnd(.4, 1.1), sa: rnd(6, 18) * (.4 + z), a: .32 + z * .55 });
      return f;
    };
    const F = Array.from({ length: N }, (_, i) => Object.assign(mk({}, false), { i }));
    const B = Array.from({ length: NB }, () => ({ x: rnd(0, W), y: rnd(0, H), r: rnd(14, 34), vx: rnd(30, 70), vy: rnd(18, 40), a: rnd(.08, .2), ph: rnd(0, 6.28) }));
    let k = 0, kt = 0, run = false, vis = false, raf = 0, lt = 0, t = 0;
    const draw = now => {
      raf = 0; if (!run) return;
      const dt = Math.min(.05, (now - (lt || now)) / 1000); lt = now; t += dt;
      k += (kt - k) * Math.min(1, dt * (kt > k ? 1.6 : 1.1));
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.clearRect(0, 0, W, H);
      const active = Math.round(BASE + (N - BASE) * k), wind = 40 + 260 * k, gust = Math.sin(t * .7) * 40 * k;
      ctx.lineCap = 'round';
      for (let i = 0; i < N; i++) {
        const f = F[i];
        const on = i < BASE ? 1 : Math.max(0, Math.min(1, (active - i) / 6));
        const spd = 1 + k * (2.6 + f.z * 2.2);
        const vx = Math.sin(f.sw + t * f.sf) * f.sa * (1 - k * .6) + (wind + gust) * (.25 + f.z) * k + 6 * (1 - k);
        const vy = f.vy * spd;
        f.x += vx * dt; f.y += vy * dt;
        if (f.y > H + 20 || f.x > W + 60 || f.x < -60) { mk(f, true); if (k > .3 && Math.random() < .5) { f.x = rnd(-60, -10); f.y = rnd(-20, H * .8); } }
        if (!on) continue;
        const al = f.a * on * (1 + k * .25);
        const L = k * (.018 + f.z * .03);                 // panjang streak (detik gerak)
        if (L * Math.hypot(vx, vy) > 2.2) {
          ctx.globalAlpha = Math.min(1, al * .9); ctx.strokeStyle = '#fff'; ctx.lineWidth = f.r * 1.15;
          ctx.beginPath(); ctx.moveTo(f.x - vx * L, f.y - vy * L); ctx.lineTo(f.x, f.y); ctx.stroke();
        } else {
          ctx.globalAlpha = Math.min(1, al); const d = f.r * 3.2; ctx.drawImage(sp, f.x - d / 2, f.y - d / 2, d, d);
        }
      }
      // kepingan besar buram dekat kamera (hanya saat dibuka)
      if (k > .02) for (const b of B) {
        b.x += (b.vx + wind * .35) * k * dt; b.y += b.vy * (.6 + k) * dt; b.ph += dt;
        if (b.x - b.r > W || b.y - b.r > H) { b.x = rnd(-80, W * .5); b.y = -b.r; }
        ctx.globalAlpha = b.a * k * (.7 + .3 * Math.sin(b.ph * 1.3)); const d = b.r * 2.6; ctx.drawImage(sp, b.x - d / 2, b.y - d / 2, d, d);
      }
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(draw);
    };
    const sync = () => {
      const want = vis && !document.hidden && !root.classList.contains('m-going');
      if (want && !run) { run = true; lt = 0; if (!raf) raf = requestAnimationFrame(draw); }
      if (!want && run) { run = false; if (raf) cancelAnimationFrame(raf); raf = 0; }
    };
    new IntersectionObserver(es => { vis = es[0].isIntersecting; sync(); }, { rootMargin: '80px 0px' }).observe(air);
    document.addEventListener('visibilitychange', sync);
    new MutationObserver(() => { kt = air.classList.contains('m-zoom') ? 1 : 0; air.classList.toggle('m-snow-on', kt === 1); }).observe(air, { attributes: true, attributeFilter: ['class'] });
    new MutationObserver(sync).observe(root, { attributes: true, attributeFilter: ['class'] });
  })();
  // ======================================================================
  // 22. SHOP GRID (Shop / Wishlist / "More products" di Detail)
  //     Klik kartu : kartu lain tersibak menjauh, latar kartu (abu #f6f6f6)
  //                  meluas jadi studio penuh layar, kacamata melambung ke
  //                  tengah sambil memutar → mendarat di Detail (bagian 18b).
  //     Add to chart: kacamata mini terbang melengkung ke ikon keranjang.
  //     Hover (mouse): tilt 3D mengikuti kursor + kilau menyapu kartu.
  //     Hanya transform & opacity → di-compose GPU.
  // ======================================================================
  (() => {
    const gridSel = '#grid, .pdx-cards';
    if (!document.querySelector(gridSel)) return;
    let going = false;

    // --- hover tilt (desktop) ---
    if (matchMedia('(hover:hover) and (pointer:fine) and (min-width:768px)').matches) {
      document.addEventListener('pointermove', e => {
        const c = e.target.closest && e.target.closest('a.pc'); if (!c || going) return;
        const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
        c.style.setProperty('--ry', (x * 14).toFixed(2) + 'deg'); c.style.setProperty('--rx', (-y * 10).toFixed(2) + 'deg');
      }, { passive: true });
      document.addEventListener('pointerout', e => {
        const c = e.target.closest && e.target.closest('a.pc');
        if (c && !c.contains(e.relatedTarget)) { c.style.setProperty('--ry', '0deg'); c.style.setProperty('--rx', '0deg'); }
      }, { passive: true });
    }

    // --- Add to chart: kacamata terbang ke keranjang ---
    document.addEventListener('click', e => {
      const b = e.target.closest('[data-add]'), c = b && b.closest('.pc'); if (!c) return;
      const img = c.querySelector('.ph>img.pimg'), cart = $$('a[href="cart.html"]').find(a => { const r = a.getBoundingClientRect(); return r.width && r.top < innerHeight && r.bottom > 0; });
      if (!img || !cart) return;
      const r = img.getBoundingClientRect(), t = cart.getBoundingClientRect();
      const fly = document.createElement('div'); fly.className = 'm-fly-p m-fly-cart';
      Object.assign(fly.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px', zIndex: 10000 });
      const fi = img.cloneNode(); fi.removeAttribute('style'); fi.removeAttribute('class'); fi.alt = ''; fly.append(fi); document.body.appendChild(fly);
      const k = Math.max(28 / r.width, .06), ex = t.left + t.width / 2 - (r.left + r.width * k / 2), ey = t.top + t.height / 2 - (r.top + r.height * k / 2);
      const lift = Math.min(160, Math.max(60, r.top * .4));
      fly.animate([
        { transform: 'translate(0px,0px) scale(1) rotate(0deg)', opacity: 1 },
        { transform: `translate(${ex * .35}px,${ey * .35 - lift}px) scale(${(1 + k) * .45}) rotate(-14deg)`, opacity: 1, offset: .45 },
        { transform: `translate(${ex}px,${ey}px) scale(${k}) rotate(8deg)`, opacity: .4 }],
        { duration: 820, easing: 'cubic-bezier(.45,0,.25,1)', fill: 'forwards' }).onfinish = () => {
        fly.parentNode && fly.parentNode.removeChild(fly);
        cart.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.28) rotate(-8deg)', offset: .35 }, { transform: 'scale(.94)', offset: .7 }, { transform: 'scale(1)' }], { duration: 480, easing: 'ease-out' });
      };
      img.animate([{ transform: getComputedStyle(img).transform === 'none' ? 'scale(1)' : getComputedStyle(img).transform, opacity: 1 }, { opacity: .35, offset: .2 }, { opacity: 1 }], { duration: 700, easing: 'ease-out' });
    });

    // --- klik kartu: studio sinematik → Detail ---
    document.addEventListener('click', e => {
      const c = e.target.closest('a.pc');
      if (!c || going || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (e.target.closest('[data-wish],[data-add],button')) return;
      const img = c.querySelector('.ph>img.pimg'); if (!img) return;
      e.preventDefault(); going = true;
      const MOB = matchMedia('(max-width:767px)').matches, EZ = 'cubic-bezier(.76,0,.18,1)', DUR = 1000;
      c.style.setProperty('--ry', '0deg'); c.style.setProperty('--rx', '0deg');
      const cr = c.getBoundingClientRect(), cx = cr.left + cr.width / 2, cy = cr.top + cr.height / 2;
      // kartu lain tersibak menjauh dari kartu yang diklik (hanya yang terlihat di layar)
      $$('.pc, .golf', document.querySelector(gridSel).parentNode).forEach(o => {
        if (o === c) return; const r = o.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return;
        const dx = r.left + r.width / 2 - cx, dy = r.top + r.height / 2 - cy, d = Math.hypot(dx, dy) || 1;
        o.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${dx / d * 90}px,${dy / d * 90}px) scale(.88)`, opacity: 0 }],
          { duration: 620, delay: Math.min(d, 900) * .12, easing: 'cubic-bezier(.6,0,.2,1)', fill: 'forwards' });
      });
      $$('.filter, .toolbar, .pdx-more h2, .shop>h1, #chips, #mfbar').forEach(el => { const r = el.getBoundingClientRect(); if (r.bottom > 0 && r.top < innerHeight)
        el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 400, easing: 'ease-in', fill: 'forwards' }); });
      [c.querySelector('.pi'), c.querySelector('.tags'), c.querySelector('.bm'), c.querySelector('.add')].forEach(el => el && el.animate(
        [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(10px)' }], { duration: 260, easing: 'ease-in', fill: 'forwards' }));
      // kartu ditekan sebentar
      // the shadow fades out and the card settles back softly (no hard press)
      c.classList.add('m-picked'); const ct = getComputedStyle(c).transform;
      c.animate([{ transform: ct === 'none' ? 'translateY(0px) scale(1)' : ct }, { transform: 'translateY(-1px) scale(.985)', offset: .45 }, { transform: 'translateY(0px) scale(1)' }], { duration: 520, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'forwards' });

      // panggung: latar abu kartu meluas ke layar penuh (transform saja)
      const r = img.getBoundingClientRect();
      const W = Math.min(innerWidth * (MOB ? .86 : .52), 760), H = W * r.height / r.width;
      const end = { left: (innerWidth - W) / 2, top: (innerHeight - H) / 2 - 20, width: W, height: H };
      const stage = document.createElement('div'); stage.className = 'm-stage';
      Object.assign(stage.style, { transformOrigin: '0 0', willChange: 'transform', borderRadius: '0' });
      document.body.appendChild(stage);
      stage.animate([
        { transform: `translate(${cr.left}px,${cr.top}px) scale(${cr.width / innerWidth},${cr.height / innerHeight})` },
        { transform: 'translate(0px,0px) scale(1,1)' }], { duration: DUR, delay: 80, easing: EZ, fill: 'both' });
      const fx = document.createElement('div'); fx.className = 'm-stage m-stage-fx';
      fx.innerHTML = '<i class="m-stage-streak"></i>';
      document.body.appendChild(fx);
      const streak = fx.querySelector('.m-stage-streak');
      streak.style.top = end.top + end.height * .42 + 'px';
      streak.animate([{ opacity: 0, transform: 'scaleX(0)' }, { opacity: 1, transform: 'scaleX(1)', offset: .35 }, { opacity: 0, transform: 'scaleX(1.2)' }],
        { duration: 520, delay: DUR - 220, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'both' });
      const sh = document.createElement('i'); sh.className = 'm-fly-sh';
      Object.assign(sh.style, { left: end.left + end.width * .12 + 'px', top: end.top + end.height * .92 + 'px', width: end.width * .76 + 'px', height: end.height * .22 + 'px' });
      document.body.appendChild(sh);
      sh.animate([{ opacity: 0, transform: 'scale(.4)' }, { opacity: 0, offset: .5 }, { opacity: 1, transform: 'scale(1)' }], { duration: DUR, delay: 80, easing: EZ, fill: 'both' });
      const fly = document.createElement('div'); fly.className = 'm-fly-p';
      Object.assign(fly.style, { left: end.left + 'px', top: end.top + 'px', width: W + 'px', height: H + 'px' });
      const fi = img.cloneNode(); fi.removeAttribute('style'); fi.removeAttribute('class'); fi.alt = '';
      // kartu memakai versi kecil; saat kacamata membesar, versi penuh didekode di luar main thread lalu ditukar (gambar sama, hanya lebih tajam)
      if (img.dataset.full) { const hi = new Image(); hi.src = img.dataset.full; hi.decode().then(() => { fi.src = hi.src; }).catch(() => {}); }
      const fg = document.createElement('i'); fg.className = 'm-glint';
      fg.style.webkitMaskImage = fg.style.maskImage = `url("${img.currentSrc || img.src}")`;
      fly.append(fi, fg); document.body.appendChild(fly); img.style.visibility = 'hidden';
      const sx = r.width / W, dx = r.left - end.left, dy = r.top - end.top;
      fly.animate([
        { transform: `translate(${dx}px,${dy}px) scale(${sx}) perspective(1200px) rotateY(0deg) rotateZ(0deg)` },
        { transform: `translate(${dx}px,${dy + 12}px) scale(${sx * .95}) perspective(1200px) rotateY(0deg) rotateZ(0deg)`, offset: .14 },
        { transform: `translate(${dx * .4}px,${dy * .4 - 70}px) scale(${(sx + 1) * .5}) perspective(1200px) rotateY(-28deg) rotateZ(-5deg)`, offset: .55 },
        { transform: 'translate(0px,0px) scale(1) perspective(1200px) rotateY(0deg) rotateZ(0deg)' }],
        { duration: DUR, delay: 80, easing: 'cubic-bezier(.6,0,.25,1)', fill: 'both' });
      setTimeout(() => fg.classList.add('m-sweep'), DUR - 280);
      try { sessionStorage.setItem('m-prod', JSON.stringify({ src: img.dataset.full ? new URL(img.dataset.full, location.href).href : img.currentSrc || img.src, rect: end, t: Date.now() })); } catch (_) {}
      const nvt = document.createElement('style'); nvt.className = 'm-nvt'; nvt.textContent = '@view-transition{navigation:none}'; document.head.appendChild(nvt);
      root.classList.add('m-going');
      setTimeout(() => { location.href = c.href; }, DUR + 360);
    });
    addEventListener('pageshow', e => {
      if (!e.persisted || !going) return;
      going = false; root.classList.toggle('m-going', false); $$('.pc.m-picked').forEach(x => x.classList.remove('m-picked'));
      $$('.m-stage,.m-fly-p,.m-fly-sh,style.m-nvt').forEach(x => x.parentNode.removeChild(x));
      $$('.pc, .pc *, .golf, .filter, .toolbar, .pdx-more h2, .shop>h1, #chips, #mfbar').forEach(x => { x.getAnimations().forEach(a => a.cancel()); x.style.visibility = ''; });
    });
  })();

  // ---------- Find: scroll-linked reveal ----------
  //   While the section scrolls in, the photo opens from a rounded, inset card to full size and
  //   settles from a slight zoom (gentle depth while scrolling). The heading then rises word by word
  //   from behind a mask, followed by the text and the button. At rest the section looks as designed.
  (() => {
    const box = document.querySelector('.sec.find .box'), img = box && box.querySelector(':scope>img');
    if (!img || reduce) return;
    const h = box.querySelector('.find-copy .h1'), para = box.querySelector('.find-copy p'), btn = box.querySelector(':scope>.btn');
    // heading → words that rise inside their own line mask
    if (h && !h.querySelector('.m-fw')) {
      const words = h.textContent.trim().split(/\s+/);
      h.setAttribute('aria-label', h.textContent.trim());
      h.innerHTML = words.map(w => `<span class="m-fw" aria-hidden="true"><span>${w}</span></span>`).join(' ');
    }
    const ws = h ? [...h.querySelectorAll('.m-fw>span')] : [];
    const later = [para, btn].filter(Boolean);
    let shown = false;
    const showCopy = instant => {
      if (shown) return; shown = true; box.classList.add('m-find-in');
      if (instant) return;
      ws.forEach((w, i) => w.animate([{ transform: 'translateY(110%)' }, { transform: 'translateY(0)' }], { duration: 900, delay: i * 70, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' }));
      later.forEach((el, i) => el.animate([{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }], { duration: 800, delay: 260 + ws.length * 70 + i * 110, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' }));
    };
    box.classList.add('m-find');
    const clamp01 = x => Math.min(1, Math.max(0, x));
    const ease = x => x * x * (3 - 2 * x);   // gentle start and finish, so the first and last bits of scroll move it softly
    const mob = () => innerWidth < 768;
    let on = false, raf = 0, last = -1;
    const frame = () => {
      raf = on ? requestAnimationFrame(frame) : 0;
      const r = box.getBoundingClientRect(), H = vh();
      // 0 when the top edge enters the bottom of the screen → 1 when it reaches ~22% from the top
      const p = clamp01((H - r.top) / (H * .78)), e = ease(p);
      // parallax: the photo drifts slightly as the box crosses the screen
      const k = clamp01((H - r.top) / (H + r.height)) - .5;
      const key = Math.round(e * 2000) + ':' + Math.round(k * 2000);
      if (key !== last) {
        last = key;
        const ix = (1 - e) * (mob() ? 4 : 7), iy = (1 - e) * (mob() ? 5 : 9), rad = (1 - e) * (mob() ? 18 : 28);
        box.style.clipPath = e >= .999 ? '' : `inset(${iy.toFixed(2)}% ${ix.toFixed(2)}% round ${rad.toFixed(1)}px)`;
        img.style.transform = `translate3d(0,${(k * -14).toFixed(1)}px,0) scale(${(1.14 - .14 * e + .02).toFixed(4)})`;
      }
      if (p > .55) showCopy(false);
    };
    // already on screen at load (e.g. returning to the page): show the text straight away
    if (box.getBoundingClientRect().top < vh() * .6) showCopy(true);
    new IntersectionObserver(([en]) => { on = en.isIntersecting; if (on && !raf) raf = requestAnimationFrame(frame); }, { rootMargin: '10% 0px' }).observe(box);
    frame();
  })();
})();
