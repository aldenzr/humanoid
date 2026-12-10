// "The Players Collection": model trying on glasses, auto-advancing like the Sutro Lite Players section.
// - Progress bars fill up (5s) and advance to the next pair automatically.
// - Swap = Sutro "liquid" transition (WebGL): the pair on the face melts into glowing fragments in its
//   lens color and streaks out; the next pair assembles from light and slides onto the face.
// - Name/price change with the same word wave as Sutro.
// - Faint pairs on the left/right show previous/next. When idle, real <img> elements are shown.
(() => {
  const sec = document.getElementById('gcol'); if (!sec || typeof findProduct !== 'function') return;
  // [product id, image, glasses box in image (x0,y0,x1,y1), image size, lens accent color]
  const LIST = [
    ['s1', '07437-nr.webp', [310, 218, 1689, 786], [2000, 1000], [1, .28, .62]],
    ['s2', '48c8b-nr.webp', [199, 207, 1800, 811], [2000, 1000], [.25, .75, 1]],
    ['s3', '31d06-nr.webp', [307, 329, 1692, 809], [2000, 1000], [1, .3, .2]],
    ['s14', 'e0260-nr.webp', [284, 253, 1715, 797], [2000, 1000], [1, .45, .3]],
    ['s10', 'c914d.webp', [21, 77, 618, 306], [640, 384], [1, .62, .12]]
  ].map(([id, img, b, sz, c]) => ({ p: findProduct(id), img, b, sz, c })).filter(x => x.p);
  // glasses position on the model photo (fractions of m-tryon2.webp)
  const FACE = { cx: .5025, top: .1475, w: .3561 };
  const stage = sec.querySelector('.gc-stage'), person = sec.querySelector('.gc-person');
  const nameEl = sec.querySelector('.gc-name'), priceEl = sec.querySelector('.gc-price'), meta = sec.querySelector('.gc-meta');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const N = LIST.length, money = n => '$' + Number(n).toFixed(2);
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const eio3 = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2, eo4 = t => 1 - Math.pow(1 - t, 4), ei2 = t => t * t;
  const els = LIST.map(o => {
    const a = document.createElement('a'); a.className = 'gc-item'; a.href = `detail.html?id=${o.p.id}`; a.draggable = false;
    a.setAttribute('aria-label', o.p.name);
    const im = new Image(); im.src = 'assets/' + o.img; im.alt = ''; im.draggable = false; im.decoding = 'async';
    a.appendChild(im); stage.appendChild(a); return a;
  });
  // progress bars (replace the 01 / 05 counter)
  const barsEl = sec.querySelector('.gc-bars');
  const bars = LIST.map(() => barsEl.appendChild(document.createElement('i')));

  let cur = 0, D = 400, busy = false, queued = 0, shown = false, geo = null, cv = null, gl = null, draw = null;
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
    // WebGL area: normalized texture rect (glasses box = 90% of its width, top at 10% of its height)
    const tw = gw / .9, th = tw / 2, rt = fy - .1 * th, s = tw / 328;
    const cw = Math.min(W, Math.round(2 * (300 * s + tw * .8))), padY = Math.round(th * .55), ch = Math.round(th + padY * 2);
    geo = { tw, th, s, cw, ch, cx: cw / 2, cy: padY + th / 2 };
    if (cv) { const dpr = Math.min(1.75, devicePixelRatio || 1);
      Object.assign(cv.style, { left: `${fx - cw / 2}px`, top: `${rt - padY}px`, width: `${cw}px`, height: `${ch}px` });
      cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr); if (gl) gl.viewport(0, 0, cv.width, cv.height); }
  };
  const T = (k, extra = 0) => {
    const a = Math.abs(k), dx = k === 0 ? extra : Math.sign(k) * D * (a > 1 ? 1.45 : 1) + extra;
    return `translate3d(${dx.toFixed(1)}px,0,0) scale(${a === 0 ? 1 : .9})`;
  };
  const O = k => k === 0 ? 1 : Math.abs(k) === 1 ? .24 : 0;
  const place = () => els.forEach((el, i) => {
    const k = wrapK(i - cur), kk = k === 0 && !shown ? 1 : k;    // before first view the first pair waits on the right
    el.style.transform = T(kk); el.style.opacity = k === 0 && !shown ? 0 : O(kk);
    el.style.zIndex = k === 0 ? 3 : 1; el.tabIndex = k === 0 ? 0 : -1;
  });
  const setMeta = () => { const p = LIST[cur].p; nameEl.textContent = p.name; nameEl.href = `detail.html?id=${p.id}`; priceEl.textContent = money(p.price); barsEl.setAttribute('aria-label', `${cur + 1} of ${N}`); };

  // ---------- WebGL liquid swap (same shader as the Sutro section) ----------
  if (!reduce) {
    cv = document.createElement('canvas'); cv.className = 'gc-cv'; cv.setAttribute('aria-hidden', 'true'); stage.appendChild(cv);
    gl = cv.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: false });
  }
  if (gl) try {
    const vs = 'attribute vec2 p;uniform vec2 uR;varying vec2 vP;void main(){vP=(p*.5+.5)*uR;vP.y=uR.y-vP.y;gl_Position=vec4(p,0,1);}';
    const fs = `precision highp float;
uniform vec2 uR,uC,uS;uniform sampler2D uA,uB;uniform vec4 uLA,uLB;uniform vec3 uCA,uCB;uniform float uT,uDir,uGlow;varying vec2 vP;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float fbm(vec2 p){return n(p)*.5+n(p*2.03+3.1)*.3+n(p*4.01+7.7)*.2;}
vec4 S(sampler2D t,vec2 q){vec2 e=step(vec2(0),q)*step(q,vec2(1));return texture2D(t,q)*e.x*e.y;}
vec4 layer(sampler2D t,vec4 L,vec3 col,float sd){
  if(L.y<=0.) return vec4(0);
  vec2 q=(vP-uC-vec2(L.x,0.))/(uS*L.y)+.5; float a=L.z;
  float f=fbm(q*vec2(4.,2.)+vec2(uT*.35*sd,uT*.1));
  q.x+=(f-.5)*a*.42; q.y+=(fbm(q*vec2(3.,5.)+11.)-.5)*a*.16;
  vec4 m=vec4(0); for(int i=0;i<6;i++){float k=float(i)/5.; m+=S(t,q+vec2(k*sd*a*.11,0.));} m/=6.;
  float s=a*.022;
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
  o+=vec4(gc*gl*.45,gl*.32)*(1.-o.a);
  gl_FragColor=o;}`;
    const sh = (ty, src) => { const s = gl.createShader(ty); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
    const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(pr); gl.useProgram(pr);
    const bf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const ap = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(ap); gl.vertexAttribPointer(ap, 2, gl.FLOAT, false, 0, 0);
    const U = {}; ['uR', 'uC', 'uS', 'uA', 'uB', 'uLA', 'uLB', 'uCA', 'uCB', 'uT', 'uDir', 'uGlow'].forEach(k => U[k] = gl.getUniformLocation(pr, k));
    gl.uniform1i(U.uA, 0); gl.uniform1i(U.uB, 1); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    const blank = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, blank); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    // each pair goes into a 1024x512 texture with its glasses box normalized (same spot for every pair)
    const upload = (o, im) => {
      const c2 = document.createElement('canvas'); c2.width = 1024; c2.height = 512;
      const [x0, y0, x1] = o.b, k = 921.6 / (x1 - x0); c2.getContext('2d').drawImage(im, 51.2 - x0 * k, 51.2 - y0 * k, o.sz[0] * k, o.sz[1] * k);
      const tx = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tx); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c2);
      gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      o.tex = tx;
    };
    // decoded and uploaded one per frame when the section gets near the screen
    const ldr = new IntersectionObserver(es => {
      if (!es.some(e => e.isIntersecting)) return; ldr.disconnect();
      let q = Promise.resolve();
      LIST.forEach((o, i) => { const im = els[i].firstChild; q = q.then(() => im.decode()).then(() => new Promise(r => requestAnimationFrame(r))).then(() => upload(o, im)).catch(() => {}); });
    }, { rootMargin: '120% 0px 120% 0px' });
    ldr.observe(sec);
    const t0 = performance.now();
    draw = st => {
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(U.uR, geo.cw, geo.ch); gl.uniform2f(U.uC, geo.cx, geo.cy); gl.uniform2f(U.uS, geo.tw, geo.th);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, st.A ? st.A.tex : blank);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, st.B.tex);
      gl.uniform4f(U.uLA, st.ax, st.A ? st.as : 0, st.aa, st.ad); gl.uniform4f(U.uLB, st.bx, st.bs, st.ba, st.bd);
      gl.uniform3f(U.uCA, ...(st.A || st.B).c); gl.uniform3f(U.uCB, ...st.B.c);
      gl.uniform1f(U.uT, (performance.now() - t0) / 1000); gl.uniform1f(U.uDir, st.dir); gl.uniform1f(U.uGlow, st.glow);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
  } catch (e) { draw = null; if (cv) { cv.remove(); cv = null; } }

  layout(); place(); setMeta();

  // liquid swap: A (old, may be null) melts out toward -dir, B assembles in from +dir onto the face
  const DURL = 1650;
  const liquid = (A, B, dir, onFirst, onEnd) => {
    const st = { A, B, dir, ax: 0, as: 1, aa: 0, ad: 0, bx: 0, bs: .86, ba: 1, bd: 1, glow: 0 }, s0 = performance.now(), sc = geo.s;
    let first = true;
    const tick = now => {
      const p = clamp((now - s0) / DURL), pa = clamp(p / .58), pb = clamp((p - .2) / .8);
      st.ax = -dir * 260 * sc * eio3(pa); st.as = 1 - .14 * eio3(pa); st.aa = clamp(ei2(pa) * 1.2); st.ad = ei2(pa) * 1.05;
      const e = eo4(pb); st.bx = dir * 300 * sc * (1 - e); st.bs = .86 + .14 * e; st.ba = Math.pow(1 - pb, 2.2); st.bd = clamp(1 - pb * 1.45);
      st.glow = Math.sin(Math.PI * clamp(p * 1.15)) * .95;
      draw(st);
      if (first) { first = false; cv.style.opacity = 1; onFirst(); }   // canvas drawn → hide the real <img> under it
      if (p < 1) requestAnimationFrame(tick);
      else { onEnd(); requestAnimationFrame(() => { cv.style.opacity = 0; }); }
    };
    requestAnimationFrame(tick);
  };

  // word wave (same as Sutro): words leave upward, new words rise in from below
  const words = el => { const t = el.textContent; el.textContent = ''; t.split(/(\s+)/).forEach(w => { if (!w) return; if (/^\s+$/.test(w)) el.appendChild(document.createTextNode(w)); else { const s = document.createElement('span'); s.className = 'gc-w'; s.textContent = w; el.appendChild(s); } }); return [...el.children]; };
  let mTok = 0;
  const textSwap = (dl = 120) => {
    const tok = ++mTok; meta.getAnimations({ subtree: true }).forEach(a => a.cancel());
    const out = [...words(nameEl), ...words(priceEl)];
    const ps = out.map((w, i) => w.animate([{ transform: 'translateY(0)', opacity: 1 }, { transform: 'translateY(-14px)', opacity: 0 }], { duration: 330, delay: dl + i * 22, easing: 'cubic-bezier(.5,0,.75,0)', fill: 'forwards' }).finished);
    Promise.all(ps).then(() => {
      if (tok !== mTok) return; setMeta();
      [...words(nameEl), ...words(priceEl)].forEach((w, i) => w.animate([{ transform: 'translateY(16px)', opacity: 0 }, { transform: 'translateY(0)', opacity: 1 }], { duration: 760, delay: i * 22, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' }));
    }, () => {});
  };

  // fallback without WebGL: fly in with a motion trail
  const EZ = 'cubic-bezier(.7,0,.2,1)', DUR = 950;
  const drop = g => g.parentNode && g.parentNode.removeChild(g);
  const trail = (el, kf) => [[40, .34], [85, .2], [130, .1]].forEach(([lag, op]) => {
    const g = el.cloneNode(true); g.className = 'gc-item gc-ghost'; g.removeAttribute('href'); g.tabIndex = -1; g.setAttribute('aria-hidden', 'true'); g.style.zIndex = 2;
    stage.insertBefore(g, el);
    g.animate([{ transform: kf[0].transform, opacity: 0 }, { opacity: op, offset: .2 }, { opacity: op * .7, offset: .55 }, { transform: kf[kf.length - 1].transform, opacity: 0 }],
      { duration: DUR, delay: lag, easing: EZ, fill: 'both' }).finished.then(() => drop(g), () => drop(g));
  });
  const flyIn = (el, k0) => {
    const kf = [{ transform: T(k0), opacity: O(k0) || .3 }, { opacity: 1, offset: .42 }, { transform: T(0), opacity: 1 }];
    trail(el, kf); return el.animate(kf, { duration: DUR, easing: EZ }).finished;
  };
  const glReady = (...os) => draw && os.every(o => !o || o.tex);

  // ---------- autoplay bars (like Sutro: the running bar fills, then advances) ----------
  const setBar = n => { bars.forEach((b, j) => { b.classList.toggle('on', j < n); b.classList.remove('m-run'); }); if (reduce || !shown) return; void bars[n].offsetWidth; bars[n].classList.add('m-run'); };

  const go = d => {
    if (busy) { queued = d; return; }
    const prev = cur; cur = (cur + d + N) % N; busy = true;
    setBar(cur);
    const useGL = !reduce && glReady(LIST[prev], LIST[cur]);
    let wait = Promise.resolve();
    els.forEach((el, i) => {
      const k0 = wrapK(i - prev), k1 = wrapK(i - cur);
      el.style.zIndex = k1 === 0 ? 3 : k0 === 0 ? 2 : 1; el.tabIndex = k1 === 0 ? 0 : -1;
      if (reduce) { el.style.transform = T(k1); el.style.opacity = O(k1); return; }
      if (k1 === 0) {
        if (useGL) {
          // the faint side copy fades away while the liquid version takes over
          el.animate([{ transform: T(k0), opacity: O(k0) }, { transform: T(k0), opacity: 0 }], { duration: 300, easing: 'ease-out' });
          el.style.transform = T(0); el.style.opacity = 0;
          wait = new Promise(r => liquid(LIST[prev], LIST[cur], d, () => {}, () => { el.style.opacity = 1; r(); }));
        } else { el.style.transform = T(0); el.style.opacity = 1; wait = flyIn(el, k0); }
      } else if (k0 === 0) {
        el.style.transform = T(k1); el.style.opacity = O(k1);
        if (useGL) {
          // hidden while it melts on the canvas, then reappears faintly on the opposite side
          el.animate([{ transform: T(0), opacity: 1 }, { transform: T(0), opacity: 0, offset: .02 }, { transform: T(k1), opacity: 0, offset: .7 }, { transform: T(k1), opacity: O(k1) }], { duration: DURL, easing: 'linear' });
        } else {
          el.animate([{ transform: T(0), opacity: 1 }, { transform: T(0), opacity: 1, offset: .5 },
            { transform: T(0, -d * 14), opacity: 0, offset: .74 }, { transform: T(k1), opacity: 0, offset: .76 }, { transform: T(k1), opacity: O(k1) }],
            { duration: DUR + 250, easing: 'linear' });
        }
      } else {
        el.style.transform = T(k1); el.style.opacity = O(k1);
        if (Math.abs(k1 - k0) === 1) el.animate([{ transform: T(k0), opacity: O(k0) }, { transform: T(k1), opacity: O(k1) }], { duration: useGL ? 1200 : DUR, easing: EZ });
      }
    });
    if (reduce) setMeta(); else textSwap();
    const done = () => { busy = false; if (queued) { const q = queued; queued = 0; go(q); } };
    wait.then(done, done);
  };
  bars.forEach((b, j) => b.addEventListener('animationend', e => { if (e.animationName === 'barfill' && j === cur && shown) go(1); }));

  // first view: the first pair assembles from light and slides onto the face (like Sutro's first slide)
  new IntersectionObserver(es => {
    const e = es[es.length - 1]; sec.classList.toggle('gc-pause', !e.isIntersecting);
    if (!e.isIntersecting || shown) return; shown = true;
    const el = els[cur], fin = () => { busy = false; setBar(cur); };
    if (reduce) { el.style.transform = T(0); el.style.opacity = 1; return fin(); }
    busy = true;
    const run = () => {
      el.style.transform = T(0);
      if (glReady(LIST[cur])) liquid(null, LIST[cur], 1, () => {}, () => { el.style.opacity = 1; fin(); });
      else { el.style.opacity = 1; flyIn(el, 1).then(fin, fin); }
    };
    // give the texture a moment to upload if it is not ready yet
    if (draw && !LIST[cur].tex) { let n = 0; const w = () => (LIST[cur].tex || ++n > 30) ? run() : setTimeout(w, 50); w(); } else run();
  }, { threshold: .45 }).observe(sec);
  document.addEventListener('visibilitychange', () => sec.classList.toggle('gc-hidden', document.hidden));

  // pause the bar while the mouse is over the section or the keyboard is used inside it
  if (matchMedia('(hover: hover)').matches) {
    sec.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') sec.classList.add('gc-hold'); });
    sec.addEventListener('pointerleave', () => sec.classList.remove('gc-hold'));
  }
  sec.addEventListener('focusin', e => { if (e.target.matches(':focus-visible')) sec.classList.add('gc-focus'); });
  sec.addEventListener('focusout', e => { if (!sec.contains(e.relatedTarget)) sec.classList.remove('gc-focus'); });

  sec.querySelectorAll('[data-gc]').forEach(b => b.addEventListener('click', () => go(+b.dataset.gc)));
  // click a faint side pair = go there; click the one on the face = open detail
  els.forEach((el, i) => el.addEventListener('click', e => { const k = wrapK(i - cur); if (k !== 0) { e.preventDefault(); if (Math.abs(k) === 1) go(k); } }));
  // swipe / drag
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
