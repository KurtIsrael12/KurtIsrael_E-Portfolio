// Builder cursors: a crew of small coloured cursors that appear to make the
// page as you scroll. Each block starts as a grey wireframe placeholder;
// a free cursor flies to its top-left corner and drags a selection box
// to the bottom-right, revealing the real content behind it and showing the
// block's name and size ("li.project  532 × 755"), then fades out. A cursor
// is only on screen while it is building something; they ignore your mouse.
//
// Everything is drawn on one fixed canvas with pointer-events off, so the
// page underneath is untouched. Without JavaScript, or with reduced motion,
// there are no placeholders and nothing is hidden. A placeholder that waits
// more than about a second for a cursor fades away on its own, so content is
// never held back for long.

(() => {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (reduced.matches || !('IntersectionObserver' in window)) return;

  const TARGETS = [
    '.tray', '.stats li', '.chapters-head h2', '.section > h2', '.section-intro',
    '.project', '.ledger', '.practice-item', '.record-list li', '.shot',
    '.timeline > li', '.pick', '.player-slot', '.ctf', '.contact h2',
  ].join(',');
  const COLOURS = ['#7fb2ff', '#f2c14e', '#ff6b8b', '#b48cff', '#ff9f43', '#5b9dff', '#f5f7fa', '#ffd36e', '#ff8fb1', '#8fb8ff', '#f2c14e', '#b48cff', '#ff6b8b', '#7fb2ff', '#ff9f43', '#ffd36e'];
  const SELECT = '#4d8dff';
  const BUILD_MS = 520;   // corner-to-corner drag
  const HOLD_MS = 260;    // box stays up with its size label
  const GIVE_UP_MS = 1200;

  const canvas = document.createElement('canvas');
  canvas.className = 'cursor-swarm';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.appendChild(canvas);
  const ctx = canvas.getContext('2d');
  const header = document.querySelector('.site-header');

  let w = window.innerWidth;
  let h = window.innerHeight;
  let raf = 0;
  let quiet = 0;
  function wake() {
    quiet = 0;
    if (!raf) raf = requestAnimationFrame(frame);
  }
  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    wake();
  };

  // ---- jobs: one per block ----
  const jobs = new Map();
  const els = Array.from(document.querySelectorAll(TARGETS));
  els.forEach((el) => jobs.set(el, {
    state: 'pending', visible: false, since: 0, agent: null, fade: 1,
    light: Boolean(el.closest('.band--paper, .band--sky')),
    name: `${el.tagName.toLowerCase()}${el.classList[0] ? `.${el.classList[0]}` : ''}`,
  }));

  const io = new IntersectionObserver((entries) => {
    const now = performance.now();
    entries.forEach((entry) => {
      const job = jobs.get(entry.target);
      if (!job) return;
      job.visible = entry.isIntersecting;
      if (job.visible && job.state === 'pending' && !job.since) job.since = now;
    });
    wake();
  });
  els.forEach((el) => io.observe(el));

  // ---- the crew ----
  const crew = COLOURS.map((colour, i) => ({
    colour,
    x: (0.1 + 0.8 * (i / COLOURS.length)) * w,
    y: h * (0.3 + 0.4 * Math.random()),
    vx: 0,
    vy: 0,
    job: null,
    phase: 'idle', // idle -> travel -> drag -> hold -> idle
    alpha: 0,      // only visible while working
    t0: 0,
  }));

  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

  function assign(now) {
    const free = crew.filter((c) => c.phase === 'idle');
    if (!free.length) return;
    const waiting = [];
    jobs.forEach((job, el) => {
      if (job.state === 'pending' && job.visible && job.fade === 1) waiting.push([el, el.getBoundingClientRect()]);
    });
    waiting.sort((a, b) => a[1].top - b[1].top || a[1].left - b[1].left); // reading order
    waiting.forEach(([el, r]) => {
      if (!free.length) return;
      let best = 0;
      let bestD = Infinity;
      free.forEach((c, i) => {
        const d = (c.x - r.left) ** 2 + (c.y - r.top) ** 2;
        if (d < bestD) { bestD = d; best = i; }
      });
      const agent = free.splice(best, 1)[0];
      const job = jobs.get(el);
      if (agent.alpha < 0.05) {
        // hidden: appear just outside the block's corner and fly in
        agent.x = r.left - 6;
        agent.y = r.top - 6;
        agent.vx = 0;
        agent.vy = 0;
      }
      agent.job = el;
      agent.phase = 'travel';
      agent.t0 = now;
      job.agent = agent;
      job.state = 'claimed';
    });
  }

  // ---- drawing ----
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

  // Covers the part of a block that is not built yet. The built part grows
  // from the top-left corner to (rx, ry).
  const drawPlaceholder = (r, job, rx, ry) => {
    ctx.globalAlpha = job.fade;
    ctx.fillStyle = job.light ? 'rgb(214, 222, 236)' : 'rgb(24, 28, 35)';
    if (rx <= r.left && ry <= r.top) {
      ctx.beginPath();
      ctx.roundRect(r.left, r.top, r.width, r.height, 10);
      ctx.fill();
      ctx.strokeStyle = job.light ? 'rgba(11, 19, 38, 0.18)' : 'rgba(255, 255, 255, 0.1)';
      ctx.lineWidth = 1;
      ctx.setLineDash([5, 5]);
      ctx.strokeRect(r.left + 0.5, r.top + 0.5, r.width - 1, r.height - 1);
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.moveTo(r.left, r.top); ctx.lineTo(r.right, r.bottom);
      ctx.moveTo(r.right, r.top); ctx.lineTo(r.left, r.bottom);
      ctx.stroke();
    } else {
      ctx.fillRect(rx, r.top, r.right - rx, r.height);
      ctx.fillRect(r.left, ry, rx - r.left, r.bottom - ry);
    }
    ctx.globalAlpha = 1;
  };

  const drawSelection = (x, y, bw, bh, name, alpha) => {
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = SELECT;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x, y, bw, bh);
    ctx.fillStyle = '#ffffff';
    [[x, y], [x + bw, y], [x, y + bh], [x + bw, y + bh]].forEach(([hx, hy]) => {
      ctx.fillRect(hx - 3.5, hy - 3.5, 7, 7);
      ctx.strokeRect(hx - 3.5, hy - 3.5, 7, 7);
    });
    ctx.font = '600 11px "JetBrains Mono", ui-monospace, monospace';
    const size = `${Math.round(bw)} × ${Math.round(bh)}`;
    const tw = ctx.measureText(size).width + 12;
    const cx = Math.min(Math.max(x + bw / 2 - tw / 2, 4), w - tw - 4);
    const cy = Math.min(y + bh + 8, h - 24);
    ctx.fillStyle = SELECT;
    ctx.beginPath();
    ctx.roundRect(cx, cy, tw, 18, 4);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillText(size, cx + 6, cy + 13);
    ctx.font = '500 11px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillStyle = SELECT;
    ctx.fillText(name, x, y - 7);
    ctx.globalAlpha = 1;
  };

  // ---- loop ----
  function frame(now) {
    raf = 0;
    assign(now);
    const top = header ? header.getBoundingClientRect().bottom : 0;
    let busy = false;

    ctx.clearRect(0, 0, w, h);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, top, w, h - top);
    ctx.clip();

    const selections = [];
    jobs.forEach((job, el) => {
      if (job.state === 'done' || !job.visible) return;
      const r = el.getBoundingClientRect();
      if (job.state === 'pending' && job.since && now - job.since > GIVE_UP_MS) {
        job.fade = Math.max(0, job.fade - 0.12); // nobody came: fade in on its own
        if (job.fade === 0) { job.state = 'done'; return; }
      }
      let rx = r.left;
      let ry = r.top;
      const a = job.agent;
      if (a && (a.phase === 'drag' || a.phase === 'hold')) {
        const p = a.phase === 'hold' ? 1 : ease(Math.min(1, (now - a.t0) / BUILD_MS));
        rx = r.left + r.width * p;
        ry = r.top + r.height * p;
        const alpha = a.phase === 'hold' ? Math.max(0, 1 - (now - a.t0) / HOLD_MS) : 1;
        selections.push([r.left, r.top, rx - r.left, ry - r.top, job.name, alpha]);
      }
      if (!(a && a.phase === 'hold')) drawPlaceholder(r, job, rx, ry);
      busy = true;
    });
    selections.forEach((s) => drawSelection(...s));
    ctx.restore();

    crew.forEach((c, i) => {
      let tx;
      let ty;
      const r = c.job ? c.job.getBoundingClientRect() : null;
      if (c.phase === 'travel') {
        tx = r.left; ty = r.top;
        if (Math.hypot(c.x - tx, c.y - ty) < 12 || now - c.t0 > 350) { c.phase = 'drag'; c.t0 = now; }
      } else if (c.phase === 'drag') {
        const p = ease(Math.min(1, (now - c.t0) / BUILD_MS));
        tx = r.left + r.width * p; ty = r.top + r.height * p;
        if (p >= 1) { c.phase = 'hold'; c.t0 = now; }
      } else if (c.phase === 'hold') {
        tx = r.right; ty = r.bottom;
        if (now - c.t0 > HOLD_MS) {
          const job = jobs.get(c.job);
          job.state = 'done';
          job.agent = null;
          c.job = null;
          c.phase = 'idle';
        }
      } else {
        tx = c.x + 18; ty = c.y + 10; // drift off a little while fading out
      }
      c.alpha = c.phase === 'idle' ? Math.max(0, c.alpha - 0.07) : Math.min(1, c.alpha + 0.12);
      if (c.phase === 'drag' || c.phase === 'hold') {
        c.x = tx; c.y = ty; c.vx = 0; c.vy = 0;
      } else {
        c.vx = (c.vx + (tx - c.x) * 0.14) * 0.7;
        c.vy = (c.vy + (ty - c.y) * 0.14) * 0.7;
        c.x += c.vx; c.y += c.vy;
      }
      if (c.phase !== 'idle' || c.alpha > 0) busy = true;
      if (c.alpha > 0.01) {
        ctx.globalAlpha = c.alpha;
        drawCursor(c.x, c.y, c.colour);
        ctx.globalAlpha = 1;
      }
    });

    quiet = busy ? 0 : quiet + 1;
    if (quiet < 20) raf = requestAnimationFrame(frame);
  }

  window.addEventListener('scroll', wake, { passive: true });
  window.addEventListener('resize', resize);
  resize();
})();
