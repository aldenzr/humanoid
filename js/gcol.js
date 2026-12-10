// "Players Collection": a full-body model whose outfit follows the category of the featured item
// (same categories as "Shop by category"). Auto-advances like the Sutro Lite Players section:
// - autoplay every 5s, timed by hidden progress bars (pause on hover / focus / off screen);
// - previous / next items wait faint on the left / right of the model; on a change the next pair slides
//   in (with a motion trail) and lands on the model's face while the outfit dissolves into the new one
//   (Sutro "liquid" WebGL), and the pair the model wore slides out to the other side;
// - category / name / price change with Sutro's word wave.
// When idle the real <img> elements are shown; without WebGL (or with reduced motion) it cross-fades.
(() => {
  const sec = document.getElementById('gcol'); if (!sec || typeof findProduct !== 'function') return;
  // category, outfit image, product id, product image, item box in the image (x0,y0,x1,y1), image size, lens accent color
  const LIST = [
    ['Cycling', 'cycling', 'cycling outfit', 's1', '07437-nr.webp', [310, 218, 1689, 786], [2000, 1000], [1, .28, .62], [308, 183, 127]],
    ['Motorbike', 'moto', 'motocross outfit and helmet', 'airbrake-50th', '299f7.webp', [42, 31, 1236, 736], [1280, 768], [1, .42, .1], [307, 196, 125]],
    ['Ice skating', 'skate', 'winter skating outfit', 's10', 'c914d.webp', [21, 77, 618, 306], [640, 384], [1, .62, .12], [299, 166, 118]],
    ['Running', 'run', 'running outfit', 's2', '48c8b-nr.webp', [199, 207, 1800, 811], [2000, 1000], [.25, .75, 1], [302, 158, 134]],
    ['Casual', 'casual', 'casual outfit', 's11', '9c87c.webp', [21, 97, 618, 287], [640, 384], [.85, .6, .35], [302, 176, 131]]
  ].map(([cat, fig, figAlt, id, img, b, sz, c, face]) => ({ cat, fig: `assets/m-fig4-${fig}.webp`, figAlt, p: findProduct(id), img: 'assets/' + img, b, sz, c, face })).filter(x => x.p);
  const N = LIST.length; if (!N) return;
  const stage = sec.querySelector('.gc-stage'), fig = sec.querySelector('.gc-fig');
  const catEl = sec.querySelector('.gc-cat'), nameEl = sec.querySelector('.gc-name'), priceEl = sec.querySelector('.gc-price'), meta = sec.querySelector('.gc-meta');
  const rel = el => { const a = el.getBoundingClientRect(), s = stage.getBoundingClientRect(); return { x: a.left - s.left, y: a.top - s.top, w: a.width, h: a.height }; };
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const money = n => '$' + Number(n).toFixed(2), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const eio3 = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2, eo4 = t => 1 - Math.pow(1 - t, 4), ei2 = t => t * t;

  // preload every outfit + item image (decoded before they are needed)
  LIST.forEach(o => { o.figIm = new Image(); o.figIm.decoding = 'async'; });
  const preload = () => LIST.forEach(o => { if (!o.figIm.src) o.figIm.src = o.fig; });
  // side items (the product photos), like the earlier try-on: faint on the left / right of the model
  const els = LIST.map(o => {
    const a = document.createElement('a'); a.className = 'gc-item'; a.href = `detail.html?id=${o.p.id}`; a.draggable = false; a.tabIndex = -1;
    a.setAttribute('aria-label', o.p.name);
    const im = new Image(); im.src = o.img; im.alt = ''; im.draggable = false; im.decoding = 'async';
    a.appendChild(im); stage.appendChild(a); return a;
  });

  // category tabs (structure of "Shop by category")
  const tabsEl = sec.querySelector('.gc-tabs');
  const tabs = LIST.map((o, i) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'gc-tab'; b.tabIndex = -1;   // hidden: its bar only times the autoplay
    b.innerHTML = `<span>${o.cat}</span><i></i>`; b.addEventListener('click', () => goTo(i)); tabsEl.appendChild(b); return b;
  });
  const bars = tabs.map(t => t.querySelector('i'));

  let cur = 0, busy = false, queued = null, shown = false;
  // geometry: side items are SW wide (product box), centred on the face height; at k=0 they shrink onto the face
  let SW = 240, D = 440, FACE = null;
  const wrapK = k => ((k % N) + N + 2) % N - 2;               // -2..2
  const layoutItems = () => {
    const W = sec.clientWidth, r = rel(fig), s = r.h / 1500;
    SW = W < 768 ? Math.min(170, W * .42) : Math.min(260, W * .19);
    D = W < 768 ? W * .47 : Math.min(470, W * .31);
    FACE = { x: r.x + r.w / 2, y: r.y + 180 * s, s, r };
    LIST.forEach((o, i) => {
      const [x0, y0, x1, y1] = o.b, ew = SW * o.sz[0] / (x1 - x0), k = ew / o.sz[0], cx = (x0 + x1) / 2 * k, cy = (y0 + y1) / 2 * k;
      Object.assign(els[i].style, { width: ew + 'px', left: FACE.x - cx + 'px', top: FACE.y - cy + 'px', transformOrigin: `${cx}px ${cy}px` });
    });
  };
  // pose k for item i: 0 = on the model's face (its own figure), ±1 = side, ±2 = off stage
  const T = (i, k) => {
    if (k === 0) { const o = LIST[i], f = o.face, s = FACE.s; const dx = FACE.r.x + f[0] * s - FACE.x, dy = FACE.r.y + f[1] * s - FACE.y; return `translate3d(${dx.toFixed(1)}px,${dy.toFixed(1)}px,0) scale(${(f[2] * s * 1.04 / SW).toFixed(4)})`; }
    const a = Math.abs(k); return `translate3d(${(Math.sign(k) * D * (a > 1 ? 1.45 : 1)).toFixed(1)}px,0,0) scale(${a > 1 ? .8 : 1})`;
  };
  const O = k => Math.abs(k) === 1 ? .32 : 0;
  const place = () => els.forEach((el, i) => { const k = wrapK(i - cur); el.style.transform = T(i, k); el.style.opacity = shown || reduce ? O(k) : 0; el.style.zIndex = k === 0 ? 3 : 1; });
  const setStatic = () => { const o = LIST[cur]; fig.src = o.fig; fig.alt = `Model in a ${o.figAlt}`; };
  const setMeta = () => { const o = LIST[cur]; catEl.textContent = o.cat; nameEl.textContent = o.p.name; nameEl.href = `detail.html?id=${o.p.id}`; priceEl.textContent = money(o.p.price); };
  const setTabs = () => {
    tabs.forEach((t, j) => { t.classList.toggle('on', j === cur); bars[j].classList.toggle('done', j < cur); bars[j].classList.remove('m-run'); });
    if (reduce || !shown) return; void bars[cur].offsetWidth; bars[cur].classList.add('m-run');
  };

  // ---------- Sutro "liquid" WebGL layer (one canvas per element) ----------
  const FS = `precision highp float;
uniform vec2 uR,uC,uS;uniform sampler2D uA,uB;uniform vec4 uLA,uLB;uniform vec3 uCA,uCB;uniform float uT,uDir,uGlow,uAmt;varying vec2 vP;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float fbm(vec2 p){return n(p)*.5+n(p*2.03+3.1)*.3+n(p*4.01+7.7)*.2;}
vec4 S(sampler2D t,vec2 q){vec2 e=step(vec2(0),q)*step(q,vec2(1));return texture2D(t,q)*e.x*e.y;}
vec4 layer(sampler2D t,vec4 L,vec3 col,float sd){
  if(L.y<=0.) return vec4(0);
  vec2 q=(vP-uC-vec2(L.x,0.))/(uS*L.y)+.5; float a=L.z*uAmt;
  float f=fbm(q*vec2(4.,2.)+vec2(uT*.35*sd,uT*.1));
  q.x+=(f-.5)*a*.42; q.y+=(fbm(q*vec2(3.,5.)+11.)-.5)*a*.16;
  vec4 m=vec4(0); for(int i=0;i<6;i++){float k=float(i)/5.; m+=S(t,q+vec2(k*sd*a*.11,0.));} m/=6.;
  float s=a*.022;
  vec4 c0=mix(S(t,q),m,clamp(a*1.6,0.,1.)); vec4 r=S(t,q+vec2(s,0.)); vec4 b=S(t,q-vec2(s,0.));
  vec4 o=vec4(r.r,c0.g,b.b,max(c0.a,max(r.a,b.a)));
  float xx=uDir>0.?1.-q.x:q.x;
  float d=fbm(q*vec2(14.,7.*uS.y/uS.x*2.)+vec2(0.,uT*.25))*.42+xx*.58; float th=L.w*1.25-.2;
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
  float ev=smoothstep(0.,uR.x*.22,vP.x)*smoothstep(0.,uR.x*.22,uR.x-vP.x)*smoothstep(0.,uR.y*.22,vP.y)*smoothstep(0.,uR.y*.22,uR.y-vP.y);
  o+=vec4(gc*gl*.45,gl*.32)*(1.-o.a)*ev;
  gl_FragColor=o;}`;
  const VS = 'attribute vec2 p;uniform vec2 uR;varying vec2 vP;void main(){vP=(p*.5+.5)*uR;vP.y=uR.y-vP.y;gl_Position=vec4(p,0,1);}';
  const makeLiquid = cfg => {
    if (reduce) return null;
    const cv = document.createElement('canvas'); cv.className = 'gc-cv'; cv.setAttribute('aria-hidden', 'true'); stage.appendChild(cv);
    const gl = cv.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: false });
    if (!gl) { cv.remove(); return null; }
    try {
      const sh = (ty, src) => { const s = gl.createShader(ty); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
      const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); gl.useProgram(pr);
      const bf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      const ap = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(ap); gl.vertexAttribPointer(ap, 2, gl.FLOAT, false, 0, 0);
      const U = {}; ['uR', 'uC', 'uS', 'uA', 'uB', 'uLA', 'uLB', 'uCA', 'uCB', 'uT', 'uDir', 'uGlow', 'uAmt'].forEach(k => U[k] = gl.getUniformLocation(pr, k));
      gl.uniform1i(U.uA, 0); gl.uniform1i(U.uB, 1); gl.uniform1f(U.uAmt, cfg.amt); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      const blank = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, blank); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
      const texs = new Map(), t0 = performance.now();
      let geo = null;
      const L = {
        cv, has: o => !o || texs.has(o),
        upload(o, src) {   // src: image or canvas
          const tx = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tx); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
          [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(([k, v]) => gl.texParameteri(gl.TEXTURE_2D, k, v));
          texs.set(o, tx);
        },
        // r = element rect relative to the stage
        layout(r) {
          const px = cfg.padX(r), py = cfg.padY(r), cw = r.w + px * 2, ch = r.h + py * 2, dpr = Math.min(1.75, devicePixelRatio || 1);
          Object.assign(cv.style, { left: `${r.x - px}px`, top: `${r.y - py}px`, width: `${cw}px`, height: `${ch}px` });
          cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr); gl.viewport(0, 0, cv.width, cv.height);
          geo = { cw, ch, cx: cw / 2, cy: ch / 2, w: r.w, h: r.h, s: r.w / cfg.ref };
        },
        get s() { return geo ? geo.s : 1; },
        draw(st) {
          gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
          gl.uniform2f(U.uR, geo.cw, geo.ch); gl.uniform2f(U.uC, geo.cx, geo.cy); gl.uniform2f(U.uS, geo.w, geo.h);
          gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, st.A ? texs.get(st.A) : blank);
          gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, texs.get(st.B));
          gl.uniform4f(U.uLA, st.ax, st.A ? st.as : 0, st.aa, st.ad); gl.uniform4f(U.uLB, st.bx, st.bs, st.ba, st.bd);
          gl.uniform3f(U.uCA, ...(st.A || st.B).c); gl.uniform3f(U.uCB, ...st.B.c);
          gl.uniform1f(U.uT, (performance.now() - t0) / 1000); gl.uniform1f(U.uDir, st.dir); gl.uniform1f(U.uGlow, st.glow * cfg.glow);
          gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        }
      };
      return L;
    } catch (e) { cv.remove(); return null; }
  };
  // model: dissolves in place into the new outfit (shorter travel, softer smear)
  const LF = makeLiquid({ amt: .55, glow: .18, ref: 300, move: [40, 60], padX: r => r.w * .45, padY: () => 16 });
  const layoutGL = () => { if (LF) LF.layout(rel(fig)); };
  // textures: item normalized into a 1024x512 canvas (same fit as the <img>), model uploaded as-is
  const uploadAll = () => {
    let q = Promise.resolve();
    LIST.forEach(o => {
      q = q.then(() => o.figIm.decode()).then(() => new Promise(r => requestAnimationFrame(r))).then(() => {
        if (LF) LF.upload(o, o.figIm);
      }).catch(() => {});
    });
  };
  const ready = (...os) => LF && os.every(o => LF.has(o));

  const DURL = 1650;
  // runs both liquid layers in sync; onFirst after the first frame is on screen, onEnd when finished
  const liquid = (A, B, dir, onFirst, onEnd) => {
    const s0 = performance.now(), sts = [[LF, [40, 60]]].map(([L, mv]) => ({ L, mv, st: { A, B, dir, ax: 0, as: 1, aa: 0, ad: 0, bx: 0, bs: .86, ba: 1, bd: 1, glow: 0 } }));
    let first = true;
    const tick = now => {
      const p = clamp((now - s0) / DURL), pa = clamp(p / .58), pb = clamp((p - .2) / .8), e = eo4(pb);
      sts.forEach(({ L, mv, st }) => {
        const sc = L.s, fig = L === LF;
        st.ax = -dir * mv[0] * sc * eio3(pa); st.as = 1 - (fig ? .04 : .14) * eio3(pa); st.aa = clamp(ei2(pa) * 1.2); st.ad = ei2(pa) * 1.05;
        st.bx = dir * mv[1] * sc * (1 - e); st.bs = (fig ? .96 : .86) + (fig ? .04 : .14) * e; st.ba = Math.pow(1 - pb, 2.2); st.bd = clamp(1 - pb * 1.45);
        st.glow = Math.sin(Math.PI * clamp(p * 1.15)) * .95;
        L.draw(st);
      });
      if (first) { first = false; LF.cv.style.opacity = 1; onFirst(); }
      if (p < 1) requestAnimationFrame(tick);
      else { onEnd(); requestAnimationFrame(() => { LF.cv.style.opacity = 0; }); }
    };
    requestAnimationFrame(tick);
  };

  // word wave (same as Sutro): words leave upward, new words rise in from below
  const words = el => { const t = el.textContent; el.textContent = ''; t.split(/(\s+)/).forEach(w => { if (!w) return; if (/^\s+$/.test(w)) el.appendChild(document.createTextNode(w)); else { const s = document.createElement('span'); s.className = 'gc-w'; s.textContent = w; el.appendChild(s); } }); return [...el.children]; };
  const metaEls = [catEl, nameEl, priceEl];
  let mTok = 0;
  const textSwap = (dl = 120) => {
    const tok = ++mTok; meta.getAnimations({ subtree: true }).forEach(a => a.cancel());
    const ps = metaEls.flatMap(words).map((w, i) => w.animate([{ transform: 'translateY(0)', opacity: 1 }, { transform: 'translateY(-14px)', opacity: 0 }], { duration: 330, delay: dl + i * 22, easing: 'cubic-bezier(.5,0,.75,0)', fill: 'forwards' }).finished);
    Promise.all(ps).then(() => {
      if (tok !== mTok) return; setMeta();
      metaEls.flatMap(words).forEach((w, i) => w.animate([{ transform: 'translateY(16px)', opacity: 0 }, { transform: 'translateY(0)', opacity: 1 }], { duration: 760, delay: i * 22, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' }));
    }, () => {});
  };

  // fallback (no WebGL): the model cross-fades
  const figFade = () => fig.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 280, easing: 'ease-in', fill: 'forwards' }).finished.then(() => {
    setStatic(); fig.getAnimations().forEach(a => a.cancel()); return fig.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 600, easing: 'ease-out' }).finished;
  });

  // side items: slide like the earlier try-on (motion trail on the pair that flies onto the face)
  const EZ = 'cubic-bezier(.7,0,.2,1)', DUR = 1150;
  const drop = g => g.parentNode && g.parentNode.removeChild(g);
  const trail = (el, kf, dur) => [[40, .3], [85, .18], [130, .09]].forEach(([lag, op]) => {
    const g = el.cloneNode(true); g.className = 'gc-item gc-ghost'; g.removeAttribute('href'); g.setAttribute('aria-hidden', 'true'); g.style.zIndex = 2;
    stage.insertBefore(g, el);
    g.animate([{ transform: kf[0].transform, opacity: 0 }, { opacity: op, offset: .2 }, { opacity: op * .6, offset: .6 }, { transform: kf[kf.length - 1].transform, opacity: 0 }],
      { duration: dur, delay: lag, easing: EZ, fill: 'both' }).finished.then(() => drop(g), () => drop(g));
  });
  const slideItems = (prevI, d) => els.forEach((el, i) => {
    const k0 = wrapK(i - prevI), k1 = wrapK(i - cur);
    el.style.zIndex = k1 === 0 || k0 === 0 ? 3 : 1;
    el.style.transform = T(i, k1); el.style.opacity = O(k1);
    if (reduce) return;
    if (k1 === 0) {
      // next pair flies onto the face, then hands over to the glasses in the new outfit
      const kf = [{ transform: T(i, k0), opacity: O(k0) }, { opacity: 1, offset: .3 }, { transform: T(i, 0), opacity: 1, offset: .62, easing: 'linear' }, { transform: T(i, 0), opacity: 1, offset: .8 }, { transform: T(i, 0), opacity: 0 }];
      trail(el, [kf[0], { transform: T(i, 0) }], 1700 * .62);
      el.animate(kf, { duration: 1700, easing: 'cubic-bezier(.5,0,.3,1)' });
    } else if (k0 === 0) {
      // the pair the model wore lifts off the face and settles faintly on the other side
      el.animate([{ transform: T(i, 0), opacity: 0 }, { transform: T(i, 0), opacity: .9, offset: .18 }, { transform: T(i, k1), opacity: O(k1) }], { duration: DUR, delay: 420, easing: EZ, fill: 'backwards' });
    } else if (Math.abs(k1 - k0) === 1) {
      el.animate([{ transform: T(i, k0), opacity: O(k0) }, { transform: T(i, k1), opacity: O(k1) }], { duration: DUR, easing: EZ });
    }
  });

  const goTo = (n, d) => {
    n = ((n % N) + N) % N; if (n === cur && shown) return;
    if (busy) { queued = n; return; }
    d = d || (n > cur ? 1 : -1);
    const prevI = cur, prev = LIST[cur]; cur = n; busy = true; setTabs();
    const done = () => { busy = false; if (queued !== null) { const q = queued; queued = null; goTo(q); } };
    slideItems(prevI, d);
    if (reduce) { setStatic(); setMeta(); return done(); }
    textSwap();
    // the outfit changes as the new pair reaches the face
    const swap = () => ready(prev, LIST[cur])
      ? new Promise(r => liquid(prev, LIST[cur], d, () => { fig.style.opacity = 0; setStatic(); }, () => { fig.style.opacity = ''; r(); }))
      : figFade();
    new Promise(r => setTimeout(r, 120)).then(swap).then(done, done);
  };
  const go = d => goTo(cur + d, d);
  tabs.forEach((t, j) => bars[j].addEventListener('animationend', e => { if (e.animationName === 'barfill' && j === cur && shown) go(1); }));

  layoutItems(); setStatic(); setMeta(); setTabs(); place();
  // near the screen: start decoding + uploading textures
  new IntersectionObserver((es, io) => { if (!es.some(e => e.isIntersecting)) return; io.disconnect(); preload(); if (LF) uploadAll(); }, { rootMargin: '120% 0px 120% 0px' }).observe(sec);
  // hide model + item until first view (when animating), so they can assemble from light like Sutro's first slide
  if (!reduce) fig.style.opacity = 0;
  new IntersectionObserver(es => {
    const e = es[es.length - 1]; sec.classList.toggle('gc-pause', !e.isIntersecting);
    if (!e.isIntersecting || shown) return; shown = true;
    if (reduce) { place(); return setTabs(); }
    busy = true;
    const fin = () => { fig.style.opacity = ''; busy = false; setTabs(); };
    // side pairs slide in from further out while the model assembles from light
    els.forEach((el, i) => { const k = wrapK(i - cur); if (Math.abs(k) !== 1) return; el.style.opacity = O(k);
      el.animate([{ transform: T(i, k * 2), opacity: 0 }, { transform: T(i, k), opacity: O(k) }], { duration: 1200, delay: 250, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' }); });
    const run = () => ready(LIST[cur]) ? liquid(null, LIST[cur], 1, () => {}, fin)
      : (setStatic(), fig.style.opacity = '', fig.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 600 }).finished.then(fin, fin));
    let k = 0; const w = () => (ready(LIST[cur]) || ++k > 30) ? run() : setTimeout(w, 50); w();
  }, { threshold: .4 }).observe(sec);
  document.addEventListener('visibilitychange', () => sec.classList.toggle('gc-hidden', document.hidden));

  // pause the bar while the mouse is over the section or the keyboard is used inside it
  if (matchMedia('(hover: hover)').matches) {
    sec.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') sec.classList.add('gc-hold'); });
    sec.addEventListener('pointerleave', () => sec.classList.remove('gc-hold'));
  }
  sec.addEventListener('focusin', e => { if (e.target.matches(':focus-visible')) sec.classList.add('gc-focus'); });
  sec.addEventListener('focusout', e => { if (!sec.contains(e.relatedTarget)) sec.classList.remove('gc-focus'); });
  // click a faint side pair = go there
  els.forEach((el, i) => el.addEventListener('click', e => { const k = wrapK(i - cur); if (k !== 0) { e.preventDefault(); if (Math.abs(k) === 1) goTo(cur + k, k); } }));
  // swipe / drag on the stage
  let sx = null, moved = false;
  stage.addEventListener('pointerdown', e => { sx = e.clientX; moved = false; });
  stage.addEventListener('pointerup', e => { if (sx === null) return; const dx = e.clientX - sx; sx = null; if (Math.abs(dx) > 50) { moved = true; go(dx < 0 ? 1 : -1); } });
  stage.addEventListener('pointercancel', () => { sx = null; });
  stage.addEventListener('click', e => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
  sec.addEventListener('keydown', e => { if (e.key === 'ArrowRight') go(1); else if (e.key === 'ArrowLeft') go(-1); });
  const relayout = () => { layoutItems(); layoutGL(); if (!busy) place(); };
  layoutGL(); addEventListener('resize', relayout);
  if (!fig.complete) fig.addEventListener('load', relayout, { once: true });
})();
