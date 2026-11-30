// Small enhancements. The page reads and works the same without any of them.

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const canObserve = 'IntersectionObserver' in window;

// 1. Nav: mark the section in view and slide the underline to its link.
const navLinks = document.querySelector('.nav-links');
const links = new Map();
document.querySelectorAll('.nav-links a').forEach((link) => {
  links.set(link.getAttribute('href').slice(1), link);
});

function placeIndicator() {
  const current = navLinks.querySelector('a[aria-current]');
  if (!current) {
    navLinks.style.setProperty('--ind-o', '0');
    return;
  }
  navLinks.style.setProperty('--ind-x', `${current.offsetLeft}px`);
  navLinks.style.setProperty('--ind-w', String(current.offsetWidth / 100));
  navLinks.style.setProperty('--ind-o', '1');
}

// The current section is the last one whose top has passed a line 40% down the
// screen. Above the first section there is none, so nothing is marked.
function markCurrent() {
  const line = window.innerHeight * 0.4;
  let currentId = null;
  links.forEach((link, id) => {
    const section = document.getElementById(id);
    if (section && section.getBoundingClientRect().top <= line) currentId = id;
  });
  links.forEach((link, id) => {
    if (id === currentId) link.setAttribute('aria-current', 'true');
    else link.removeAttribute('aria-current');
  });
  placeIndicator();
}

if (navLinks && canObserve) {
  const spy = new IntersectionObserver(markCurrent, { rootMargin: '-35% 0px -60% 0px' });

  links.forEach((link, id) => {
    const section = document.getElementById(id);
    if (section) spy.observe(section);
  });
  window.addEventListener('resize', markCurrent);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(markCurrent);
}

// 2. Security ledger: the "Fixed" marks arrive one by one, once, when it scrolls in.
const ledger = document.querySelector('.ledger');
if (ledger && canObserve && !reducedMotion.matches) {
  document.documentElement.classList.add('js-motion');
  const once = new IntersectionObserver((entries) => {
    if (!entries.some((entry) => entry.isIntersecting)) return;
    ledger.classList.add('is-in');
    once.disconnect();
  }, { threshold: 0.35 });
  once.observe(ledger);
}

// 3. The wall: icons near the pointer lift, like a dock. Mouse and trackpad only.
const tiles = document.querySelector('.tiles');
const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
if (tiles && finePointer.matches && !reducedMotion.matches) {
  const REACH = 190; // px from an icon's centre at which the lift fades to nothing
  const arts = Array.from(tiles.querySelectorAll('.tile-art'));
  let frame = 0;
  let pointerX = 0;
  let pointerY = 0;

  const paint = () => {
    frame = 0;
    arts.forEach((art) => {
      const box = art.getBoundingClientRect();
      const distance = Math.hypot(
        pointerX - (box.left + box.width / 2),
        pointerY - (box.top + box.height / 2),
      );
      const lift = Math.max(0, 1 - distance / REACH);
      art.firstElementChild.style.setProperty('--p', lift.toFixed(3));
    });
  };

  tiles.addEventListener('pointermove', (event) => {
    pointerX = event.clientX;
    pointerY = event.clientY;
    if (!frame) frame = requestAnimationFrame(paint);
  });
  tiles.addEventListener('pointerleave', () => {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    arts.forEach((art) => art.firstElementChild.style.removeProperty('--p'));
  });
}

// 4. Hero depth: the tray of sites tilts a few degrees toward the pointer.
const wall = document.querySelector('.wall');
const hero = document.querySelector('.hero');
if (wall && hero && finePointer.matches && !reducedMotion.matches) {
  const MAX_TILT = 7; // degrees
  let tiltFrame = 0;
  let nx = 0;
  let ny = 0;
  const tilt = () => {
    tiltFrame = 0;
    wall.style.setProperty('--ry', `${(nx * MAX_TILT).toFixed(2)}deg`);
    wall.style.setProperty('--rx', `${(-ny * MAX_TILT).toFixed(2)}deg`);
  };
  hero.addEventListener('pointermove', (event) => {
    const box = wall.getBoundingClientRect();
    nx = Math.max(-1, Math.min(1, (event.clientX - (box.left + box.width / 2)) / (box.width * 1.2)));
    ny = Math.max(-1, Math.min(1, (event.clientY - (box.top + box.height / 2)) / (box.height * 1.2)));
    if (!tiltFrame) tiltFrame = requestAnimationFrame(tilt);
  });
  hero.addEventListener('pointerleave', () => {
    nx = 0;
    ny = 0;
    if (!tiltFrame) tiltFrame = requestAnimationFrame(tilt);
  });
}
