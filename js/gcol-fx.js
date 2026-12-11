// "Explore Categories" try-out effects (self-contained; delete this file + the "gcol FX" CSS block to remove):
// - a soft ground shadow under the model (it breathes with the model, see CSS);
// - lineup figures get their index for the idle wave;
// - desktop: pointer depth — title, model and side glasses shift by different amounts, glasses tilt,
//   and the lens glint follows the cursor (smoothed; writes --mx / --my on the section).
(() => {
  const sec = document.getElementById('gcol'); if (!sec) return;
  const stage = sec.querySelector('.gc-stage'), fig = sec.querySelector('.gc-fig'); if (!stage || !fig) return;
  const ground = document.createElement('i'); ground.className = 'gc-ground'; ground.setAttribute('aria-hidden', 'true');
  stage.insertBefore(ground, stage.firstChild);
  const layout = () => {
    const w = fig.offsetWidth, h = fig.offsetHeight, x = fig.offsetLeft - w / 2, y = fig.offsetTop;
    Object.assign(ground.style, { left: x + w * .2 + 'px', top: y + h * .965 + 'px', width: w * .6 + 'px', height: Math.max(12, h * .03) + 'px' });
  };
  layout(); addEventListener('resize', layout); fig.addEventListener('load', layout);
  // lineup buttons are created by gcol.js (loaded before this file)
  sec.querySelectorAll('.gc-lu').forEach((b, j) => b.style.setProperty('--j', j));
  // model photo, outfit-change canvas and ground shadow breathe on one clock, so swapping between them never jumps
  const sync = () => [fig, ground, ...stage.querySelectorAll('.gc-cv')].forEach(el =>
    el.getAnimations().forEach(a => { if (a.animationName && a.startTime !== 0) a.startTime = 0; }));
  sync(); requestAnimationFrame(sync); fig.addEventListener('load', sync);

  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  let tx = 0, ty = 0, x = 0, y = 0, raf = 0;
  const tick = () => {
    x += (tx - x) * .08; y += (ty - y) * .08;
    sec.style.setProperty('--mx', x.toFixed(4)); sec.style.setProperty('--my', y.toFixed(4));
    raf = Math.abs(tx - x) + Math.abs(ty - y) > .001 ? requestAnimationFrame(tick) : 0;
  };
  const kick = () => { if (!raf) raf = requestAnimationFrame(tick); };
  sec.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    const r = sec.getBoundingClientRect();
    tx = Math.max(-1, Math.min(1, (e.clientX - r.left) / r.width * 2 - 1)); ty = Math.max(-1, Math.min(1, (e.clientY - r.top) / r.height * 2 - 1));
    sec.classList.add('gc-ptr'); kick();
  });
  sec.addEventListener('pointerleave', () => { tx = 0; ty = 0; sec.classList.remove('gc-ptr'); kick(); });
})();
