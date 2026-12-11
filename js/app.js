// Logika bersama: navbar, footer, keranjang, wishlist, order, search, toast.
// View Transition lintas halaman bisa dibatalkan browser (mis. URL diketik langsung) — itu normal, jangan jadi error
['pageswap', 'pagereveal'].forEach(ev => addEventListener(ev, e => {
  const vt = e.viewTransition; if (vt) ['ready', 'finished', 'updateCallbackDone'].forEach(k => vt[k] && vt[k].catch(() => {}));
}));
addEventListener('pagereveal', e => {
  if (!e.viewTransition) return;
  // tetap terpasang: kalau dilepas, animasi CSS bawaan (judul/nav) akan diputar ulang
  document.documentElement.classList.add('m-arrive-vt');
});
// navbar: garis bawah langsung pindah ke link yang diklik (umpan balik instan saat halaman berikut dimuat)
document.addEventListener('click', e => {
  const a = e.target.closest('.nav .links a'); if (!a || a.classList.contains('on') || e.metaKey || e.ctrlKey || e.shiftKey) return;
  a.parentElement.querySelectorAll('a.on').forEach(x => x.classList.remove('on')); a.classList.add('on');
});
const A = n => `assets/${n}`;
const money = n => '$' + Number(n).toFixed(2);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const qs = k => new URLSearchParams(location.search).get(k);

// ---------- storage ----------
const store = {
  get(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }
};

// ---------- cart ----------
// item: { id, lens, size, qty, sel }  — sel = dicentang untuk checkout
const Cart = {
  // Pertama kali dibuka: keranjang berisi contoh seperti desain
  items() { return store.get('hm_cart_v2', DEMO_CART).filter(i => findProduct(i.id)); },
  save(items) { store.set('hm_cart_v2', items); updateBadges(); document.dispatchEvent(new Event('cartchange')); },
  count() { return this.items().reduce((s, i) => s + i.qty, 0); },
  add(id, opts = {}) {
    const p = findProduct(id); if (!p) return;
    const lens = opts.lens || p.lenses[0], size = opts.size || p.sizes[0], qty = opts.qty || 1;
    const items = this.items();
    const hit = items.find(i => i.id === id && i.lens === lens && i.size === size);
    if (hit) { hit.qty = Math.min(99, hit.qty + qty); hit.sel = true; } else items.push({ id, lens, size, qty, sel: true });
    this.save(items);
    if (!opts.silent) toast(`${p.name} added to cart`, 'cart.html', 'View cart');
  },
  update(idx, patch) { const it = this.items(); if (!it[idx]) return; Object.assign(it[idx], patch); it[idx].qty = Math.max(1, Math.min(99, it[idx].qty)); this.save(it); },
  remove(idx) { const it = this.items(); it.splice(idx, 1); this.save(it); },
  selected() { return this.items().filter(i => i.sel !== false); },
  removeSelected() { this.save(this.items().filter(i => i.sel === false).map(i => ({ ...i, sel: true }))); },
  totals(items = this.selected()) {
    const lines = items.map(i => ({ ...i, p: findProduct(i.id) }));
    // Sesuai desain: subtotal = harga jual, discount = total hemat (info), total = subtotal
    const subtotal = lines.reduce((s, l) => s + l.p.price * l.qty, 0);
    const discount = lines.reduce((s, l) => s + (l.p.base - l.p.price) * l.qty, 0);
    return { lines, subtotal, discount, total: subtotal, qty: lines.reduce((s, l) => s + l.qty, 0) };
  }
};

// ---------- wishlist ----------
const Wish = {
  ids() { return store.get('hm_wish', []).filter(findProduct); },
  has(id) { return this.ids().includes(id); },
  set(id, on, quiet) {
    const ids = this.ids().filter(x => x !== id);
    store.set('hm_wish', on ? [...ids, id] : ids);
    updateBadges();
    document.querySelectorAll(`[data-wish="${id}"]`).forEach(b => b.classList.toggle('on', on));
    document.dispatchEvent(new Event('wishchange'));
    if (!quiet) toast(on ? 'Saved to wishlist' : 'Removed from wishlist', on ? 'wishlist.html' : null, 'View');
  },
  toggle(id) { const on = !this.has(id); this.set(id, on); return on; }
};

// ---------- orders ----------
const Orders = {
  all() { return store.get('hm_orders', []); },
  get(id) { return this.all().find(o => o.id === id); },
  save(o) { const all = this.all().filter(x => x.id !== o.id); all.unshift(o); store.set('hm_orders', all); }
};

// ---------- toast ----------
function toast(msg, href, label) {
  let t = document.querySelector('.toast');
  if (!t) { t = document.createElement('div'); t.className = 'toast'; document.body.appendChild(t); }
  t.innerHTML = `<span>${esc(msg)}</span>${href ? `<a href="${href}">${label}</a>` : ''}`;
  t.classList.add('show');
  clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 2600);
}

// ---------- navbar ----------
// data-nav="overlay" (di atas foto, teks putih) atau "light" (bar putih)
function renderNav() {
  const nav = document.querySelector('[data-nav]'); if (!nav) return;
  const page = document.body.dataset.page, theme = nav.dataset.nav || 'light';
  const link = (href, label, key) => `<a href="${href}"${page === key ? ' class="on"' : ''}>${label}</a>`;
  nav.className = `nav nav-${theme}`;
  nav.innerHTML = `
    <button class="m-ic m-burger" type="button" data-menu-open hidden aria-label="Menu">${MI.burger}</button>
    <button class="m-ic m-srch" type="button" data-search-open hidden aria-label="Search"><img src="${A('8f56c.svg')}" alt="" width="24" height="24"></button>
    <a class="logo" href="index.html" aria-label="Humanoid, home">${LOGO}</a>
    <div class="links up">${link('product.html', 'Shop', 'shop')}${link('contact.html', 'Contact', 'contact')}${link('about.html', 'About', 'about')}</div>
    <div class="right">
      <a class="ic" href="wishlist.html" title="Wishlist"><img src="${A('986ad.svg')}" alt="Wishlist" width="20" height="20"><b data-wish-count hidden></b></a>
      <button class="ic" type="button" data-search-open title="Search"><img src="${A('8f56c.svg')}" alt="Search" width="20" height="20"></button>
      <a class="ic" href="account.html" title="Account"><img src="${A('e8437.svg')}" alt="Account" width="20" height="20"></a>
      <a class="ic" href="cart.html" title="Cart"><img src="${A('961dd.svg')}" alt="Cart" width="20" height="20"><b data-cart-count hidden></b></a>
    </div>`;
}

// ---------- mobile menu (hanya tampil di layar <768px; di desktop elemen tetap [hidden]) ----------
const MI = {
  burger: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M3 5h18M3 12h18M3 19h18" stroke="currentColor" stroke-width="2"/></svg>',
  x: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="1.8"/></svg>'
};
function setupMenu() {
  const page = document.body.dataset.page;
  const m = document.createElement('div');
  m.className = 'm-menu'; m.hidden = true; m.setAttribute('data-lenis-prevent', '');
  m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); m.setAttribute('aria-label', 'Menu');
  const l = (href, label, key, ic) => `<a href="${href}"${page === key ? ' class="on"' : ''}>${ic ? `<img src="${A(ic)}" alt="" width="24" height="24">` : ''}${label}</a>`;
  m.innerHTML = `<button class="m-ic m-x" type="button" data-menu-close aria-label="Close menu">${MI.x}</button>
    <div class="m-links up">${l('product.html', 'Shop', 'shop')}${l('contact.html', 'Contact', 'contact')}${l('about.html', 'About', 'about')}${l('wishlist.html', 'Favorite', 'wishlist', '986ad.svg')}${l('account.html', 'Account', 'account', 'e8437.svg')}</div>
    <label class="m-cur"><span>UNITED STATES ( US $ )</span><img src="${A('51188.svg')}" alt="" width="20" height="20">
      <select aria-label="Country / currency"><option>UNITED STATES ( US $ )</option><option>INDONESIA ( IDR )</option></select></label>`;
  document.body.appendChild(m);
  const sel = m.querySelector('select');
  sel.addEventListener('change', () => { m.querySelector('.m-cur span').textContent = sel.value; });
  const lock = on => document.documentElement.classList.toggle('m-lock', on);
  const open = () => { m.hidden = false; requestAnimationFrame(() => m.classList.add('open')); lock(true); };
  const close = () => { if (!m.classList.contains('open')) return; m.classList.remove('open'); lock(false); setTimeout(() => { if (!m.classList.contains('open')) m.hidden = true; }, 350); };
  document.addEventListener('click', e => {
    if (e.target.closest('[data-menu-open]')) open();
    else if (e.target.closest('[data-menu-close]')) close();
    else if (e.target.closest('[data-search-open]')) close();
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  addEventListener('resize', () => { if (innerWidth > 767) close(); });
}

// ---------- footer ----------
const PAY_ICONS = [['full', '0ee03.svg', 'Visa'], ['full', '2d464.svg', 'Amex'], ['37.5% 2.86% 4.17% 11.43%', 'ecbdd.svg', 'Discover'],
  ['20.83% 17.14% 21.64% 18.57%', 'e7df3.svg', 'Mastercard'], ['21.77% 17.29% 20.71% 18.42%', '83c92.svg', 'Maestro'],
  ['13.14% 21.43% 14.29% 21.43%', '569ae.svg', 'PayPal'], ['20.83% 18.29% 21.56% 18.57%', 'b352e.svg', 'UnionPay']];
const payIcons = (skip = []) => `<div class="pms">${PAY_ICONS.filter(x => !skip.includes(x[2])).map(([i, s, a]) =>
  `<div class="pm"><img ${i === 'full' ? 'class="full"' : `style="--i:${i}"`} src="${A(s)}" alt="${a}"></div>`).join('')}</div>`;

// text logo (vector wordmark, sharp at any size; colour follows the text colour)
const LOGO = '<svg class="wm" viewBox="45 42 355 39" aria-hidden="true" focusable="false"><path d="M48.8 42V81M48.8 55.8H80.4A4.6 4.6 0 0 1 85.0 60.4V81M97.6 52V72.60000000000001A4.6 4.6 0 0 0 102.2 77.2H128.4A4.6 4.6 0 0 0 133.0 72.6V52M145.6 81V60.4A4.6 4.6 0 0 1 150.2 55.8H190.4A4.6 4.6 0 0 1 195.0 60.4V81M170.6 55.8V81M205 55.8H237.6A4.6 4.6 0 0 1 242.2 60.4V72.60000000000001A4.6 4.6 0 0 1 237.6 77.2H213.2A4.6 4.6 0 0 1 208.6 72.6V71.1A4.6 4.6 0 0 1 213.2 66.5H242.2M255 81V60.4A4.6 4.6 0 0 1 259.6 55.8H285.0A4.6 4.6 0 0 1 289.6 60.4V81M306.40000000000003 55.8H331.59999999999997A4.6 4.6 0 0 1 336.2 60.4V72.60000000000001A4.6 4.6 0 0 1 331.6 77.2H306.40000000000003A4.6 4.6 0 0 1 301.8 72.6V60.4A4.6 4.6 0 0 1 306.4 55.8ZM349 52V81M396.6 42V72.60000000000001A4.6 4.6 0 0 1 392.0 77.2H366.0A4.6 4.6 0 0 1 361.4 72.6V60.4A4.6 4.6 0 0 1 366.0 55.8H396.6" fill="none" stroke="currentColor" stroke-width="7.6" stroke-linejoin="round"/><g fill="currentColor"><rect x="345" y="42" width="8" height="7" rx="1"/></g></svg>';

function renderFooter() {
  const f = document.querySelector('[data-foot]'); if (!f) return;
  f.className = 'sec foot';
  f.innerHTML = `<div class="in">
    <img class="abs" src="${A('f3eb0.svg')}" alt="" style="left:1137px;top:277px;width:263px;height:216px">
    <img class="abs" src="${A('9da0a.svg')}" alt="" style="left:44px;top:277px;width:263px;height:216px">
    <p class="abs big" role="img" aria-label="Humanoid">${LOGO}</p>
    <div class="abs ftop"><span>Humanoid 2025 @All Rights Reserved</span>
      <div class="fl up"><a href="product.html">Shop</a><a href="contact.html">Contact</a><a href="about.html">About</a></div></div>
    <p class="abs fcopy">Humanoid redefines eyewear with bold design, everyday comfort, and future ready style. <br>More than just glasses it’s a statement.</p>
    <div class="abs fbot">
      <form class="nl" data-newsletter><span>Join Our News Letter</span>
        <label><input type="email" required placeholder="Enter your email address"><button type="submit" aria-label="Subscribe"><img src="${A('3f09a.svg')}" alt="" width="16" height="16"></button></label></form>
      <div class="pay"><span>Secure Payment</span>${payIcons()}</div>
    </div></div>`;
  f.querySelector('[data-newsletter]').addEventListener('submit', e => {
    e.preventDefault();
    const inp = e.target.querySelector('input'), subs = store.get('hm_newsletter', []);
    if (!subs.includes(inp.value)) subs.push(inp.value);
    store.set('hm_newsletter', subs);
    inp.value = ''; toast('Thanks! You are subscribed to our newsletter.');
  });
}

function updateBadges() {
  const c = Cart.count(), w = Wish.ids().length;
  document.querySelectorAll('[data-cart-count]').forEach(b => { b.textContent = c; b.hidden = !c; });
  document.querySelectorAll('[data-wish-count]').forEach(b => { b.textContent = w; b.hidden = !w; });
}

// ---------- search overlay ----------
const matches = (p, q) => [p.name, p.collection, ...p.uses, ...p.lenses].join(' ').toLowerCase().includes(q);
function setupSearch() {
  const ov = document.createElement('div');
  ov.className = 'search-ov';
  ov.innerHTML = `<form class="search-box" action="product.html">
    <img src="${A('8f56c.svg')}" alt="" width="20" height="20">
    <input name="q" type="search" placeholder="Search glasses, collections, sports…" autocomplete="off">
    <button type="button" data-search-close>Close</button>
    <button class="m-ic m-sx" type="button" data-search-close hidden aria-label="Close search">${MI.x}</button></form><div class="search-res"></div>
    <div class="m-pop" hidden><b>Popular</b>${['Holbrook XS (Youth Fit)', 'Inner Spark Collection', 'Encoder Strike Inner'].map(t => `<a href="product.html?q=${encodeURIComponent(t)}">${t}</a>`).join('')}</div>`;
  document.body.appendChild(ov);
  const inp = ov.querySelector('input'), res = ov.querySelector('.search-res');
  const mq = matchMedia('(max-width:767px)'), ph = inp.placeholder;
  const close = () => { ov.classList.remove('show'); document.documentElement.classList.remove('m-slock'); };
  document.addEventListener('click', e => {
    if (e.target.closest('[data-search-open]')) {
      inp.placeholder = mq.matches ? 'Search...' : ph;
      ov.classList.add('show'); if (mq.matches) document.documentElement.classList.add('m-slock');
      setTimeout(() => inp.focus(), 30);
    }
    else if (e.target.closest('[data-search-close]') || e.target === ov) close();
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  inp.addEventListener('input', () => {
    const q = inp.value.trim().toLowerCase();
    ov.classList.toggle('has-q', !!q);
    const hits = q ? PRODUCTS.filter(p => !p.hidden && matches(p, q)).slice(0, 6) : [];
    res.innerHTML = !q ? '' : hits.length ? hits.map(p => `<a href="detail.html?id=${p.id}"><img src="${A(sm(p.img))}" alt=""><span>${esc(p.name)}<small>${esc(p.collection)}</small></span><b>${money(p.price)}</b></a>`).join('')
      : `<p>No products found for “${esc(inp.value)}”.</p>`;
  });
}

// ---------- product card (Shop, Detail "You may also like", Wishlist) ----------
const tagsHtml = p => `${p.isNew ? '<b>New</b>' : ''}${p.discount ? `<b class="sale">SALE ${p.discount}% OFF</b>` : ''}`;
function productCard(p) {
  return `<a class="pc" href="detail.html?id=${p.id}">
    <div class="ph"><img class="pimg" src="${A(sm(p.img))}" data-full="${A(p.img)}" decoding="async" style="width:${p.w}px;height:${p.h}px" alt="${esc(p.name)}">
      <div class="tags">${tagsHtml(p)}</div>
      <button type="button" class="bm${Wish.has(p.id) ? ' on' : ''}" data-wish="${p.id}" aria-label="Save to wishlist"><img src="${A('96009.svg')}" width="20" height="20" alt=""></button>
      <button type="button" class="add" data-add="${p.id}"><img src="${A('bc2e4.svg')}" width="16" height="16" alt="">Add to chart</button></div>
    <div class="pi"><div class="sws">${FILTER_LENSES.map(l => `<i title="${l}" style="background:${LENSES[l]}"></i>`).join('')}</div>
      <div><small>${esc(p.collection)}</small>${esc(p.name)}<div>${money(p.price)}${p.discount ? `<s>${money(p.base)}</s>` : ''}</div></div></div></a>`;
}

document.addEventListener('click', e => {
  const w = e.target.closest('[data-wish]'), a = e.target.closest('[data-add]');
  if (w) { e.preventDefault(); Wish.toggle(w.dataset.wish); }
  if (a) { e.preventDefault(); Cart.add(a.dataset.add); }
});

window.addEventListener('storage', updateBadges);
renderNav(); renderFooter(); setupSearch(); setupMenu(); updateBadges();
