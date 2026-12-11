// Lens colour preview on product cards (try-out; remove this file, its <script> tags and the
// "lens-cards (try-out)" CSS block in app.css to undo).
// Hover a colour dot (tap on touch screens) → the lenses in that card's photo take the colour:
// one shared WebGL canvas tints the photo with the lens mask (same look as the product page),
// the result is cached as an image and revealed in the card like liquid filling the lens,
// with a glint across the glasses. Leaving the card brings the original colour back.
(() => {
  if (typeof LENS_META === 'undefined' || typeof LENSES === 'undefined') return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)');

  // ---------- one shared renderer ----------
  const VS = 'attribute vec2 p;varying vec2 uv;void main(){uv=p*.5+.5;uv.y=1.-uv.y;gl_Position=vec4(p,0,1);}';
  const FS = `precision highp float;varying vec2 uv;
uniform sampler2D uI,uM,uA;uniform float uL;uniform vec4 uBx;
float gy(vec2 q){return clamp((q.y-uBx.y)/(uBx.w-uBx.y),0.,1.);}
vec3 tint(vec3 c,vec2 q){
  float L=dot(c,vec3(.2126,.7152,.0722)),r=L/uL;
  vec3 t=texture2D(uA,vec2(gy(q),.5)).rgb;
  float mx=max(c.r,max(c.g,c.b)),mn=min(c.r,min(c.g,c.b)),S=(mx-mn)/(mx+1e-4);
  vec3 b=t*clamp(.25+.75*r,.2,1.7)+max(r-1.,0.)*.35;
  float sp=smoothstep(.72,.97,L)*smoothstep(.4,.12,S);
  return clamp(mix(b,vec3(L),sp),0.,1.);}
void main(){vec4 o=texture2D(uI,uv);float m=texture2D(uM,uv).r;gl_FragColor=vec4(mix(o.rgb,tint(o.rgb,uv),m)*o.a,o.a);}`;
  let gl = null, cv = null, U = {};
  const initGL = () => {
    if (gl) return gl;
    cv = document.createElement('canvas');
    gl = cv.getContext('webgl', { premultipliedAlpha: true, preserveDrawingBuffer: true, alpha: true, antialias: false });
    if (!gl) throw new Error('no webgl');
    const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
    const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); gl.useProgram(pr);
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const pl = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(pl); gl.vertexAttribPointer(pl, 2, gl.FLOAT, false, 0, 0);
    ['uI', 'uM', 'uA', 'uL', 'uBx'].forEach(k => { U[k] = gl.getUniformLocation(pr, k); });
    gl.uniform1i(U.uI, 0); gl.uniform1i(U.uM, 1); gl.uniform1i(U.uA, 2);
    return gl;
  };
  const tex = (unit, src) => {
    const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t);
    [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(([k, v]) => gl.texParameteri(gl.TEXTURE_2D, k, v));
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); return t;
  };
  // lens gradient (CSS) → 256×1 strip, same as the product page
  const grad = l => {
    const c = document.createElement('canvas'); c.width = 256; c.height = 1; const x = c.getContext('2d');
    const s = [...LENSES[l].matchAll(/(#[0-9a-f]{6})(?:\s+([\d.]+)%)?/gi)].map(m => [m[1], m[2] == null ? null : m[2] / 100]);
    s.forEach((v, i) => { if (v[1] == null && (i === 0 || i === s.length - 1)) v[1] = i ? 1 : 0; });
    for (let i = 1; i < s.length - 1; i++) if (s[i][1] == null) { let j = i; while (s[j][1] == null) j++; s[i][1] = s[i - 1][1] + (s[j][1] - s[i - 1][1]) / (j - i + 1); }
    const g = x.createLinearGradient(0, 0, 256, 0); s.forEach(([col, p]) => g.addColorStop(Math.min(1, Math.max(0, p)), col));
    x.fillStyle = g; x.fillRect(0, 0, 256, 1); return c;
  };
  const load = src => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
  const bitmap = (im, w) => window.createImageBitmap ? createImageBitmap(im, { resizeWidth: w, resizeHeight: Math.round(w * im.naturalHeight / im.naturalWidth), resizeQuality: 'high' }).catch(() => im) : Promise.resolve(im);
  // the colour already in the photo (shown as-is, no tint)
  const photoLens = name => { const d = LENS_META[name].d; const best = Object.keys(d).sort((a, b) => d[a] - d[b])[0]; return d[best] <= 45 ? best : null; };

  // renders are serialised (one canvas) and cached per photo + colour
  const cache = new Map(); let queue = Promise.resolve();
  const tinted = (name, lens, width) => {
    const key = name + '|' + lens;
    if (!cache.has(key)) cache.set(key, queue = queue.then(async () => {
      initGL();
      const [im, mk] = await Promise.all([load('assets/' + name), load('assets/lm/lm-' + name + '?v=3')]);
      const w = Math.min(im.naturalWidth, Math.max(320, Math.round(width))), h = Math.round(w * im.naturalHeight / im.naturalWidth);
      const [bi, bm] = await Promise.all([bitmap(im, w), bitmap(mk, Math.min(mk.naturalWidth, w))]);
      cv.width = w; cv.height = h; gl.viewport(0, 0, w, h);
      const t = [tex(0, bi), tex(1, bm), tex(2, grad(lens))];
      const m = LENS_META[name]; gl.uniform1f(U.uL, m.L); gl.uniform4f(U.uBx, ...m.b);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      const url = await new Promise(r => cv.toBlob(b => r(b ? URL.createObjectURL(b) : cv.toDataURL()), 'image/webp', .9));
      t.forEach(x => gl.deleteTexture(x));
      const pre = new Image(); pre.src = url; await pre.decode().catch(() => {});
      return url;
    }).catch(() => null));
    return cache.get(key);
  };

  // ---------- card behaviour ----------
  const nameOf = img => { const f = (img.dataset.full || img.src).split('/').pop().split('?')[0]; return LENS_META[f] ? f : null; };
  const lensesOf = card => [...card.querySelectorAll('.sws i[title]')].map(i => i.title).filter(l => LENSES[l]);
  const warm = card => {
    const img = card.querySelector('.ph>img.pimg'), name = img && nameOf(img); if (!name || card._lcWarm) return;
    card._lcWarm = true; const w = img.offsetWidth * Math.min(2, devicePixelRatio || 1);
    const pl = photoLens(name); lensesOf(card).forEach(l => l !== pl && tinted(name, l, w));
  };
  // the overlay copies the photo's classes and box, so the card's hover tilt/scale applies to it too
  const layer = (img, url) => {
    const o = img.cloneNode(false); o.removeAttribute('data-full'); o.alt = ''; o.setAttribute('aria-hidden', 'true'); o.classList.add('lc-tint'); o.src = url;
    Object.assign(o.style, { position: 'absolute', left: img.offsetLeft + 'px', top: img.offsetTop + 'px', margin: 0, pointerEvents: 'none' });
    img.after(o); return o;
  };
  const glint = (o, url, lens) => {
    const col = LENSES[lens].match(/#[0-9a-f]{6}/gi) || ['#ffffff'];
    // an <img> with the photo's classes, so it tilts and scales with the card exactly like the photo
    const g = o.cloneNode(false); g.classList.remove('lc-tint'); g.classList.add('lc-glint');
    g.src = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
    Object.assign(g.style, {
      background: `linear-gradient(100deg,transparent 36%,${col[0]}55 45%,rgba(255,255,255,.9) 50%,${col[col.length - 1]}55 55%,transparent 64%) 0 0/300% 100% no-repeat` });
    g.style.webkitMaskImage = g.style.maskImage = `url("${url}")`;
    o.after(g);
    g.animate([{ backgroundPosition: '100% 0', opacity: 1 }, { backgroundPosition: '0% 0', opacity: 1, offset: .85 }, { backgroundPosition: '0% 0', opacity: 0 }],
      { duration: 900, delay: 260, easing: 'cubic-bezier(.3,.6,.2,1)', fill: 'both' }).onfinish = () => g.remove();
  };
  const clearOld = (card, keep) => card.querySelectorAll('.lc-tint').forEach(o => { if (o !== keep) o.remove(); });
  // liquid reveal from the side of the dot that was hovered
  const reveal = (o, dot) => {
    if (reduce) return o.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160, fill: 'backwards' });
    const r = o.getBoundingClientRect(), d = dot.getBoundingClientRect();
    const x = Math.max(0, Math.min(100, (d.left + d.width / 2 - r.left) / r.width * 100)), y = 112;
    return o.animate([{ clipPath: `circle(0% at ${x}% ${y}%)` }, { clipPath: `circle(150% at ${x}% ${y}%)` }], { duration: 700, easing: 'cubic-bezier(.33,0,.2,1)', fill: 'backwards' });
  };
  const setDot = (card, dot) => {
    const sw = card.querySelector('.sws'); sw.classList.toggle('lc-act', !!dot);
    sw.querySelectorAll('i').forEach(i => i.classList.toggle('lc-on', i === dot));
  };

  let tok = 0;
  const preview = async (card, dot) => {
    const img = card.querySelector('.ph>img.pimg'), name = img && nameOf(img); if (!name) return;
    const lens = dot.title; if (card._lcLens === lens) return;
    card._lcLens = lens; setDot(card, dot); const my = ++tok; card._lcTok = my;
    if (lens === photoLens(name)) return restore(card, true);
    const url = await tinted(name, lens, img.offsetWidth * Math.min(2, devicePixelRatio || 1));
    if (!url || card._lcTok !== my || card._lcLens !== lens) return;
    const o = layer(img, url); const a = reveal(o, dot);
    if (!reduce) glint(o, url, lens);
    a.finished.then(() => { if (o.isConnected) clearOld(card, o); }, () => {});
  };
  // back to the photo's own colour: the tint drains away
  const restore = (card, keepDot) => {
    card._lcTok = ++tok; if (!keepDot) { card._lcLens = null; setDot(card, null); }
    card.querySelectorAll('.lc-tint').forEach(o => {
      if (o._lcOut) return; o._lcOut = true;
      o.animate([{ opacity: 1 }, { opacity: 0 }], { duration: reduce ? 120 : 420, easing: 'ease-out', fill: 'forwards' }).onfinish = () => o.remove();
    });
  };

  const dotOf = e => e.target.closest && e.target.closest('.pc .sws i[title]');
  document.addEventListener('pointerover', e => {
    const card = e.target.closest && e.target.closest('a.pc'); if (!card) return;
    warm(card);
    const dot = dotOf(e); if (dot && e.pointerType === 'mouse') preview(card, dot);
  });
  document.addEventListener('pointerout', e => {
    const card = e.target.closest && e.target.closest('a.pc');
    if (card && e.pointerType === 'mouse' && !card.contains(e.relatedTarget) && card._lcLens) restore(card);
  });
  // touch: a tap on a dot previews the colour instead of opening the product
  document.addEventListener('click', e => {
    const dot = dotOf(e); if (!dot || fine.matches) return;
    e.preventDefault(); e.stopPropagation();
    const card = dot.closest('a.pc'); warm(card); preview(card, dot);
  }, true);
  // a card that is opened, or a page restored from the back/forward cache, shows its own colour again
  addEventListener('pageshow', () => document.querySelectorAll('a.pc').forEach(c => c._lcLens && restore(c)));
})();
