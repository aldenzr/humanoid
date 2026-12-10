// "Players Collection" lookbook: a full-body model whose outfit follows the category of the featured item.
// The section loops through two modes (pause on hover / focus / off screen / hidden tab):
// - LINEUP: all five looks stand in a row; a camera viewfinder (corner brackets) hops along them,
//   locks focus on one, and that look zooms (FLIP) to the centre while the others drift away;
// - LOOK: "LOOK 0n / 05" counter + progress; every 5s the next pair of glasses flies onto the face while
//   the outfit dissolves into the next one (Sutro "liquid" WebGL) and name / price change with a word wave.
//   After all five looks it zooms back out to the lineup and the loop continues.
// Click a look, "All looks", Esc, arrows and swipe take control. Reduced motion: static look, instant switches.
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
    a.style.setProperty('--m', `url("${o.img}")`);   // lens glint is masked to the glasses' shape
    a.appendChild(im); stage.appendChild(a); return a;
  });
  // a small pendant lamp above each side slot: warm beam, glow and a soft shadow under the glasses
  const lamps = [-1, 1].map(() => {
    const l = document.createElement('div'); l.className = 'gc-lamp'; l.setAttribute('aria-hidden', 'true');
    l.innerHTML = '<i class="gc-cord"></i><i class="gc-shade"></i><i class="gc-beam"></i><i class="gc-pool"></i><i class="gc-dust"><b></b><b></b><b></b><b></b><b></b></i><i class="gc-shd"></i>';
    stage.insertBefore(l, stage.firstChild); return l;
  });

  const pad2 = n => String(n).padStart(2, '0');
  // lineup: every look standing in a row (same images as the model, so the zoom is seamless)
  const line = document.createElement('div'); line.className = 'gc-line'; stage.appendChild(line);
  const lus = LIST.map((o, j) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'gc-lu';
    b.setAttribute('aria-label', `Look ${pad2(j + 1)}: ${o.cat}`);
    b.innerHTML = `<img src="${o.fig}" alt="" width="600" height="1500" draggable="false" decoding="async"><span class="gc-lu-t"><b>${pad2(j + 1)}</b><span>${o.cat}</span></span>`;
    line.appendChild(b); return b;
  });
  const luImgs = lus.map(b => b.querySelector('img')), luTs = lus.map(b => b.querySelector('.gc-lu-t'));
  // viewfinder: four corners + look counter / progress + "All looks"
  const frame = document.createElement('div'); frame.className = 'gc-frame';
  frame.innerHTML = '<i class="gc-c tl"></i><i class="gc-c tr"></i><i class="gc-c bl"></i><i class="gc-c br"></i><span class="gc-sb"><span class="gc-scan"></span></span>'
    + `<span class="gc-look" aria-live="polite">Look <span class="gc-ln"><span>01</span></span> / ${pad2(N)}<span class="gc-prog" aria-hidden="true">${'<i></i>'.repeat(N)}</span></span>`
    + '<button type="button" class="gc-all">All looks</button>';
  sec.appendChild(frame);
  const corners = [...frame.querySelectorAll('.gc-c')], scanEl = frame.querySelector('.gc-scan'), lnEl = frame.querySelector('.gc-ln');
  const segs = [...frame.querySelectorAll('.gc-prog i')], allBtn = frame.querySelector('.gc-all');
  const hint = document.createElement('p'); hint.className = 'gc-hint'; hint.textContent = 'Choose a look'; sec.appendChild(hint);

  let cur = 0, busy = false, shown = false, mode = reduce ? 'look' : 'line', onI = 0, seen = 1, next = 0;
  sec.classList.toggle('gc-lm', mode === 'line'); if (!reduce) sec.classList.add('gc-pre');
  // model rect from layout (ignores running transforms)
  const figR = () => ({ x: fig.offsetLeft - fig.offsetWidth / 2, y: fig.offsetTop, w: fig.offsetWidth, h: fig.offsetHeight });
  // geometry: side items are SW wide (product box), centred on the face height; at k=0 they shrink onto the face
  let SW = 240, D = 440, DY = 0, FACE = null, LU = [];
  const wrapK = k => ((k % N) + N + 2) % N - 2;               // -2..2
  const layoutLine = () => {
    const W = sec.clientWidth, R = figR(), mob = W < 768;
    const sp = mob ? (W - 12) / N : Math.min(W * .17, 240);
    const h = mob ? Math.min(R.h * .42, sp / .4 * 1.08) : Math.min(R.h * .7, 430), w = h * .4, cy = R.y + R.h / 2 - (mob ? 18 : 22);
    LU = LIST.map((_, j) => ({ x: W / 2 + (j - (N - 1) / 2) * sp - w / 2, y: cy - h / 2, w, h }));
    lus.forEach((b, j) => Object.assign(b.style, { left: LU[j].x + 'px', top: LU[j].y + 'px', width: w + 'px' }));
  };
  const lineRect = j => { const p = sec.clientWidth < 768 ? 5 : 12, r = LU[j]; return { x: r.x - p, y: r.y - p, w: r.w + p * 2, h: r.h + p * 2 }; };
  const lookRect = () => { const R = figR(), mob = sec.clientWidth < 768, px = mob ? 10 : 46, py = mob ? 6 : 8; return { x: R.x - px, y: R.y - py, w: R.w + px * 2, h: R.h + py * 2 }; };
  const frameTo = (r, dur = 0, ez = 'cubic-bezier(.5,0,.15,1)') => {
    const to = { left: r.x + 'px', top: r.y + 'px', width: r.w + 'px', height: r.h + 'px' };
    const cs = getComputedStyle(frame), from = { left: cs.left, top: cs.top, width: cs.width, height: cs.height };
    frame.getAnimations().forEach(a => a.id === 'geo' && a.cancel()); Object.assign(frame.style, to);
    if (!dur || reduce) return Promise.resolve();
    const a = frame.animate([from, to], { duration: dur, easing: ez }); a.id = 'geo'; return a.finished.catch(() => {});
  };
  const setOn = j => { onI = j; lus.forEach((b, k) => b.classList.toggle('on', k === j)); };
  // focus lock: the corners pinch in once, like a camera confirming focus
  const lock = () => corners.forEach((c, j) => { const sx = j % 2 ? -1 : 1, sy = j < 2 ? 1 : -1;
    c.animate([{ transform: 'translate(0,0)' }, { transform: `translate(${sx * 6}px,${sy * 6}px)`, offset: .35 }, { transform: 'translate(0,0)' }], { duration: 420, easing: 'cubic-bezier(.3,0,.2,1)' }); });
  const layoutItems = () => {
    const W = sec.clientWidth, r = figR(), s = r.h / 1500;
    SW = W < 768 ? Math.min(58, W * .15) : Math.min(140, W * .1);
    D = W < 768 ? W * .37 : Math.min(330, W * .23);
    FACE = { x: r.x + r.w / 2, y: r.y + 180 * s, s, r };
    DY = r.h * .46 - 180 * s;                                  // side slots sit at the model's vertical centre
    LIST.forEach((o, i) => {
      const [x0, y0, x1, y1] = o.b, ew = SW * o.sz[0] / (x1 - x0), k = ew / o.sz[0], cx = (x0 + x1) / 2 * k, cy = (y0 + y1) / 2 * k;
      Object.assign(els[i].style, { width: ew + 'px', left: FACE.x - cx + 'px', top: FACE.y - cy + 'px', transformOrigin: `${cx}px ${cy}px` });
    });
    // lamp box: glasses centre at 72% of its height
    const LW = SW * 1.9, LH = SW * 2.4, gy = FACE.y + DY;
    lamps.forEach((l, j) => Object.assign(l.style, { left: FACE.x + (j ? 1 : -1) * D - LW / 2 + 'px', top: gy - LH * .72 + 'px', width: LW + 'px', height: LH + 'px' }));
    lamps.forEach((l, j) => l.querySelector('.gc-shd').style.animationDelay = phase(j ? 1 : -1));
  };
  // pose k for item i: 0 = on the model's face (its own figure), ±1 = side, ±2 = off stage
  const T = (i, k) => {
    if (k === 0) { const o = LIST[i], f = o.face, s = FACE.s; const dx = FACE.r.x + f[0] * s - FACE.x, dy = FACE.r.y + f[1] * s - FACE.y; return `translate3d(${dx.toFixed(1)}px,${dy.toFixed(1)}px,0) scale(${(f[2] * s * 1.04 / SW).toFixed(4)})`; }
    const a = Math.abs(k); return `translate3d(${(Math.sign(k) * D * (a > 1 ? 1.45 : 1)).toFixed(1)}px,${DY.toFixed(1)}px,0) scale(${a > 1 ? .8 : 1})`;
  };
  const O = k => Math.abs(k) === 1 ? 1 : 0;
  // floating sway: side pairs bob on a shared clock (left and right in counter-phase), lamp shadows breathe with them
  const FP = 4200, phase = j => `${-((performance.now() + (j > 0 ? FP / 2 : 0)) % FP).toFixed(0)}ms`;
  const flo = (el, k) => { const on = Math.abs(k) === 1; if (on && !el.classList.contains('gc-float')) el.style.animationDelay = phase(k); el.classList.toggle('gc-float', on); };
  const place = () => els.forEach((el, i) => { const k = wrapK(i - cur); flo(el, k); el.style.transform = T(i, k); el.style.opacity = mode === 'look' && (shown || reduce) ? O(k) : 0; el.style.zIndex = k === 0 ? 3 : 1; });
  const setStatic = () => { const o = LIST[cur]; fig.src = o.fig; fig.alt = `Model in a ${o.figAlt}`; };
  const setMeta = () => { const o = LIST[cur]; catEl.textContent = o.cat; nameEl.textContent = o.p.name; nameEl.href = `detail.html?id=${o.p.id}`; priceEl.textContent = money(o.p.price); };
  const setProg = (p = 0) => segs.forEach((s, j) => s.style.setProperty('--p', j < cur ? 1 : j === cur ? p.toFixed(3) : 0));
  // counter digits roll (old number leaves upward, new one rises)
  const rollLook = (d = 1) => {
    const old = lnEl.firstElementChild, nw = document.createElement('span'); nw.textContent = pad2(cur + 1);
    if (reduce || !shown) { lnEl.replaceChildren(nw); return; }
    lnEl.getAnimations({ subtree: true }).forEach(a => a.finish());
    [...lnEl.children].forEach(c => c !== lnEl.lastElementChild && c.remove());
    lnEl.appendChild(nw);
    const ez = { duration: 560, easing: 'cubic-bezier(.7,0,.2,1)' };
    old.animate([{ transform: 'translateY(0)' }, { transform: `translateY(${-100 * d}%)` }], { ...ez, fill: 'forwards' }).finished.then(() => old.remove(), () => {});
    nw.animate([{ transform: `translateY(${100 * d}%)` }, { transform: 'translateY(0)' }], ez);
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
  const layoutGL = () => { if (LF) LF.layout(figR()); };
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
    el.style.transform = T(i, k1); el.style.opacity = O(k1); flo(el, k1);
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

  // look -> next look (inside the zoomed-in frame); resolves when settled
  const goTo = (n, d) => new Promise(res => {
    n = ((n % N) + N) % N; if (busy || mode !== 'look' || n === cur) return res();
    d = d || (n > cur ? 1 : -1);
    const prevI = cur, prev = LIST[cur]; cur = n; busy = true; setProg(0); rollLook(d); setOn(cur);
    const done = () => { busy = false; res(); };
    slideItems(prevI, d);
    if (reduce) { setStatic(); setMeta(); return done(); }
    textSwap();
    // the outfit changes as the new pair reaches the face
    const swap = () => ready(prev, LIST[cur])
      ? new Promise(r => liquid(prev, LIST[cur], d, () => { fig.style.opacity = 0; setStatic(); }, () => { fig.style.opacity = ''; r(); }))
      : figFade();
    new Promise(r => setTimeout(r, 120)).then(swap).then(done, done);
  });
  const metaIn = (dl = 0) => {
    ++mTok; meta.getAnimations({ subtree: true }).forEach(a => a.cancel()); setMeta(); if (reduce) return;
    metaEls.flatMap(words).forEach((w, i) => w.animate([{ transform: 'translateY(16px)', opacity: 0 }, { transform: 'translateY(0)', opacity: 1 }], { duration: 760, delay: dl + i * 22, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' }));
  };
  // a light band in the look's lens colour sweeps down the frame
  const scan = () => {
    if (reduce) return; scanEl.style.setProperty('--sc', LIST[cur].c.map(v => Math.round(v * 255)).join(','));
    scanEl.animate([{ transform: 'translateY(-140px)', opacity: 0 }, { opacity: 1, offset: .15 }, { opacity: 1, offset: .8 }, { transform: `translateY(${frame.offsetHeight}px)`, opacity: 0 }], { duration: 1400, easing: 'cubic-bezier(.45,0,.25,1)' });
  };
  const DZ = 1150, EZZ = 'cubic-bezier(.72,0,.16,1)', FIG0 = 'translate(0px,0px) translateX(-50%) scale(1)';
  const flip = i => { const R = figR(), L = LU[i]; return `translate(${(L.x + L.w / 2 - R.x - R.w / 2).toFixed(1)}px,${(L.y + L.h / 2 - R.y - R.h / 2).toFixed(1)}px) translateX(-50%) scale(${(L.h / R.h).toFixed(4)})`; };
  const away = j => `translate(${Math.sign(j) * (80 + 70 * Math.abs(j))}px,0) scale(.9)`;
  const sideIn = dl => els.forEach((el, i) => { const k = wrapK(i - cur); if (Math.abs(k) !== 1) return;
    el.animate([{ transform: T(i, k * 2), opacity: 0 }, { transform: T(i, k), opacity: O(k) }], { duration: 1200, delay: dl, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' }); });
  const keepFocus = (from, to) => { if (from.contains(document.activeElement)) to.focus({ preventScroll: true }); };

  // lineup -> look i: the look grows from its place in the row to the centre, the others drift away
  const zoomIn = async i => {
    if (busy || mode === 'look') return; busy = true; mode = 'look'; cur = i; seen = 1; setOn(i);
    setStatic(); setProg(0); rollLook(); sec.classList.remove('gc-lm');
    if (reduce) { line.classList.add('off'); fig.style.opacity = ''; place(); metaIn(); frameTo(lookRect()); keepFocus(line, allBtn); busy = false; return; }
    await LIST[i].figIm.decode().catch(() => {});
    luImgs[i].style.visibility = 'hidden'; fig.style.opacity = '';
    const fa = fig.animate([{ transform: flip(i) }, { transform: FIG0 }], { duration: DZ, easing: EZZ });
    luTs[i].animate([{ opacity: 1 }, { opacity: 0 }], { duration: 250, fill: 'forwards' });
    lus.forEach((b, j) => { if (j !== i) b.animate([{ transform: 'translate(0,0) scale(1)', opacity: .45 }, { transform: away(j - i), opacity: 0 }],
      { duration: 820, delay: 30 * (Math.abs(j - i) - 1), easing: 'cubic-bezier(.55,0,.2,1)', fill: 'forwards' }); });
    frameTo(lookRect(), DZ, EZZ);
    place(); sideIn(620); metaIn(620);
    await fa.finished.catch(() => {});
    keepFocus(line, allBtn); line.classList.add('off');
    lus.forEach(b => b.getAnimations().forEach(a => a.cancel())); luTs[i].getAnimations().forEach(a => a.cancel()); luImgs[i].style.visibility = '';
    lock(); scan(); busy = false;
  };
  // look -> lineup: the model shrinks back into its place in the row, the others return
  const zoomOut = async () => {
    if (busy || mode === 'line') return; busy = true; mode = 'line'; const i = cur; setOn(i); next = (i + 1) % N;
    sec.classList.add('gc-lm'); line.classList.remove('off'); keepFocus(frame, lus[i]);
    els.forEach((el, j) => { const k = wrapK(j - i), from = getComputedStyle(el).opacity; el.style.opacity = 0;
      if (!reduce && Math.abs(k) === 1) el.animate([{ transform: T(j, k), opacity: from }, { transform: T(j, k * 2), opacity: 0 }], { duration: 700, easing: 'cubic-bezier(.5,0,.75,0)' }); });
    if (reduce) { fig.style.opacity = 0; frameTo(lineRect(i)); busy = false; return; }
    luImgs[i].style.visibility = 'hidden';
    luTs[i].animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500, delay: DZ - 300, fill: 'backwards' });
    lus.forEach((b, j) => { if (j !== i) b.animate([{ transform: away(j - i), opacity: 0 }, { transform: 'translate(0,0) scale(1)', opacity: .45 }],
      { duration: 1000, delay: 380 + 40 * (Math.abs(j - i) - 1), easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' }); });
    const fa = fig.animate([{ transform: FIG0 }, { transform: flip(i) }], { duration: DZ, easing: EZZ, fill: 'forwards' });
    frameTo(lineRect(i), DZ, EZZ);
    await fa.finished.catch(() => {});
    luImgs[i].style.visibility = ''; fig.style.opacity = 0; fa.cancel(); lock(); busy = false;
  };

  // ---------- autoplay: a pause-aware clock (hover / keyboard focus / off screen / hidden tab) ----------
  let runTok = 0, lineIdle = 1500;
  const paused = () => sec.matches('.gc-hold,.gc-focus,.gc-pause,.gc-hidden');
  const chk = tok => { if (tok !== runTok) throw 0; };
  const wait = (ms, tok, onP) => new Promise((res, rej) => {
    let left = ms, last = performance.now();
    const f = now => { if (tok !== runTok) return rej(0); if (!paused()) left -= Math.min(100, now - last); last = now; if (onP) onP(clamp(1 - left / ms)); left <= 0 ? res() : requestAnimationFrame(f); };
    requestAnimationFrame(f);
  });
  const hopTo = async (j, tok, dwell) => { setOn(j); await frameTo(lineRect(j), 620); chk(tok); await wait(dwell, tok); };
  const loop = async tok => {
    try {
      for (;;) {
        chk(tok);
        if (mode === 'line') {
          // the viewfinder scans the row, locks focus, then the look zooms in
          await wait(lineIdle, tok); lineIdle = 1500;
          for (const j of [(next + 3) % N, (next + 1) % N]) if (j !== onI) await hopTo(j, tok, 420);
          setOn(next); await frameTo(lineRect(next), 620); chk(tok); lock(); await wait(560, tok);
          await zoomIn(next);
        } else {
          await wait(5000, tok, setProg); chk(tok);
          if (seen >= N) { await zoomOut(); lineIdle = 1600; } else { seen++; await goTo(cur + 1, 1); }
        }
      }
    } catch (e) { if (e !== 0) throw e; }
  };
  const restart = () => loop(++runTok);
  // the visitor takes control: run the action, then the loop resumes from there
  const user = async (fn, idle) => { if (busy) return; ++runTok; await fn(); if (idle) lineIdle = idle; if (shown && !reduce && !busy) restart(); };
  const go = d => user(() => goTo(cur + d, d));

  layoutItems(); layoutLine(); setStatic(); setMeta(); setProg(0); setOn(0); place(); frameTo(mode === 'look' ? lookRect() : lineRect(0));
  // near the screen: start decoding + uploading textures
  new IntersectionObserver((es, io) => { if (!es.some(e => e.isIntersecting)) return; io.disconnect(); preload(); if (LF) uploadAll(); }, { rootMargin: '120% 0px 120% 0px' }).observe(sec);
  // the model is hidden while the lineup shows
  if (!reduce) fig.style.opacity = 0;
  new IntersectionObserver(es => {
    const e = es[es.length - 1]; sec.classList.toggle('gc-pause', !e.isIntersecting);
    if (!e.isIntersecting || shown) return; shown = true;
    if (reduce) return place();
    // first view: the looks rise into the row one after another, then the viewfinder appears
    sec.classList.remove('gc-pre');
    lus.forEach((b, j) => b.animate([{ transform: 'translateY(56px)', opacity: 0 }, { transform: 'translateY(0)', opacity: j === onI ? 1 : .45 }], { duration: 1100, delay: 100 + j * 90, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' }));
    frame.animate([{ opacity: 0, transform: 'scale(1.18)' }, { opacity: 1, transform: 'scale(1)' }], { duration: 800, delay: 650, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' });
    restart();
  }, { threshold: .4 }).observe(sec);
  document.addEventListener('visibilitychange', () => sec.classList.toggle('gc-hidden', document.hidden));
  // lineup: the viewfinder follows the pointer / keyboard focus; click = zoom into that look
  lus.forEach((b, j) => {
    const aim = () => { if (mode === 'line' && !busy && shown) { setOn(j); frameTo(lineRect(j), 420); } };
    b.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') aim(); });
    b.addEventListener('focus', aim);
    b.addEventListener('click', () => user(() => zoomIn(j)));
  });
  allBtn.addEventListener('click', () => user(zoomOut, 6000));

  // pause the bar while the mouse is over the section or the keyboard is used inside it
  if (matchMedia('(hover: hover)').matches) {
    sec.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') sec.classList.add('gc-hold'); });
    sec.addEventListener('pointerleave', () => sec.classList.remove('gc-hold'));
  }
  sec.addEventListener('focusin', e => { if (e.target.matches(':focus-visible')) sec.classList.add('gc-focus'); });
  sec.addEventListener('focusout', e => { if (!sec.contains(e.relatedTarget)) sec.classList.remove('gc-focus'); });
  // click a faint side pair = go there
  els.forEach((el, i) => el.addEventListener('click', e => { const k = wrapK(i - cur); if (k !== 0) { e.preventDefault(); if (Math.abs(k) === 1) go(k); } }));
  // swipe / drag on the stage
  let sx = null, moved = false;
  stage.addEventListener('pointerdown', e => { sx = e.clientX; moved = false; });
  stage.addEventListener('pointerup', e => { if (sx === null) return; const dx = e.clientX - sx; sx = null; if (Math.abs(dx) > 50 && mode === 'look') { moved = true; go(dx < 0 ? 1 : -1); } });
  stage.addEventListener('pointercancel', () => { sx = null; });
  stage.addEventListener('click', e => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
  sec.addEventListener('keydown', e => {
    if (mode === 'look') { if (e.key === 'ArrowRight') go(1); else if (e.key === 'ArrowLeft') go(-1); else if (e.key === 'Escape') user(zoomOut, 6000); }
    else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { const j = lus.indexOf(document.activeElement); if (j >= 0) { e.preventDefault(); lus[(j + (e.key === 'ArrowRight' ? 1 : -1) + N) % N].focus(); } }
  });
  const relayout = () => { layoutItems(); layoutLine(); layoutGL(); if (!busy) { place(); frameTo(mode === 'look' ? lookRect() : lineRect(onI)); } };
  layoutGL(); addEventListener('resize', relayout);
  if (!fig.complete) fig.addEventListener('load', relayout, { once: true });
})();
