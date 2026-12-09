// Ganti warna lensa di halaman Detail (WebGL).
// Tiap foto produk punya masker lensa (assets/lm/) → hanya lensa yang berubah warna, frame tetap.
// Warna baru = gradasi pilihan (LENSES) yang dibentuk ulang oleh terang-gelap & pantulan asli foto,
// jadi tetap terlihat seperti kaca sungguhan.
// Animasi: tetesan warna melompat dari tombol warna ke lensa → warna baru menjalar seperti cairan
// dari titik jatuhnya (tepi bergelombang + riak refraksi + pinggiran bercahaya) → kilau menyapu lensa.
const LENS_META = {"07437-nr.webp":{"b":[0.189,0.271,0.8105,0.744],"L":0.5052,"d":{"Blue Lagoon":56,"The Vintage":40,"Orange":46,"Sunrise coming":58,"Red Black":31}},"48c8b-nr.webp":{"b":[0.1375,0.269,0.8625,0.805],"L":0.6353,"d":{"Blue Lagoon":13,"The Vintage":89,"Orange":101,"Sunrise coming":108,"Red Black":83}},"31d06-nr.webp":{"b":[0.196,0.362,0.8035,0.756],"L":0.4532,"d":{"Blue Lagoon":102,"The Vintage":35,"Orange":24,"Sunrise coming":34,"Red Black":48}},"1945c.webp":{"b":[0.1438,0.1328,0.8469,0.8021],"L":0.6253,"d":{"Blue Lagoon":25,"The Vintage":60,"Orange":72,"Sunrise coming":79,"Red Black":60}},"299f7.webp":{"b":[0.0438,0.0469,0.95,0.9193],"L":0.4663,"d":{"Blue Lagoon":98,"The Vintage":23,"Orange":13,"Sunrise coming":22,"Red Black":44}},"dd7d3.webp":{"b":[0.0812,0.1354,0.9219,0.7969],"L":0.2427,"d":{"Blue Lagoon":63,"The Vintage":52,"Orange":61,"Sunrise coming":69,"Red Black":24}},"e014c.webp":{"b":[0.0531,0.2396,0.9359,0.7839],"L":0.7544,"d":{"Blue Lagoon":24,"The Vintage":80,"Orange":92,"Sunrise coming":97,"Red Black":85}},"49e9d.webp":{"b":[0.0391,0.1953,0.9578,0.849],"L":0.564,"d":{"Blue Lagoon":68,"The Vintage":28,"Orange":31,"Sunrise coming":44,"Red Black":33}},"ddd49.webp":{"b":[0.1517,0.0867,0.8467,0.7167],"L":0.3123,"d":{"Blue Lagoon":69,"The Vintage":56,"Orange":59,"Sunrise coming":71,"Red Black":27}},"c914d.webp":{"b":[0.0812,0.25,0.9172,0.7943],"L":0.7273,"d":{"Blue Lagoon":98,"The Vintage":34,"Orange":39,"Sunrise coming":29,"Red Black":75}},"9c87c.webp":{"b":[0.1016,0.2969,0.8969,0.7005],"L":0.4746,"d":{"Blue Lagoon":99,"The Vintage":99,"Orange":99,"Sunrise coming":99,"Red Black":99}},"6594a.webp":{"b":[0.0703,0.237,0.9281,0.7969],"L":0.6322,"d":{"Blue Lagoon":64,"The Vintage":74,"Orange":88,"Sunrise coming":87,"Red Black":88}},"9a457.webp":{"b":[0.0938,0.3099,0.9047,0.724],"L":0.7616,"d":{"Blue Lagoon":37,"The Vintage":69,"Orange":82,"Sunrise coming":84,"Red Black":81}},"e0260-nr.webp":{"b":[0.171,0.291,0.8285,0.784],"L":0.4861,"d":{"Blue Lagoon":88,"The Vintage":25,"Orange":19,"Sunrise coming":32,"Red Black":38}},"b5f7f.webp":{"b":[0.1305,0.112,0.6675,0.855],"L":0.4165,"d":{"Blue Lagoon":94,"The Vintage":28,"Orange":21,"Sunrise coming":32,"Red Black":38}}};

function lensFX(media, name, lenses) {
  const meta = LENS_META[name];
  if (!meta || !media) return null;
  const cv = document.createElement('canvas'); cv.className = 'pdx-lcv'; cv.setAttribute('aria-hidden', 'true');
  if (!window.WebGLRenderingContext) return null;
  // WebGL dibuat MALAS (lazy): tidak ada kerja GPU saat halaman dibuka / animasi mendarat berjalan.
  let gl = null, pr, U = {};
  const best = lenses.slice().sort((a, b) => meta.d[a] - meta.d[b])[0];
  const photo = meta.d[best] <= 45 ? best : null;   // warna lensa di foto asli (null = tidak ada yang mirip)
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const VS = 'attribute vec2 p;varying vec2 uv;void main(){uv=p*.5+.5;uv.y=1.-uv.y;gl_Position=vec4(p,0,1);}';
  const FS = `precision highp float;varying vec2 uv;
uniform sampler2D uI,uM,uA,uB;uniform float uOA,uOB,uP,uS,uL,uT,uAsp,uR;uniform vec4 uBx;uniform vec2 uO;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float gy(vec2 q){return clamp((q.y-uBx.y)/(uBx.w-uBx.y),0.,1.);}
vec3 tint(vec3 c,sampler2D g,vec2 q){
  float L=dot(c,vec3(.2126,.7152,.0722)),r=L/uL;
  vec3 t=texture2D(g,vec2(gy(q),.5)).rgb;
  float mx=max(c.r,max(c.g,c.b)),mn=min(c.r,min(c.g,c.b)),S=(mx-mn)/(mx+1e-4);
  vec3 b=t*clamp(.25+.75*r,.2,1.7)+max(r-1.,0.)*.35;
  float sp=smoothstep(.72,.97,L)*smoothstep(.4,.12,S);
  return clamp(mix(b,vec3(L),sp),0.,1.);
}
void main(){
  vec4 o=texture2D(uI,uv);
  float m0=texture2D(uM,uv).r;
  vec2 a=vec2(uAsp,1.),d2=(uv-uO)*a;float d=length(d2);
  float live=step(.0001,uP)*step(uP,.9999);
  float nz=n(uv*a*6.+uT*.7)*.6+n(uv*a*15.-uT*1.3)*.4;
  float f=uP*uR-(nz-.5)*.09*live;
  float e=d-f,band=exp(-e*e/.0016)*live;
  vec2 dir=d2/max(d,1e-4)/a;
  float rip=sin(e*90.-uT*12.)*smoothstep(.0,-.12,e)*smoothstep(-.3,-.05,e)*live;
  vec2 q=uv-dir*(band*.016+rip*.0025)*m0;
  vec4 s=texture2D(uI,q);float m=texture2D(uM,q).r*m0;
  vec3 c=s.rgb;
  vec3 A=uOA>.5?c:tint(c,uA,q),B=uOB>.5?c:tint(c,uB,q);
  vec3 col=mix(A,B,smoothstep(.01,-.01,e));
  vec3 gB=uOB>.5?c:texture2D(uB,vec2(gy(q),.5)).rgb;
  col+=(gB*.6+.4)*band*.6;
  float sx=(uv.x*uAsp+uv.y*.6)/(uAsp+.6),sp=uS*1.5-.25;
  col+=vec3(1.)*exp(-pow((sx-sp)/.045,2.))*.5*step(.001,uS)*step(uS,.999);
  col+=vec3(1.)*exp(-pow((sx-sp+.09)/.015,2.))*.35*step(.001,uS)*step(uS,.999);
  vec3 res=mix(o.rgb,clamp(col,0.,1.),m);
  gl_FragColor=vec4(res*o.a,o.a);
}`;
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
  const initGL = () => {
    gl = cv.getContext('webgl', { premultipliedAlpha: true, preserveDrawingBuffer: true, alpha: true, antialias: false });
    if (!gl) throw new Error('no webgl');
    pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
    gl.useProgram(pr);
    const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const pl = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(pl); gl.vertexAttribPointer(pl, 2, gl.FLOAT, false, 0, 0);
    ['uI', 'uM', 'uA', 'uB', 'uOA', 'uOB', 'uP', 'uS', 'uL', 'uT', 'uAsp', 'uR', 'uBx', 'uO'].forEach(k => { U[k] = gl.getUniformLocation(pr, k); });
  };
  const tex = (unit, src) => {
    const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); return t;
  };
  // gradasi CSS → tekstur 256×1
  const stops = css => {
    const s = [...css.matchAll(/(#[0-9a-f]{6})(?:\s+([\d.]+)%)?/gi)].map(m => [m[1], m[2] == null ? null : m[2] / 100]);
    s.forEach((x, i) => { if (x[1] == null) { if (i === 0) x[1] = 0; else if (i === s.length - 1) x[1] = 1; } });
    for (let i = 1; i < s.length - 1; i++) if (s[i][1] == null) { let j = i; while (s[j][1] == null) j++; s[i][1] = s[i - 1][1] + (s[j][1] - s[i - 1][1]) / (j - i + 1); }
    return s;
  };
  const gradCv = l => {
    const c = document.createElement('canvas'); c.width = 256; c.height = 1; const x = c.getContext('2d');
    const g = x.createLinearGradient(0, 0, 256, 0); stops(LENSES[l]).forEach(([col, p]) => g.addColorStop(Math.min(1, Math.max(0, p)), col));
    x.fillStyle = g; x.fillRect(0, 0, 256, 1); return c;
  };
  const load = src => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
  const GT = {};
  let iw = 0, ih = 0, asp = 2;
  // gambar didekode & diperkecil di luar thread utama (createImageBitmap) → unggah tekstur ringan
  const bitmap = (im, w) => window.createImageBitmap ? createImageBitmap(im, { resizeWidth: w, resizeHeight: Math.round(w * im.naturalHeight / im.naturalWidth), resizeQuality: 'high' }).catch(() => im) : Promise.resolve(im);
  let readyP = null;
  const boot = () => readyP || (readyP = Promise.all([load(A(name)), load(A('lm/lm-' + name) + '?v=3')]).then(async ([im, mk]) => {
    iw = im.naturalWidth; ih = im.naturalHeight; asp = iw / ih;
    const sc = Math.min(1, 1600 / iw); cv.width = Math.round(iw * sc); cv.height = Math.round(ih * sc);
    const [bi, bm] = await Promise.all([bitmap(im, cv.width), bitmap(mk, Math.min(mk.naturalWidth, cv.width))]);
    // dipecah per frame (kompilasi shader → unggah foto → unggah masker → gradasi → pemanasan)
    // supaya tidak ada satu frame panjang yang terasa tersendat
    const yieldF = () => new Promise(r => requestAnimationFrame(() => r()));
    initGL();
    gl.viewport(0, 0, cv.width, cv.height);
    await yieldF(); tex(0, bi);
    await yieldF(); tex(1, bm);
    gl.uniform1i(U.uI, 0); gl.uniform1i(U.uM, 1); gl.uniform1i(U.uA, 2); gl.uniform1i(U.uB, 3);
    gl.uniform1f(U.uL, meta.L); gl.uniform4f(U.uBx, ...meta.b); gl.uniform1f(U.uAsp, asp);
    await yieldF(); lenses.forEach(l => { GT[l] = gradCv(l); bindGrad(2, l); });
    await yieldF(); render(cur, cur, 1, 0, 0, [.5, .5]);   // shader & tekstur "dipanaskan" sekarang, bukan saat klik
    return true;
  }));
  // siapkan saat browser senggang (setelah animasi mendarat selesai)
  const idle = window.requestIdleCallback || (f => setTimeout(f, 200));
  addEventListener('load', () => setTimeout(() => idle(() => boot().catch(() => {}), { timeout: 3000 }), 2200), { once: true });
  const bindGrad = (unit, l) => { gl.activeTexture(gl.TEXTURE0 + unit); if (!GT[l].t) { GT[l].t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, GT[l].t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, GT[l]); } else gl.bindTexture(gl.TEXTURE_2D, GT[l].t); };
  const render = (from, to, p, s, t, o) => {
    bindGrad(2, from); bindGrad(3, to);
    gl.uniform1f(U.uOA, from === photo ? 1 : 0); gl.uniform1f(U.uOB, to === photo ? 1 : 0);
    gl.uniform1f(U.uP, p); gl.uniform1f(U.uS, s); gl.uniform1f(U.uT, t);
    gl.uniform2f(U.uO, o[0], o[1]);
    const cs = [[meta.b[0], meta.b[1]], [meta.b[2], meta.b[1]], [meta.b[0], meta.b[3]], [meta.b[2], meta.b[3]]];
    gl.uniform1f(U.uR, Math.max(...cs.map(([x, y]) => Math.hypot((x - o[0]) * asp, y - o[1]))) + .06);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };

  // kanvas ditumpuk tepat di atas foto utama (ukuran gambar sebenarnya di dalam kotak object-fit:contain)
  const place = main => {
    const w = main.offsetWidth, h = main.offsetHeight; let dw = w, dh = h;
    if (w / h > asp) dw = h * asp; else dh = w / asp;
    Object.assign(cv.style, { left: main.offsetLeft + (w - dw) / 2 + 'px', top: main.offsetTop + (h - dh) / 2 + 'px', width: dw + 'px', height: dh + 'px' });
    cv.className = 'pdx-lcv ' + [...main.classList].filter(c => c !== 'main' && !c.startsWith('m-')).join(' ');
  };
  const cache = {};
  let cur = photo || lenses[0], job = 0, raf = 0, busy = false;
  const snapshot = l => cache[l] || (cache[l] = new Promise(res => cv.toBlob(b => res(b ? URL.createObjectURL(b) : cv.toDataURL()), 'image/webp', .92)));
  // thumbnail: warna "mengalir" dari foto utama ke tiap thumbnail — isi cair dari atas,
  // berurutan, tombol memantul kecil + kilau. Kecil (±48px) → clip-path murah.
  const flowThumbs = (thumbs, url, l) => {
    const col = (LENSES[l].match(/#[0-9a-f]{6}/gi) || ['#fff']);
    thumbs.forEach((t, i) => {
      const btn = t.parentNode; if (!btn) return;
      btn.querySelectorAll('.pdx-tnew,.pdx-tglint').forEach(x => x.remove());
      if (getComputedStyle(btn).position === 'static') btn.style.position = 'relative';
      const n = t.cloneNode(); n.src = url; n.classList.add('pdx-tnew'); n.removeAttribute('style');
      Object.assign(n.style, { position: 'absolute', left: t.offsetLeft + 'px', top: t.offsetTop + 'px', width: t.offsetWidth + 'px', height: t.offsetHeight + 'px', margin: 0, pointerEvents: 'none' });
      btn.appendChild(n);
      // kilau hanya di bentuk kacamata (mask = gambar), ikut kelas sudut foto (zoom/mirror)
      const gl = document.createElement('i'); gl.className = 'pdx-tglint ' + [...t.classList].join(' ');
      Object.assign(gl.style, { left: n.style.left, top: n.style.top, width: n.style.width, height: n.style.height,
        background: `linear-gradient(100deg,transparent 35%,${col[0]}66 45%,rgba(255,255,255,.95) 50%,${col[col.length - 1]}66 55%,transparent 65%) 0 0/300% 100% no-repeat` });
      gl.style.webkitMaskImage = gl.style.maskImage = `url("${url}")`;
      btn.appendChild(gl);
      const d = 60 + i * 95;
      n.animate([{ clipPath: 'circle(0% at 50% -10%)', translate: '0 -3px' }, { clipPath: 'circle(140% at 50% -10%)', translate: '0 0' }],
        { duration: 720, delay: d, easing: 'cubic-bezier(.33,0,.2,1)', fill: 'backwards' }).onfinish = () => { if (!n.isConnected) return; t.src = url; requestAnimationFrame(() => n.remove()); };
      gl.animate([{ backgroundPosition: '100% 0' }, { backgroundPosition: '0% 0' }], { duration: 650, delay: d + 260, easing: 'cubic-bezier(.3,.6,.2,1)', fill: 'both' }).onfinish = () => gl.remove();
      btn.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.1) translateY(-3px)', offset: .4 }, { transform: 'scale(.97)', offset: .72 }, { transform: 'scale(1)' }],
        { duration: 560, delay: d + 80, easing: 'ease-out' });
    });
  };
  const show = async (main, thumbs, l, tok, anim) => {
    const url = l === photo ? A(name) : await snapshot(l);
    if (tok !== job) return;
    const im = new Image(); im.src = url; try { await im.decode(); } catch (_) {}
    if (tok !== job) return;
    main.src = url;
    if (anim === 'skip') { /* thumbnail sudah dianimasikan bersamaan dengan foto utama */ }
    else if (anim && !reduce) flowThumbs(thumbs, url, l);
    else thumbs.forEach(t => { t.parentNode && t.parentNode.querySelectorAll('.pdx-tnew,.pdx-tglint').forEach(x => x.remove()); t.src = url; });
    try { await main.decode(); } catch (_) {}
    if (tok !== job) return;
    requestAnimationFrame(() => { if (tok !== job) return; cv.style.opacity = '0'; main.style.visibility = ''; busy = false; });
  };

  // titik jatuh tetesan (koordinat uv foto), dari posisi tombol warna di layar
  const dropPoint = from => {
    const r = cv.getBoundingClientRect(), b = meta.b;
    if (!from || !r.width) return [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2];
    const f = from.getBoundingClientRect(), fx = (f.left + f.width / 2 - r.left) / r.width, fy = (f.top + f.height / 2 - r.top) / r.height;
    // titik di dalam lensa yang paling dekat ke arah tombol, sedikit masuk ke dalam
    const cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2;
    const k = (x, a, z) => Math.min(z, Math.max(a, x));
    return [k(cx + (fx - cx) * .55, b[0] + .12 * (b[2] - b[0]), b[2] - .12 * (b[2] - b[0])), k(cy + (fy - cy) * .4, b[1] + .25 * (b[3] - b[1]), b[3] - .3 * (b[3] - b[1]))];
  };
  const droplet = (from, l, x, y, dur) => {
    if (!from) return;
    const f = from.getBoundingClientRect(), sz = f.width;
    const d = document.createElement('i'); d.className = 'pdx-drop';
    Object.assign(d.style, { left: f.left + 'px', top: f.top + 'px', width: sz + 'px', height: sz + 'px', background: LENSES[l] });
    document.body.appendChild(d);
    const dx = x - f.left - sz / 2, dy = y - f.top - sz / 2, lift = Math.min(160, Math.abs(dx) * .25 + 60);
    d.animate([
      { transform: 'translate(0px,0px) scale(1)', borderRadius: '3px' },
      { transform: `translate(${dx * .5}px,${dy * .5 - lift}px) scale(1.25)`, borderRadius: '50%', offset: .45 },
      { transform: `translate(${dx}px,${dy}px) scale(.35)`, borderRadius: '50%' }],
      { duration: dur, easing: 'cubic-bezier(.45,0,.55,1)', fill: 'forwards' }).onfinish = () => d.remove();
    const ring = document.createElement('i'); ring.className = 'pdx-splash';
    Object.assign(ring.style, { left: x - 40 + 'px', top: y - 40 + 'px', borderColor: (LENSES[l].match(/#[0-9a-f]{6}/i) || ['#fff'])[0] });
    document.body.appendChild(ring);
    ring.animate([{ transform: 'scale(.1)', opacity: 0 }, { transform: 'scale(.15)', opacity: 1, offset: .01 }, { transform: 'scale(2.6)', opacity: 0 }],
      { duration: 700, delay: dur - 30, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'both' }).onfinish = () => ring.remove();
  };

  return {
    photo, warm: () => boot().catch(() => {}), get lens() { return cur; }, get busy() { return busy; },
    // langsung tampilkan warna tanpa animasi (mis. saat halaman dibuka)
    async jump(main, thumbs, l) {
      await boot(); const tok = ++job; cur = l;
      if (l === photo) { main.src = A(name); thumbs.forEach(t => { t.src = main.src; }); return; }
      render(l, l, 1, 0, 0, [.5, .5]); await show(main, thumbs, l, tok);
    },
    async set(main, thumbs, l, from) {
      if (l === cur) return;
      await boot();
      const prev = cur; cur = l; const tok = ++job; cancelAnimationFrame(raf); busy = true;
      if (!cv.isConnected) main.parentNode.insertBefore(cv, main.nextSibling);
      place(main); cv.style.opacity = '1';
      // hasil akhir dirender & di-snapshot dulu → thumbnail bisa ikut berganti BERSAMAAN dengan foto utama
      render(l, l, 1, 0, 0, [.5, .5]); const pre = l === photo ? Promise.resolve(A(name)) : snapshot(l);
      render(prev, prev, 1, 0, 0, [.5, .5]); main.style.visibility = 'hidden';
      const o = dropPoint(from), r = cv.getBoundingClientRect();
      const DROP = reduce ? 0 : 380, WAVE = reduce ? 1 : 950, SWEEP = reduce ? 1 : 700;
      if (!reduce) droplet(from, l, r.left + o[0] * r.width, r.top + o[1] * r.height, DROP);
      if (!reduce) cv.animate([{ scale: '1' }, { scale: '.985', offset: .2 }, { scale: '1.012', offset: .55 }, { scale: '1' }],
        { duration: 900, delay: DROP - 40, easing: 'cubic-bezier(.3,.7,.3,1)' });
      let tdone = false;
      if (!reduce) setTimeout(async () => {
        const url = await pre; if (tok !== job) return;
        const im = new Image(); im.src = url; try { await im.decode(); } catch (_) {}
        if (tok !== job) return; tdone = true; flowThumbs(thumbs, url, l);
      }, DROP + WAVE * .35);
      const t0 = performance.now() + DROP;
      const eo = x => 1 - Math.pow(1 - x, 3), eio = x => x < .5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
      const step = now => {
        if (tok !== job) return;
        const t = now - t0, p = Math.min(1, Math.max(0, t / WAVE)), s = Math.min(1, Math.max(0, (t - WAVE * .75) / SWEEP));
        render(prev, l, p <= 0 ? 0 : eo(p), s <= 0 || s >= 1 ? 0 : eio(s), now / 1000, o);
        if (s < 1) raf = requestAnimationFrame(step);
        else { render(l, l, 1, 0, 0, o); show(main, thumbs, l, tok, tdone ? 'skip' : true); }
      };
      raf = requestAnimationFrame(step);
    },
    // dipanggil sebelum ganti sudut foto: selesaikan transisi seketika
    finish(main, thumbs) {
      if (!busy) return; const tok = ++job; cancelAnimationFrame(raf);
      render(cur, cur, 1, 0, 0, [.5, .5]); show(main, thumbs, cur, tok);
      cv.style.opacity = '0'; main.style.visibility = '';
    }
  };
}
