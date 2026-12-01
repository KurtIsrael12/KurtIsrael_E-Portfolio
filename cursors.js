// Cursor swarm: a crew of small coloured cursors trails the pointer like
// collaborators in a design tool. Hover a card, button or heading and they
// fly to its edges while a selection box with corner handles and its live
// size ("482 × 160") snaps around it. Desktop pointers only; switched off
// for reduced motion. One canvas, pointer-events none, and the loop sleeps
// once everything has settled.

(() => {
  const fine = window.matchMedia('(hover: hover) and (pointer: fine)');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (!fine.matches || reduced.matches) return;

  const TARGETS = [
    '.project', '.tile', '.btn', '.pick', '.chapter', '.stats li',
    '.terminal', '.practice li', '.award', '.section h2', '.hero-name',
    '.hero-portrait', '.ctf', '.coupon', '.record-list li',
  ].join(',');
  const COLOURS = ['#7fb2ff', '#f2c14e', '#ff6b8b', '#b48cff', '#ff9f43', '#5b9dff', '#f5f7fa', '#ffd36e', '#ff8fb1', '#8fb8ff'];
  const SELECT = '#4d8dff';

  const canvas = document.createElement('canvas');
  canvas.className = 'cursor-swarm';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.appendChild(canvas);
  const ctx = canvas.getContext('2d');

  let w = 0;
  let h = 0;
  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    wake();
  };

  const mouse = { x: -200, y: -200, inside: false };
  let lastMove = 0;
  const crew = COLOURS.map((colour, i) => ({
    colour,
    x: -100 - i * 20,
    y: -100,
    vx: 0,
    vy: 0,
    angle: (i / COLOURS.length) * Math.PI * 2,
    radius: 26 + (i % 4) * 12,
    speed: 0.05 + (i % 3) * 0.012,
    jitter: Math.random() * 1000,
  }));

  // The selection box glides between targets.
  let target = null;
  const box = { x: 0, y: 0, w: 0, h: 0, a: 0 };
  const label = (el) => {
    const cls = [...el.classList].find((c) => !c.startsWith('is-')) || '';
    return `${el.tagName.toLowerCase()}${cls ? `.${cls}` : ''}`;
  };

  document.addEventListener('pointermove', (event) => {
    mouse.x = event.clientX;
    mouse.y = event.clientY;
    mouse.inside = true;
    lastMove = performance.now();
    wake();
  }, { passive: true });
  document.addEventListener('pointerover', (event) => {
    const el = event.target instanceof Element ? event.target.closest(TARGETS) : null;
    if (el !== target) { target = el; wake(); }
  });
  document.documentElement.addEventListener('pointerleave', () => { mouse.inside = false; target = null; wake(); });
  window.addEventListener('scroll', wake, { passive: true });
  window.addEventListener('resize', resize);

  // A cursor's spot on the selected element: spread around its outline.
  const perimeterPoint = (r, t) => {
    const p = 2 * (r.width + r.height);
    let d = t * p;
    if (d < r.width) return [r.left + d, r.top];
    d -= r.width;
    if (d < r.height) return [r.right, r.top + d];
    d -= r.height;
    if (d < r.width) return [r.right - d, r.bottom];
    d -= r.width;
    return [r.left, r.bottom - d];
  };

  const drawCursor = (x, y, colour) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, 13);
    ctx.lineTo(3.4, 9.8);
    ctx.lineTo(6, 15);
    ctx.lineTo(8.2, 14);
    ctx.lineTo(5.6, 9);
    ctx.lineTo(10, 9);
    ctx.closePath();
    ctx.fillStyle = colour;
    ctx.strokeStyle = 'rgba(10, 12, 16, 0.85)';
    ctx.lineWidth = 1.2;
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  };

  const drawSelection = (rect) => {
    const { x, y } = box;
    const bw = box.w;
    const bh = box.h;
    ctx.globalAlpha = box.a;
    ctx.strokeStyle = SELECT;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x, y, bw, bh);
    // corner handles
    ctx.fillStyle = '#ffffff';
    [[x, y], [x + bw, y], [x, y + bh], [x + bw, y + bh]].forEach(([hx, hy]) => {
      ctx.fillRect(hx - 3.5, hy - 3.5, 7, 7);
      ctx.strokeRect(hx - 3.5, hy - 3.5, 7, 7);
    });
    // size chip, centred under the box
    ctx.font = '600 11px "JetBrains Mono", ui-monospace, monospace';
    const size = `${Math.round(rect.width)} × ${Math.round(rect.height)}`;
    const tw = ctx.measureText(size).width + 12;
    const cx = Math.min(Math.max(x + bw / 2 - tw / 2, 4), w - tw - 4);
    const cy = Math.min(y + bh + 8, h - 24);
    ctx.fillStyle = SELECT;
    ctx.beginPath();
    ctx.roundRect(cx, cy, tw, 18, 4);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillText(size, cx + 6, cy + 13);
    // element name above the top-left corner, like a frame label
    ctx.font = '500 11px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillStyle = SELECT;
    ctx.fillText(label(target || document.body), x, Math.max(y - 7, 12));
    ctx.globalAlpha = 1;
  };

  let raf = 0;
  let idleFrames = 0;
  function wake() {
    idleFrames = 0;
    if (!raf) raf = requestAnimationFrame(frame);
  }

  function frame(now) {
    raf = 0;
    const rect = target ? target.getBoundingClientRect() : null;
    const visibleRect = rect && rect.bottom > 0 && rect.top < h && rect.width > 0;

    // selection box eases toward the target's rectangle
    if (visibleRect) {
      if (box.a < 0.05) { box.x = rect.left; box.y = rect.top; box.w = rect.width; box.h = rect.height; }
      box.x += (rect.left - box.x) * 0.25;
      box.y += (rect.top - box.y) * 0.25;
      box.w += (rect.width - box.w) * 0.25;
      box.h += (rect.height - box.h) * 0.25;
      box.a += (1 - box.a) * 0.2;
    } else {
      box.a += (0 - box.a) * 0.2;
    }

    const active = now - lastMove < 2000;
    let moving = 0;
    crew.forEach((c, i) => {
      let tx;
      let ty;
      if (visibleRect) {
        // spread out along the outline and fidget there, as if working on it
        const t = (i + 0.5) / crew.length;
        [tx, ty] = perimeterPoint(rect, t);
        if (active) {
          tx += Math.sin(now / 260 + c.jitter) * 3;
          ty += Math.cos(now / 310 + c.jitter) * 3;
        }
      } else if (mouse.inside) {
        if (active) c.angle += 0.004 + (i % 3) * 0.002;
        tx = mouse.x + Math.cos(c.angle) * c.radius + 8;
        ty = mouse.y + Math.sin(c.angle) * c.radius + 10;
      } else {
        tx = -60;
        ty = h + 60;
      }
      const ax = (tx - c.x) * c.speed;
      const ay = (ty - c.y) * c.speed;
      c.vx = (c.vx + ax) * 0.78;
      c.vy = (c.vy + ay) * 0.78;
      c.x += c.vx;
      c.y += c.vy;
      moving += Math.abs(c.vx) + Math.abs(c.vy);
    });

    ctx.clearRect(0, 0, w, h);
    if (box.a > 0.02 && (visibleRect || box.w)) drawSelection(rect || { width: box.w, height: box.h });
    crew.forEach((c) => drawCursor(c.x, c.y, c.colour));

    // keep running while anything moves, the pointer orbits, or a box is up
    const busy = moving > 0.3 || (box.a > 0.02 && box.a < 0.98) || active;
    idleFrames = busy ? 0 : idleFrames + 1;
    if (idleFrames < 30) raf = requestAnimationFrame(frame);
    // asleep: the last frame stays drawn until the pointer moves again
  }

  resize();
})();
