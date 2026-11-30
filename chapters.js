// Chapters: a field of particles that re-forms into a new shape for each step
// of "How I work": code brackets, a shield, a flag, a padlock.
// Plain 2D canvas, no libraries. Each particle has a depth, so the shape turns
// in perspective as the pointer moves. The loop only runs while the stage is on
// screen and the tab is visible. With reduced motion the shape changes in place.
// Without JavaScript the chapters read as a plain list.

(() => {
  const section = document.querySelector('.chapters');
  const canvas = section && section.querySelector('.stage-canvas');
  if (!canvas || !canvas.getContext || !('IntersectionObserver' in window)) return;

  const ctx = canvas.getContext('2d');
  const chapters = Array.from(section.querySelectorAll('.chapter'));
  const dots = Array.from(section.querySelectorAll('.stage-dots li'));
  const counter = section.querySelector('.stage-now');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const small = window.matchMedia('(max-width: 899px)');

  document.documentElement.classList.add('has-stage');

  const COUNT = small.matches ? 750 : 1500;
  const GRID = 220; // the offscreen canvas the shapes are drawn on

  // --- Shapes: draw each one offscreen, then sample its filled pixels. ---
  const shapes = {
    code(g) {
      g.lineWidth = 20;
      g.lineCap = 'round';
      g.lineJoin = 'round';
      g.beginPath();
      g.moveTo(78, 58); g.lineTo(28, 110); g.lineTo(78, 162);
      g.moveTo(142, 58); g.lineTo(192, 110); g.lineTo(142, 162);
      g.moveTo(124, 40); g.lineTo(96, 180);
      g.stroke();
    },
    shield(g) {
      g.lineWidth = 16;
      g.lineJoin = 'round';
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(110, 22);
      g.lineTo(182, 48);
      g.lineTo(182, 104);
      g.bezierCurveTo(182, 148, 152, 180, 110, 198);
      g.bezierCurveTo(68, 180, 38, 148, 38, 104);
      g.lineTo(38, 48);
      g.closePath();
      g.stroke();
      g.lineWidth = 18;
      g.beginPath();
      g.moveTo(78, 110); g.lineTo(102, 134); g.lineTo(146, 86);
      g.stroke();
    },
    flag(g) {
      g.lineWidth = 12;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(52, 26); g.lineTo(52, 200);
      g.stroke();
      g.beginPath();
      g.moveTo(58, 34);
      g.bezierCurveTo(96, 14, 122, 54, 178, 34);
      g.lineTo(178, 112);
      g.bezierCurveTo(122, 132, 96, 92, 58, 112);
      g.closePath();
      g.fill();
    },
    lock(g) {
      g.lineWidth = 16;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(66, 100);
      g.lineTo(66, 72);
      g.arc(110, 72, 44, Math.PI, 0);
      g.lineTo(154, 100);
      g.stroke();
      g.fillRect(40, 98, 140, 104);
      g.globalCompositeOperation = 'destination-out';
      g.beginPath();
      g.arc(110, 140, 13, 0, Math.PI * 2);
      g.fill();
      g.fillRect(104, 146, 12, 30);
      g.globalCompositeOperation = 'source-over';
    },
  };

  function sample(draw) {
    const off = document.createElement('canvas');
    off.width = GRID;
    off.height = GRID;
    const g = off.getContext('2d', { willReadFrequently: true });
    g.fillStyle = '#fff';
    g.strokeStyle = '#fff';
    draw(g);
    const data = g.getImageData(0, 0, GRID, GRID).data;
    const hits = [];
    for (let y = 0; y < GRID; y += 2) {
      for (let x = 0; x < GRID; x += 2) {
        if (data[(y * GRID + x) * 4 + 3] > 128) hits.push(x, y);
      }
    }
    // Pick COUNT points (with repeats if the shape is small), centred on 0.
    const out = new Float32Array(COUNT * 3);
    for (let i = 0; i < COUNT; i += 1) {
      const k = (Math.random() * (hits.length / 2)) | 0;
      out[i * 3] = (hits[k * 2] + Math.random() * 2 - GRID / 2) / (GRID / 2);
      out[i * 3 + 1] = (hits[k * 2 + 1] + Math.random() * 2 - GRID / 2) / (GRID / 2);
      out[i * 3 + 2] = (Math.random() - 0.5) * 0.32; // depth gives the shape volume
    }
    return out;
  }

  const targets = {};
  Object.keys(shapes).forEach((name) => { targets[name] = sample(shapes[name]); });

  // Particles start as a loose sphere, so the first shape assembles itself.
  const pos = new Float32Array(COUNT * 3);
  const vel = new Float32Array(COUNT * 3);
  const delay = new Float32Array(COUNT);
  const tone = new Uint8Array(COUNT);
  for (let i = 0; i < COUNT; i += 1) {
    const u = Math.random() * Math.PI * 2;
    const v = Math.acos(Math.random() * 2 - 1);
    const r = 1.4 + Math.random() * 0.8;
    pos[i * 3] = r * Math.sin(v) * Math.cos(u);
    pos[i * 3 + 1] = r * Math.sin(v) * Math.sin(u);
    pos[i * 3 + 2] = r * Math.cos(v);
    delay[i] = Math.random();
    tone[i] = Math.random() < 0.08 ? 1 : 0; // a few gold sparks among the mint
  }

  let current = targets[chapters[0].dataset.shape];
  let switchedAt = 0;

  // --- Sizing ---
  let width = 0;
  let height = 0;
  let scale = 1;
  function resize() {
    const box = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = box.width;
    height = box.height;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    scale = Math.min(width, height) * 0.36;
    if (!running) draw(performance.now());
  }

  // --- Pointer: turn the shape toward it ---
  let aimX = 0;
  let aimY = 0;
  let rotX = 0;
  let rotY = 0;
  window.addEventListener('pointermove', (event) => {
    aimY = (event.clientX / window.innerWidth - 0.5) * 0.9;
    aimX = (event.clientY / window.innerHeight - 0.5) * -0.5;
  }, { passive: true });

  // --- Frame ---
  function step(now) {
    const since = (now - switchedAt) / 1000;
    for (let i = 0; i < COUNT; i += 1) {
      if (since < delay[i] * 0.5) continue; // staggered start, so the shape sweeps in
      for (let a = 0; a < 3; a += 1) {
        const j = i * 3 + a;
        vel[j] = (vel[j] + (current[j] - pos[j]) * 0.022) * 0.86;
        pos[j] += vel[j];
      }
    }
  }

  function draw(now) {
    const t = now / 1000;
    // Ease toward the pointer, plus a slow sway so the depth reads on touch screens.
    rotX += (aimX + Math.sin(t * 0.35) * 0.08 - rotX) * 0.05;
    rotY += (aimY + Math.sin(t * 0.25) * 0.28 - rotY) * 0.05;
    const cx = Math.cos(rotX);
    const sx = Math.sin(rotX);
    const cy = Math.cos(rotY);
    const sy = Math.sin(rotY);
    const ox = width / 2;
    const oy = height / 2;

    ctx.clearRect(0, 0, width, height);
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < COUNT; i += 1) {
      const x = pos[i * 3];
      const y = pos[i * 3 + 1];
      const z = pos[i * 3 + 2];
      // rotate around Y, then X
      const x1 = x * cy + z * sy;
      const z1 = -x * sy + z * cy;
      const y2 = y * cx - z1 * sx;
      const z2 = y * sx + z1 * cx;
      const p = 2.6 / (2.6 + z2); // perspective
      const size = Math.max(0.6, 1.9 * p);
      const alpha = Math.max(0.12, Math.min(1, 0.95 - z2 * 0.9));
      ctx.fillStyle = tone[i]
        ? `rgba(242, 193, 78, ${alpha.toFixed(2)})`
        : `rgba(127, 178, 255, ${(alpha * 0.85).toFixed(2)})`;
      ctx.fillRect(ox + x1 * scale * p, oy + y2 * scale * p, size, size);
    }
    ctx.globalCompositeOperation = 'source-over';
  }

  let running = false;
  let visible = false;
  let raf = 0;
  function loop(now) {
    raf = 0;
    if (!running) return;
    step(now);
    draw(now);
    raf = requestAnimationFrame(loop);
  }
  function update() {
    const shouldRun = visible && !document.hidden && !reduced.matches;
    if (shouldRun && !running) {
      running = true;
      raf = requestAnimationFrame(loop);
    } else if (!shouldRun && running) {
      running = false;
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    }
  }

  function snap() {
    // Reduced motion: jump straight to the shape and draw once.
    pos.set(current);
    vel.fill(0);
    draw(0);
  }

  // --- Which chapter is in view ---
  function activate(index) {
    chapters.forEach((ch, i) => ch.classList.toggle('is-active', i === index));
    dots.forEach((dot, i) => dot.classList.toggle('is-on', i === index));
    if (counter) counter.textContent = String(index + 1).padStart(2, '0');
    const next = targets[chapters[index].dataset.shape];
    if (next === current && switchedAt) return;
    current = next;
    switchedAt = performance.now();
    if (reduced.matches) snap();
  }

  const spy = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) activate(chapters.indexOf(entry.target));
    });
  }, { rootMargin: '-45% 0px -45% 0px' });
  chapters.forEach((ch) => spy.observe(ch));

  const seen = new IntersectionObserver((entries) => {
    visible = entries.some((entry) => entry.isIntersecting);
    update();
  });
  seen.observe(canvas);

  document.addEventListener('visibilitychange', update);
  reduced.addEventListener('change', () => { update(); if (reduced.matches) snap(); });
  window.addEventListener('resize', resize);

  activate(0);
  resize();
  if (reduced.matches) snap();
})();
