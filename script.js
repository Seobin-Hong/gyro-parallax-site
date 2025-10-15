(() => {
  const scene = document.getElementById('scene');
  const layers = [...document.querySelectorAll('.layer')];
  const btn = document.getElementById('enable');
  const hint = document.getElementById('hint');

  // Config
  const MAX_SHIFT = 110; // px at depth=1
  const ROLL_EFFECT = 6; // deg
  const SMOOTHING = 0.18; // 0..1
  const USE_ROTATE = false;


  const invertX = 1;   // set -1 to flip X
  const invertY = 1;   // set -1 to flip Y

  const orient = document.getElementById('orient');
  const calibrateBtn = document.getElementById('calibrate');
  let offsetX = 0, offsetY = 0;

  function updateOrient(){
    const isLandscape = window.matchMedia('(orientation: landscape)').matches;
    orient.classList.toggle('hidden', isLandscape);
  }
  updateOrient();
  window.addEventListener('orientationchange', updateOrient);
  window.addEventListener('resize', updateOrient);

  calibrateBtn.addEventListener('click', () => { offsetX = -targetX; offsetY = -targetY; });



  let targetX = 0, targetY = 0;
  let curX = 0, curY = 0, curR = 0;
  let hasMotion = false;

  function lerp(a,b,t){ return a + (b-a)*t; }
  function clamp(v, min, max){ return Math.max(min, Math.min(max, v)); }

  function applyTransforms() {
    curX = lerp(curX, targetX, SMOOTHING);
    curY = lerp(curY, targetY, SMOOTHING);
    const rotate = lerp(curR, (USE_ROTATE ? (targetX / MAX_SHIFT) * ROLL_EFFECT : 0), SMOOTHING);
    curR = rotate;

    layers.forEach((el) => {
      const depth = Number(el.dataset.depth || 0);
      const x = curX * depth;
      const y = curY * depth;
      el.style.transform = `translate3d(calc(-50% + ${x}px), calc(-50% + ${y}px), 0) rotate(${rotate}deg)`;
    });

    requestAnimationFrame(applyTransforms);
  }
  requestAnimationFrame(applyTransforms);

  // Fallback: mouse / pointer move
  scene.addEventListener('pointermove', (e) => {
    if (hasMotion) return;
    const r = scene.getBoundingClientRect();
    const nx = (e.clientX - r.left) / r.width;  // 0..1
    const ny = (e.clientY - r.top) / r.height; // 0..1
    targetX = clamp((nx - 0.5) * 2 * MAX_SHIFT, -MAX_SHIFT, MAX_SHIFT);
    targetY = clamp((ny - 0.5) * 2 * MAX_SHIFT, -MAX_SHIFT, MAX_SHIFT);
  });

  // Device orientation
  function handleOrientation(event){
    hasMotion = true;
    // event.beta: -180..180 (front-back tilt)
    // event.gamma: -90..90 (left-right tilt)
    // We map gamma -> x, beta -> y, tuned for landscape and portrait.
    let beta = event.beta || 0;
    let gamma = event.gamma || 0;

    // Normalize ranges to -1..1
    const nx = clamp(gamma / 45, -1, 1); // left/right
    const ny = clamp(beta / 45, -1, 1);  // front/back

    // If device is in landscape, swap axes more naturally
    const isLandscape = window.matchMedia('(orientation: landscape)').matches;

    const tx = (isLandscape ? -ny : nx) * MAX_SHIFT * invertX + offsetX;
    const ty = (isLandscape ? -nx : -ny) * MAX_SHIFT * invertY + offsetY;

    targetX = clamp(tx, -MAX_SHIFT, MAX_SHIFT);
    targetY = clamp(ty, -MAX_SHIFT, MAX_SHIFT);
  }

  async function enableMotion(){
    try{
      if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
        const res = await DeviceOrientationEvent.requestPermission();
        if (res !== 'granted') throw new Error('Permission denied');
      }
      window.addEventListener('deviceorientation', handleOrientation, true);
      btn.style.display = 'none';
      hint.textContent = 'Motion enabled ✅ Tilt your phone.';
    }catch(err){
      hint.textContent = 'Motion not available. Try moving your mouse.';
      console.warn(err);
    }
  }

  btn.addEventListener('click', enableMotion);

  // Auto-enable on platforms that don't require a user gesture
  if (typeof DeviceOrientationEvent !== 'undefined' &&
      typeof DeviceOrientationEvent.requestPermission === 'undefined') {
    window.addEventListener('load', enableMotion, { once: true });
  }

  // Resize handling keeps layers centered
  window.addEventListener('resize', () => {
    // Nothing special needed here; transform uses -50% centering.
  });
})();