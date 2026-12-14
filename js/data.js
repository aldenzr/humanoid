// Katalog produk Humanoid — isi mengikuti desain Figma.
// base = harga normal, price = harga jual, discount = label "SALE x% OFF" (0 = tidak sale)
// w/h = ukuran gambar di kartu (sesuai export Figma)
const LENSES = {
  'Blue Lagoon': 'linear-gradient(#84fdff,#bc7ae5)',
  'The Vintage': 'linear-gradient(#af69a7 3%,#ed456e 30%,#fff600)',
  'Orange': 'linear-gradient(#fe4354,#ffc23b)',
  'Sunrise coming': 'linear-gradient(#ffd23b,#ff4b2b)',
  'Red Black': 'linear-gradient(#e3262f,#1b1b1b)'
};
const FILTER_LENSES = ['Blue Lagoon', 'The Vintage', 'Orange'];
const USES = ['Cycling', 'Motorbike', 'Ice Skating', 'Running', 'Casual'];
const SIZES = ['S', 'M', 'L', 'XL'];
const GENDERS = ['Male', 'Female'];
const DISCOUNTS = [15, 30, 50];

const ALL3 = ['Blue Lagoon', 'The Vintage', 'Orange'];
const base = {
  collection: 'Sport Collection', lenses: ALL3, sizes: SIZES, stock: 55, rating: 4.7,
  material: 'Metal', width: 54, height: 44,
  desc: 'A semi-rimless metal frame paired with a high-wrap lens for a wide field of view. Designed for sport and everyday wear, with a bold look, all-day comfort and a choice of three lens colors.'
};
// [id, gambar, w, h, new, sale, uses, genders, sizes, tiers]
const SHOP = [
  ['s1', '07437-nr.webp', 328, 164, 0, 0, ['Cycling', 'Running'], ['Male', 'Female'], ['S', 'M', 'L'], [15]],
  ['s2', '48c8b-nr.webp', 328, 164, 1, 1, ['Cycling', 'Casual'], ['Male'], ['S', 'M'], [15, 30]],
  ['s3', '31d06-nr.webp', 340, 194, 1, 0, ['Cycling', 'Casual'], ['Male', 'Female'], ['S', 'L', 'XL'], [15]],
  ['s4', '1945c.webp', 220, 132, 0, 1, ['Cycling', 'Motorbike'], ['Male'], ['S', 'M', 'L', 'XL'], [15, 50]],
  ['s5', '299f7.webp', 220, 132, 0, 0, ['Cycling', 'Ice Skating'], ['Male', 'Female'], ['S', 'M'], [15]],
  ['s6', 'dd7d3.webp', 220, 132, 1, 1, ['Cycling', 'Motorbike'], ['Male'], ['S', 'XL'], [15, 30]],
  ['s7', 'e014c.webp', 240, 144, 0, 0, ['Cycling', 'Running'], ['Male', 'Female'], ['S', 'M', 'L'], [15]],
  ['s8', '49e9d.webp', 240, 144, 0, 1, ['Cycling', 'Running'], ['Male'], ['S', 'L'], [15, 50]],
  ['s9', 'ddd49.webp', 300, 150, 0, 0, ['Cycling', 'Casual'], ['Male', 'Female'], ['S', 'M'], [15]],
  ['s10', 'c914d.webp', 240, 144, 1, 1, ['Cycling', 'Ice Skating'], ['Male'], ['S', 'M', 'L', 'XL'], [15, 30]],
  ['s11', '9c87c.webp', 240, 144, 0, 1, ['Cycling', 'Casual'], ['Male', 'Female'], ['S', 'XL'], [15]],
  ['s12', '6594a.webp', 240, 144, 0, 0, ['Cycling', 'Running'], ['Male'], ['S', 'M'], [15, 50]],
  ['s13', '9a457.webp', 260, 156, 1, 1, ['Cycling', 'Motorbike'], ['Male', 'Female'], ['S', 'L'], [15, 30]]
].map(([id, img, w, h, isNew, sale, uses, genders, sizes, tiers]) => ({
  ...base, id, img, w, h, isNew, name: 'Humanoid Sport ' + id.slice(1).padStart(2, '0'), price: 89, base: sale ? 128 : 89, discount: sale ? 15 : 0,
  uses, genders, sizes, tiers, use: uses[0]
}));

// Produk yang tidak tampil di grid Shop, tapi dipakai di Detail / Cart (sesuai desain)
const EXTRA = [
  { id: 's14', img: 'e0260-nr.webp', w: 328, h: 164, isNew: 0, name: 'Humanoid Sport 14', price: 89, base: 128, discount: 15 },
  { id: 'mx-01', img: '07437-nr.webp', detailImg: '1945c.webp', w: 328, h: 164, isNew: 0, name: 'Humanoid MX 01', price: 180, base: 210, discount: 15, collection: 'MX Collection' },
  { id: 'mx-02', img: '1945c.webp', w: 220, h: 132, isNew: 0, name: 'Humanoid MX 02', price: 180, base: 210, discount: 15 },
  { id: 'mx-03', img: '299f7.webp', w: 220, h: 132, isNew: 0, name: 'Humanoid MX 03', price: 180, base: 210, discount: 15, lenses: ['Sunrise coming', 'Blue Lagoon', 'Orange'] },
  { id: 'mx-04', img: 'dd7d3.webp', w: 220, h: 132, isNew: 0, name: 'Humanoid MX 04', price: 180, base: 210, discount: 15, lenses: ['Red Black', 'Blue Lagoon', 'Orange'] },
  { id: 'mx-05', img: '48c8b-nr.webp', w: 328, h: 164, isNew: 0, name: 'Humanoid MX 05', price: 180, base: 210, discount: 15 }
].map(p => ({ ...base, uses: ['Motorbike'], genders: GENDERS, tiers: [15], use: 'Motorbike', hidden: true, ...p }));

const PRODUCTS = [...SHOP, ...EXTRA];
// Koleksi banner (Shop Now di Home/Shop) → produk yang ditampilkan
const COLLECTIONS = { 'Lunar New Year Collection': ['s1', 's4', 's7', 's10', 's13'], 'Golf Collection': ['s3', 's8', 's11', 's12'] };
// old product ids (earlier links, carts saved in the browser) keep working
const OLD_IDS = { 'airbrake-mx': 'mx-01', 'frogskins-hybrid': 'mx-02', 'airbrake-50th': 'mx-03', 'oframe-mx': 'mx-04', 'bxtr-motogp': 'mx-05' };
const findProduct = id => PRODUCTS.find(p => p.id === (OLD_IDS[id] || id));

// Isi keranjang contoh (seperti desain Cart) saat pertama kali dibuka
const DEMO_CART = [
  { id: 'mx-01', lens: 'The Vintage', size: 'L', qty: 1, sel: true },
  { id: 'mx-02', lens: 'Blue Lagoon', size: 'L', qty: 1, sel: false },
  { id: 'mx-03', lens: 'Sunrise coming', size: 'L', qty: 1, sel: false },
  { id: 'mx-04', lens: 'Red Black', size: 'L', qty: 1, sel: false },
  { id: 'mx-05', lens: 'Blue Lagoon', size: 'L', qty: 1, sel: false }
];

// Kode diskon yang bisa dipakai di checkout
const PROMO_CODES = { HUMANOID10: 0.10, LUNAR15: 0.15 };

// Versi kecil (800px) untuk kartu/daftar — foto besar 2000px hanya untuk halaman Detail
const SM_IMG = new Set(['07437-nr.webp', '48c8b-nr.webp', '31d06-nr.webp', 'e0260-nr.webp']);
const sm = n => SM_IMG.has(n) ? 'sm/' + n : n;
