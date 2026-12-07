/* Study 003 — Signal Field. A grid of needles, each on its own spring, that turn to face
   the pointer. Click or tap to send a pulse. When nobody is touching it, it drifts. */
(() => {
  'use strict';
  const canvas = document.querySelector('#field');
  const ctx = canvas?.getContext('2d');
  if (!canvas || !ctx) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const countLabel = document.querySelector('#field-count');
  const TAU = Math.PI * 2;
  const SPACING = 26;
  let width = 1, height = 1, dpr = 1, needles = [], pulses = [];
  const pointer = { x: 0, y: 0, inside: false }, ghost = { x: 0, y: 0 };
  let visible = false, paused = reduced.matches, frame = null, last = 0, clock = 0;

  const wrap = angle => ((angle + Math.PI) % TAU + TAU) % TAU - Math.PI;

  function layout() {
    width = Math.max(1, canvas.clientWidth); height = Math.max(1, canvas.clientHeight);
    dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr);
    const cols = Math.max(2, Math.floor(width / SPACING)), rows = Math.max(2, Math.floor(height / SPACING));
    const ox = (width - (cols - 1) * SPACING) / 2, oy = (height - (rows - 1) * SPACING) / 2;
    if (!needles.length || !ghost.x) { ghost.x = width * .5; ghost.y = height * .5; }
    needles = [];
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const x = ox + col * SPACING, y = oy + row * SPACING;
        needles.push({ x, y, angle: Math.atan2(ghost.y - y, ghost.x - x), velocity: 0, heat: 0 });
      }
    }
    if (countLabel) countLabel.textContent = `/ ${needles.length.toLocaleString('en-US')} needles`;
    render();
    request();
  }

  function aim() {
    if (pointer.inside || reduced.matches || paused) return pointer.inside ? pointer : ghost;
    return {
      x: width * (.5 + Math.cos(clock * .43) * .33),
      y: height * (.5 + Math.sin(clock * .71) * .3),
    };
  }

  function step(dt) {
    clock += dt;
    const target = aim();
    const follow = reduced.matches ? 1 : 1 - Math.exp(-dt * (pointer.inside ? 14 : 3));
    ghost.x += (target.x - ghost.x) * follow;
    ghost.y += (target.y - ghost.y) * follow;
    pulses.forEach(pulse => { pulse.age += dt; });
    pulses = pulses.filter(pulse => pulse.age < 1.6);
    for (const needle of needles) {
      const dx = ghost.x - needle.x, dy = ghost.y - needle.y;
      const desired = Math.atan2(dy, dx);
      if (reduced.matches) { needle.angle = desired; continue; }
      needle.velocity += wrap(desired - needle.angle) * 70 * dt;
      needle.velocity *= Math.exp(-dt * 7.5);
      for (const pulse of pulses) {
        const distance = Math.hypot(needle.x - pulse.x, needle.y - pulse.y);
        const band = Math.abs(distance - pulse.age * 560);
        if (band < 26) {
          const strength = (1 - band / 26) * (1 - pulse.age / 1.6);
          needle.velocity += strength * 34 * dt * 8;
          needle.heat = Math.max(needle.heat, strength);
        }
      }
      needle.angle += needle.velocity * dt;
      needle.heat *= Math.exp(-dt * 2.2);
    }
  }

  function render() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);
    ctx.lineCap = 'round';
    for (const needle of needles) {
      const distance = Math.hypot(ghost.x - needle.x, ghost.y - needle.y);
      const near = Math.max(0, 1 - distance / 190);
      const glow = Math.min(1, Math.max(near * near, needle.heat));
      const length = 5 + near * 9 + needle.heat * 7;
      const cos = Math.cos(needle.angle), sin = Math.sin(needle.angle);
      ctx.strokeStyle = glow > .04
        ? `rgba(${Math.round(238 + (250 - 238) * glow)},${Math.round(234 + (79 - 234) * glow)},${Math.round(225 + (45 - 225) * glow)},${.42 + glow * .58})`
        : 'rgba(238,234,225,.38)';
      ctx.lineWidth = 1.3 + glow * 1.2;
      ctx.beginPath();
      ctx.moveTo(needle.x - cos * length * .5, needle.y - sin * length * .5);
      ctx.lineTo(needle.x + cos * length * .5, needle.y + sin * length * .5);
      ctx.stroke();
    }
    for (const pulse of pulses) {
      ctx.strokeStyle = `rgba(250,79,45,${.55 * (1 - pulse.age / 1.6)})`;
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(pulse.x, pulse.y, pulse.age * 560, 0, TAU); ctx.stroke();
    }
    ctx.strokeStyle = '#fa4f2d'; ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(ghost.x - 7, ghost.y); ctx.lineTo(ghost.x + 7, ghost.y);
    ctx.moveTo(ghost.x, ghost.y - 7); ctx.lineTo(ghost.x, ghost.y + 7);
    ctx.stroke();
  }

  function settled() {
    if (pulses.length) return false;
    return needles.every(needle => Math.abs(needle.velocity) < .002 && needle.heat < .01);
  }
  function tick(now) {
    frame = null;
    if (!visible || document.hidden) { last = 0; return; }
    const dt = last ? Math.min(.05, (now - last) / 1000) : 1 / 60;
    last = now;
    step(dt);
    render();
    const drifting = !paused && !reduced.matches;
    if (drifting || pointer.inside || !settled()) request();
    else last = 0;
  }
  function request() {
    if (frame === null && visible && !document.hidden) frame = requestAnimationFrame(tick);
  }

  function locate(event) {
    const rect = canvas.getBoundingClientRect();
    pointer.x = event.clientX - rect.left; pointer.y = event.clientY - rect.top;
  }
  canvas.addEventListener('pointermove', event => { locate(event); pointer.inside = true; request(); });
  canvas.addEventListener('pointerenter', event => { locate(event); pointer.inside = true; request(); });
  canvas.addEventListener('pointerleave', () => { pointer.inside = false; request(); });
  canvas.addEventListener('pointerdown', event => {
    locate(event);
    if (event.pointerType !== 'mouse') pointer.inside = true;
    pulses.push({ x: pointer.x, y: pointer.y, age: 0 });
    if (pulses.length > 6) pulses.shift();
    window.dispatchEvent(new CustomEvent('field:pulse'));
    request();
  });
  canvas.addEventListener('pointerup', event => { if (event.pointerType !== 'mouse') pointer.inside = false; });

  new ResizeObserver(layout).observe(canvas);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(entries => { visible = entries[0].isIntersecting; last = 0; request(); }, { rootMargin: '120px' }).observe(canvas);
  } else visible = true;
  document.addEventListener('visibilitychange', request);
  reduced.addEventListener('change', event => { if (event.matches) paused = true; request(); });

  window.SignalField = Object.freeze({
    setPaused(value) { paused = Boolean(value); last = 0; request(); },
    count() { return needles.length; },
  });
})();
