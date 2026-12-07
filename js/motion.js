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
  if (!VT) document.addEventListener('click', e => {
    const a = e.target.closest('a[href]');
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || a.target === '_blank') return;
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin || a.getAttribute('href').startsWith('#') || (url.pathname === location.pathname && url.search === location.search)) return;
    e.preventDefault();
    document.body.classList.add('m-page-out');
    setTimeout(() => { location.href = a.href; }, 220);
  });
  addEventListener('pageshow', e => { if (e.persisted) document.body.classList.remove('m-page-out'); });

  // ---------- 2. Muncul saat di-scroll (reveal) ----------
  const REVEAL = [
    '.sec.frames .row-head', '.sec.frames .cards', '.sutro-copy', '.sec.sutro .side',
    '.air-copy', '.sec.air .tag', '.sec.review h2', '.quote', '.features>div',
    '.find-copy', '.sec.find .btn', '.foot .ftop', '.foot .fcopy', '.foot .big', '.foot .fbot',
    '.filter', '.toolbar', '.golf', '.pdx-more h2', '.pdx-cards .pc', '.pdx-promo',
    '.cart-head', '.line', '.summary', '.cx-form section', '.wrap>h1', '.wrap>section', '.wrap>div'
  ].join(',');
  const io = new IntersectionObserver(es => es.forEach(en => {
    if (!en.isIntersecting) return;
    en.target.classList.add('m-shown'); io.unobserve(en.target);
  }), { rootMargin: '0px 0px -8% 0px' });
  const arm = (el, i = 0) => {
    if (el.dataset.mrv) return; el.dataset.mrv = '1';
    const r = el.getBoundingClientRect();
    if (r.top < vh() * .92) return; // sudah terlihat di layar pertama: biarkan
    el.classList.add('m-rv'); el.style.setProperty('--d', (i % 6) * 70 + 'ms'); io.observe(el);
  };
  const scan = () => {
    const groups = new Map();
    $$(REVEAL).forEach(el => { const p = el.parentElement; groups.set(p, (groups.get(p) ?? -1) + 1); arm(el, groups.get(p)); });
  };
  requestAnimationFrame(scan); addEventListener('load', scan);

  // ---------- 3. Hero home: slide otomatis + progress bar + Ken Burns ----------
  const hero = document.querySelector('.sec.hero:not(.banner)');
  if (hero) {
    const bars = $$('.bars i', hero), base = hero.querySelector('.bg');
    const imgs = [base, ...['05da5.png', '88c02.png'].map(src => {
      const i = document.createElement('img'); i.className = 'bg m-hs'; i.src = 'assets/' + src; i.alt = '';
      base.after(i); return i;
    })];
    base.classList.add('m-hs', 'm-cur');
    let k = 0, timer;
    const show = n => {
      imgs[k].classList.remove('m-cur'); k = n; imgs[k].classList.add('m-cur');
      bars.forEach((b, j) => { b.classList.toggle('on', j < k); b.classList.remove('m-run'); });
      void bars[k]?.offsetWidth; bars[k]?.classList.add('m-run');
      clearTimeout(timer); timer = setTimeout(() => show((k + 1) % imgs.length), 6000);
    };
    bars.forEach((b, j) => { b.style.cursor = 'pointer'; b.addEventListener('click', () => show(j)); });
    hero.classList.add('m-hero-anim'); show(0);
  }
  // Banner shop: zoom pelan
  document.querySelector('.sec.hero.banner')?.classList.add('m-hero-anim');

  // ---------- 4. Section Sutro: bar progress berjalan ----------
  const sutro = document.querySelector('.sec.sutro');
  if (sutro) {
    const bars = $$('.bars i', sutro); let k = 0;
    const step = () => { bars.forEach((b, j) => { b.classList.toggle('on', j < k); b.classList.remove('m-run'); }); void bars[k].offsetWidth; bars[k].classList.add('m-run'); k = (k + 1) % bars.length; };
    step(); setInterval(step, 5000);
  }

  // ---------- 5. Carousel kartu "Express yourself": geser halus ----------
  const cards = document.getElementById('cards');
  if (cards && document.querySelector('[data-scroll]')) {
    let dir = 1;
    document.addEventListener('click', e => { const b = e.target.closest('[data-scroll]'); if (b) dir = +b.dataset.scroll; }, true);
    new MutationObserver(() => {
      cards.style.setProperty('--dir', dir);
      cards.classList.remove('m-slide'); void cards.offsetWidth; cards.classList.add('m-slide');
    }).observe(cards, { childList: true });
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

    const mid = (cards.length - 1) / 2;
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
        const rot = d * 14 * k, lift = (90 + Math.abs(d) * 50) * k, blur = 10 * k;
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

      // layar putih di belakang kartu terbang
      const veil = document.createElement('div'); veil.className = 'm-veil'; document.body.appendChild(veil);
      // salinan kartu, posisi fixed tepat di atas kartu asli
      const fly = c.cloneNode(true); fly.className = 'cat m-fly'; fly.removeAttribute('href');
      Object.assign(fly.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px', transform: '', filter: '', opacity: '' });
      document.body.appendChild(fly); c.style.visibility = 'hidden';
      const fImg = fly.querySelector('img'), fLabel = fly.querySelector('span');

      // kartu lain jatuh berputar seperti roda (yang terdekat duluan)
      cards.forEach((o, i) => {
        if (o === c) return;
        const d = i - idx, dist = Math.abs(d);
        o.animate([{ transform: o.style.transform || 'none', opacity: 1, filter: 'blur(0px)' },
          { transform: `translateY(${140 + dist * 40}px) rotate(${Math.sign(d) * (18 + dist * 6)}deg) scale(.88)`, opacity: 0, filter: 'blur(8px)' }],
          { duration: 700, delay: dist * 60, easing: 'cubic-bezier(.55,0,.1,1)', fill: 'forwards' });
      });
      title.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-12px)' }], { duration: 400, easing: 'ease-in', fill: 'forwards' });
      veil.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 650, delay: 250, easing: 'ease-in-out', fill: 'forwards' });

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
    const DUST = Array.from({ length: 14 }, (_, i) =>
      `<b style="left:${(8 + Math.random() * 84).toFixed(1)}%;--d:${(3 + Math.random() * 4).toFixed(2)}s;--w:${(-Math.random() * 6).toFixed(2)}s;--x:${(Math.random() * 40 - 20).toFixed(0)}px;--z:${(.5 + Math.random()).toFixed(2)}"></b>`).join('');
    const S = new Map(); // state pegas per kartu

    const dress = () => $$('.card', showroom).forEach(c => {
      const ph = c.querySelector('.ph'), img = ph && ph.querySelector(':scope>img');
      if (!img || ph.querySelector('.m-beam')) return;
      ph.insertAdjacentHTML('afterbegin', `<i class="m-beam"></i><i class="m-shelf"></i><i class="m-dust">${DUST}</i><i class="m-floor"></i>`);
      const refl = img.cloneNode(); refl.className = 'm-refl'; refl.alt = ''; refl.removeAttribute('style');
      const glint = document.createElement('i'); glint.className = 'm-glint';
      glint.style.webkitMaskImage = glint.style.maskImage = `url("${img.currentSrc || img.src}")`;
      ph.append(refl, glint);
      S.set(c, { y: 0, vy: 0, s: 1, vs: 0, rx: 0, vrx: 0, ry: 0, vry: 0, h: 0, vh: 0, ty: 0, ts: 1, trx: 0, try: 0, th: 0 });
    });
    dress(); new MutationObserver(dress).observe(showroom, { childList: true });

    // pegas: kaku & redaman dipilih agar ada sedikit "bounce" yang alami
    const spring = (st, k, v, t, K = .075, D = .8) => { st[v] = st[v] * D + (st[t] - st[k]) * K; st[k] += st[v]; return Math.abs(st[v]) + Math.abs(st[t] - st[k]); };
    let raf3 = 0, t0 = performance.now();
    const place = (c, st) => {
      const ph = c.querySelector('.ph'), img = ph.querySelector(':scope>img'), refl = ph.querySelector('.m-refl'), glint = ph.querySelector('.m-glint');
      if (!img) return;
      const box = { l: img.offsetLeft, t: img.offsetTop, w: img.offsetWidth, h: img.offsetHeight };
      const tf = `translate3d(0,${st.y.toFixed(2)}px,0) perspective(900px) rotateX(${st.rx.toFixed(2)}deg) rotateY(${st.ry.toFixed(2)}deg) scale(${st.s.toFixed(4)})`;
      const rest = st.h < .002 && Math.abs(st.y) < .05 && Math.abs(st.s - 1) < .0005 && Math.abs(st.rx) < .02 && Math.abs(st.ry) < .02;
      img.style.transform = rest ? '' : tf;
      Object.assign(glint.style, { left: box.l + 'px', top: box.t + 'px', width: box.w + 'px', height: box.h + 'px', transform: rest ? '' : tf });
      // pantulan: di bawah kacamata, bergerak berlawanan saat melayang
      Object.assign(refl.style, { left: box.l + 'px', top: box.t + box.h + 6 + 'px', width: box.w + 'px', height: box.h + 'px',
        opacity: (st.h * .22).toFixed(3), transform: `translate3d(0,${(-st.y * .6).toFixed(2)}px,0) perspective(900px) rotateX(${(-st.rx).toFixed(2)}deg) rotateY(${st.ry.toFixed(2)}deg) scale(${st.s.toFixed(4)},${(-st.s).toFixed(4)})` });
      c.style.setProperty('--h', st.h.toFixed(3));
    };
    const tick3 = now => {
      raf3 = 0; let busy = false; const t = (now - t0) / 1000;
      S.forEach((st, c) => {
        if (!c.isConnected) { S.delete(c); return; }
        const on = c.classList.contains('m-on');
        st.th = on ? 1 : 0;
        st.ty = on ? -18 + Math.sin(t * 1.9) * 5 : 0;            // melayang naik-turun
        st.ts = on ? 1.08 : 1;
        if (!on) { st.trx = 0; st.try = 0; }
        let e = spring(st, 'y', 'vy', 'ty') + spring(st, 's', 'vs', 'ts', .07, .78) * 40 +
          spring(st, 'rx', 'vrx', 'trx', .06, .8) + spring(st, 'ry', 'vry', 'try', .06, .8) + spring(st, 'h', 'vh', 'th', .06, .82) * 20;
        place(c, st);
        if (on || e > .02) busy = true;
      });
      if (busy) raf3 = requestAnimationFrame(tick3);
    };
    const kick3 = () => { if (!raf3) raf3 = requestAnimationFrame(tick3); };

    let cur = null;
    showroom.addEventListener('pointermove', e => {
      const c = e.target.closest('.card'); if (!c || !S.has(c)) return;
      if (cur !== c) { cur && cur.classList.remove('m-on'); cur = c; c.classList.add('m-on'); showroom.classList.add('m-any');
        const g = c.querySelector('.m-glint'); g.classList.remove('m-sweep'); void g.offsetWidth; g.classList.add('m-sweep'); }
      const r = c.querySelector('.ph').getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      const st = S.get(c); st.try = (x - .5) * 26; st.trx = (.5 - y) * 16;
      c.style.setProperty('--sx', (x * 100).toFixed(1) + '%'); c.style.setProperty('--sk', ((.5 - x) * 16).toFixed(1) + 'deg');
      kick3();
    });
    showroom.addEventListener('pointerleave', () => { cur && cur.classList.remove('m-on'); cur = null; showroom.classList.remove('m-any'); kick3(); });

    // klik: tirai terbuka → morph ke Detail
    let going = false;
    showroom.addEventListener('click', e => {
      const c = e.target.closest('a.card');
      if (!c || going || e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault(); e.stopPropagation(); going = true;
      const all = $$('.card', showroom), idx = all.indexOf(c), img = c.querySelector('.ph>img');
      all.forEach((o, i) => {
        if (o === c) return;
        const d = i - idx;
        o.animate([{ transform: 'none', opacity: 1 },
          { transform: `translateX(${Math.sign(d) * (180 + Math.abs(d) * 70)}px) perspective(900px) rotateY(${-Math.sign(d) * 35}deg) scale(.86)`, opacity: 0 }],
          { duration: VT ? 480 : 700, delay: Math.abs(d) * 35, easing: 'cubic-bezier(.6,0,.15,1)', fill: 'forwards' });
      });
      [c.querySelector('.meta'), c.querySelector('.tags'), sec.querySelector('.row-head')].forEach(el => el && el.animate(
        [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(12px)' }], { duration: 300, easing: 'ease-in', fill: 'forwards' }));
      // kilau terakhir sebelum berangkat
      const g = c.querySelector('.m-glint'); g.classList.remove('m-sweep'); void g.offsetWidth; g.classList.add('m-sweep');

      if (VT) {
        const st = S.get(c); if (st) { st.ty = -26; }
        img.style.viewTransitionName = 'm-prod';
        try { sessionStorage.setItem('m-vt', 'prod'); } catch (_) {}
        setTimeout(() => { location.href = c.href; }, 460);
        return;
      }
      // Fallback (browser tanpa View Transitions): terbang ke tengah pakai transform saja
      const r = img.getBoundingClientRect();
      const W = Math.min(innerWidth * .52, 760), H = W * r.height / r.width;
      const end = { left: (innerWidth - W) / 2, top: (innerHeight - H) / 2 - 20, width: W, height: H };
      const veil = document.createElement('div'); veil.className = 'm-veil m-veil-soft'; document.body.appendChild(veil);
      veil.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 600, delay: 200, easing: 'ease-in-out', fill: 'forwards' });
      const fly = img.cloneNode(); fly.className = 'm-prod-fly'; fly.removeAttribute('style');
      Object.assign(fly.style, { left: end.left + 'px', top: end.top + 'px', width: W + 'px', height: H + 'px', transformOrigin: '0 0' });
      document.body.appendChild(fly); img.style.visibility = 'hidden';
      const sx = r.width / W, dx = r.left - end.left, dy = r.top - end.top;
      fly.animate([{ transform: `translate(${dx}px,${dy}px) scale(${sx})` }, { transform: `translate(${dx}px,${dy - 24}px) scale(${sx * 1.06})`, offset: .25 }, { transform: 'none' }],
        { duration: 900, easing: 'cubic-bezier(.7,0,.2,1)', fill: 'forwards' });
      try { sessionStorage.setItem('m-prod', JSON.stringify({ src: img.currentSrc || img.src, rect: end, t: Date.now() })); } catch (_) {}
      setTimeout(() => { location.href = c.href; }, 910);
    });
    addEventListener('pageshow', e => {
      if (!e.persisted) return;
      going = false; $$('.m-prod-fly,.m-veil').forEach(x => x.parentNode.removeChild(x));
      $$('.card, .card *, .row-head', sec).forEach(x => { x.getAnimations().forEach(a => a.cancel()); x.style.visibility = ''; x.style.viewTransitionName = ''; });
    });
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
  if (!VT && pdMain && prod && Date.now() - prod.t < 4000) {
    root.classList.add('m-from-fly', 'm-land');
    pdMain.style.opacity = '0';
    const fly = document.createElement('img'); fly.className = 'm-prod-fly'; fly.src = prod.src; fly.alt = '';
    const s = prod.rect; Object.assign(fly.style, { left: s.left + 'px', top: s.top + 'px', width: s.width + 'px', height: s.height + 'px', filter: 'drop-shadow(0 40px 30px rgba(0,0,0,.18))' });
    document.body.appendChild(fly);
    const land = () => {
      const t = pdMain.getBoundingClientRect();
      // kacamata di Detail bisa beda rasio: pakai lebar target, tinggi mengikuti rasio gambar terbang
      const h = t.width * s.height / s.width, top = t.top + (t.height - h) / 2;
      fly.animate([
        { left: s.left + 'px', top: s.top + 'px', width: s.width + 'px', height: s.height + 'px', filter: 'drop-shadow(0 40px 30px rgba(0,0,0,.18))' },
        { left: t.left + 'px', top: top + 'px', width: t.width + 'px', height: h + 'px', filter: 'drop-shadow(0 0 0 rgba(0,0,0,0))' }
      ], { duration: 900, easing: 'cubic-bezier(.65,0,.15,1)', fill: 'forwards' }).onfinish = () => {
        pdMain.style.transition = 'opacity .35s ease'; pdMain.style.opacity = '';
        fly.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 350, fill: 'forwards' }).onfinish = () => fly.parentNode && fly.parentNode.removeChild(fly);
      };
    };
    (pdMain.complete && pdMain.naturalWidth ? Promise.resolve() : new Promise(r => { pdMain.onload = r; setTimeout(r, 1500); })).then(() => requestAnimationFrame(land));
  }

  // ======================================================================
  // 19. AIRBRAKE — klik titik hotspot: kamera zoom ke foto + panel produk
  // ======================================================================
  const air = document.querySelector('.sec.air');
  if (air) {
    const bg = air.querySelector('.bg'), dot = air.querySelector('.dot'), tag = air.querySelector('.tag'), inn = air.querySelector('.in');
    const p = findProduct('airbrake-mx');
    dot.setAttribute('role', 'button'); dot.setAttribute('tabindex', '0'); dot.setAttribute('aria-label', 'Lihat Airbrake MX Goggles');
    const panel = document.createElement('div'); panel.className = 'abs m-hot';
    panel.innerHTML = `<button type="button" class="m-hot-x" aria-label="Tutup">✕</button>
      <span class="m-hot-pill">SALE ${p.discount}% OFF</span><h3>${esc(p.name)}</h3>
      <p>${esc(p.desc)}</p>
      <div class="m-hot-row"><b>${money(p.price)}</b><s>${money(p.base)}</s><span>★ ${p.rating}</span></div>
      <div class="m-hot-sw">${p.lenses.map((l, i) => `<button type="button" title="${l}" class="${i ? '' : 'on'}" style="background:${LENSES[l]}"></button>`).join('')}</div>
      <div class="m-hot-btns"><button type="button" class="m-hot-add">+ Add to chart</button><a href="detail.html?id=${p.id}">View detail</a></div>`;
    inn.appendChild(panel);
    let lens = p.lenses[0];
    // spotlight: gelap di sekeliling, terang di titik fokus
    const vig = document.createElement('i'); vig.className = 'm-vig'; air.querySelector('.shade').after(vig);
    const open = () => {
      const ar = air.getBoundingClientRect(), dr = dot.getBoundingClientRect();
      const fx = dr.left - ar.left + dr.width / 2, fy = dr.top - ar.top + dr.height / 2;
      bg.style.transformOrigin = `${fx - 120}px ${fy + 40}px`;
      air.style.setProperty('--fx', fx + 'px'); air.style.setProperty('--fy', fy + 'px');
      air.classList.add('m-zoom');
      // riak cahaya dari titik
      [0, 180, 360].forEach(d => {
        const ring = document.createElement('i'); ring.className = 'm-ring';
        Object.assign(ring.style, { left: fx + 'px', top: fy + 'px' }); air.appendChild(ring);
        ring.animate([{ transform: 'translate(-50%,-50%) scale(.3)', opacity: .9 }, { transform: 'translate(-50%,-50%) scale(9)', opacity: 0 }],
          { duration: 1400, delay: d, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'both' }).onfinish = () => ring.parentNode && ring.parentNode.removeChild(ring);
      });
    };
    const close = () => air.classList.remove('m-zoom');
    dot.addEventListener('click', () => air.classList.contains('m-zoom') ? close() : open());
    dot.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
    panel.addEventListener('click', e => {
      const sw = e.target.closest('.m-hot-sw button');
      if (sw) { $$('.m-hot-sw button', panel).forEach(b => b.classList.toggle('on', b === sw)); lens = sw.title; }
      if (e.target.closest('.m-hot-x')) close();
      if (e.target.closest('.m-hot-add')) Cart.add(p.id, { lens, size: p.sizes[0] });
    });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
    // keluar dari section → zoom kembali normal
    new IntersectionObserver(es => es.forEach(en => { if (!en.isIntersecting) close(); }), { threshold: .25 }).observe(air);
    void tag;
  }

  // ======================================================================
  // 20. SUTRO — kacamata berputar 3D mengikuti scroll & kursor
  // ======================================================================
  const sutroSec = document.querySelector('.sec.sutro');
  const sg = sutroSec?.querySelector('.sutro-copy img');
  if (sg) {
    sutroSec.classList.add('m-sutro');
    const side = sutroSec.querySelector('.side>img:first-child');
    const v = { sc: 0, mx: 0, my: 0, tmx: 0, tmy: 0, cur: 0 }; let rf = 0;
    const frame = () => {
      rf = 0;
      const r = sutroSec.getBoundingClientRect();
      // -1 (section di bawah layar) … 0 (di tengah) … 1 (di atas)
      v.sc = Math.max(-1, Math.min(1, (r.top + r.height / 2 - innerHeight / 2) / innerHeight));
      v.cur += (v.sc - v.cur) * .1; v.mx += (v.tmx - v.mx) * .08; v.my += (v.tmy - v.my) * .08;
      const ry = v.cur * -38 + v.mx * 18, rx = v.my * -10 + v.cur * 6;
      sg.style.transform = Math.abs(v.cur) < .002 && Math.abs(v.mx) < .002 && Math.abs(v.my) < .002 ? '' : `perspective(900px) translateY(${v.cur * 30}px) rotateY(${ry.toFixed(2)}deg) rotateX(${rx.toFixed(2)}deg) rotateZ(${(v.cur * -4).toFixed(2)}deg)`;
      if (side) side.style.transform = Math.abs(v.cur) < .002 ? '' : `translateY(${(v.cur * 26).toFixed(1)}px) scale(${(1 + Math.abs(v.cur) * .09).toFixed(4)})`;
      if (Math.abs(v.sc - v.cur) > .001 || Math.abs(v.tmx - v.mx) > .001 || Math.abs(v.tmy - v.my) > .001) rf = requestAnimationFrame(frame);
    };
    const go = () => { if (!rf) rf = requestAnimationFrame(frame); };
    addEventListener('scroll', go, { passive: true }); go();
    sutroSec.addEventListener('pointermove', e => { const r = sutroSec.getBoundingClientRect(); v.tmx = (e.clientX - r.left) / r.width - .5; v.tmy = (e.clientY - r.top) / r.height - .5; go(); });
    sutroSec.addEventListener('pointerleave', () => { v.tmx = v.tmy = 0; go(); });
  }
})();
