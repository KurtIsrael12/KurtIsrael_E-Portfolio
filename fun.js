// Two small extras: the capture-the-flag box in the footer, and the
// soundtrack player.
//
// Flag: the answer is checked against a SHA-256 hash, so it is not sitting in
// this file in plain text. A correct flag sets off confetti and plays one of
// three original celebration fanfares, synthesised live with the Web Audio
// API: no audio files, nothing from another host.
//
// Soundtrack: Spotify's player, locked to one wave to earth playlist, loads
// only after a visitor presses play, so the page makes no third-party
// request until then.

(() => {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

  // ---------- Capture the flag ----------
  const FLAG_SHA256 = 'b9ac5a427026cf5fd5c2d3234c33ad38a6be8e15eef424cb8efbc7273ffa8a36';
  const form = document.querySelector('.ctf');
  if (form && window.crypto && crypto.subtle) {
    const input = form.querySelector('input');
    const status = form.querySelector('.ctf-status');
    let solved = false;

    const sha256 = async (text) => {
      const bytes = new TextEncoder().encode(text);
      const digest = await crypto.subtle.digest('SHA-256', bytes);
      return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
    };

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      const guess = input.value.trim();
      if (!guess) return;
      if ((await sha256(guess)) === FLAG_SHA256) {
        const song = celebrate();
        form.classList.remove('is-wrong');
        form.classList.add('is-solved');
        status.textContent = `Flag accepted. +100 points. Now playing: ${song}.`;
        showCoupon();
        solved = true;
      } else {
        form.classList.remove('is-wrong');
        void form.offsetWidth; // restart the shake
        form.classList.add('is-wrong');
        status.textContent = solved ? 'You already have this one. Nice try.' : 'Incorrect flag. Keep looking: it is somewhere on this page.';
      }
    });
  }

  // ---------- Coupon: 5% off a commission ----------
  // Code format: KIM5-XXXX-XXXX-C. The eight X characters are random; C is a
  // check character (weighted sum of the eight, mod 32), so a mistyped or
  // made-up code is easy to spot. There is no server, so the code is not
  // recorded anywhere: Kurt honours it by email. One code per browser.
  const ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'; // no 0/O, 1/I
  const checkChar = (body) => {
    let sum = 0;
    [...body].forEach((ch, i) => { sum += ALPHABET.indexOf(ch) * (i + 1); });
    return ALPHABET[sum % 32];
  };
  const newCode = () => {
    const bytes = new Uint8Array(8);
    crypto.getRandomValues(bytes);
    const body = Array.from(bytes, (b) => ALPHABET[b % 32]).join('');
    return `KIM5-${body.slice(0, 4)}-${body.slice(4)}-${checkChar(body)}`;
  };
  function showCoupon() {
    const card = document.querySelector('.coupon');
    if (!card) return;
    let code = null;
    try { code = localStorage.getItem('kim-coupon'); } catch (e) { /* storage blocked */ }
    if (!code || !/^KIM5-[2-9A-HJ-NP-Z]{4}-[2-9A-HJ-NP-Z]{4}-[2-9A-HJ-NP-Z]$/.test(code)) {
      code = newCode();
      try { localStorage.setItem('kim-coupon', code); } catch (e) { /* fine */ }
    }
    card.querySelector('.coupon-code').textContent = code;
    const mail = card.querySelector('.coupon-mail');
    mail.href = `mailto:madianokurt3@gmail.com?subject=${encodeURIComponent(`Commission quote (coupon ${code})`)}&body=${encodeURIComponent(`Hi Kurt,\n\nI found the flag on your portfolio. I'd like to use coupon ${code} for 5% off a commission.\n\nWhat I need built:\n`)}`;
    const copy = card.querySelector('.coupon-copy');
    copy.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(code);
        copy.textContent = 'Copied';
      } catch (e) {
        copy.textContent = 'Select and copy';
      }
    });
    card.hidden = false;
    card.focus();
  }

  // ---------- Confetti ----------
  function confetti() {
    if (reduced.matches) return;
    const canvas = document.createElement('canvas');
    canvas.className = 'confetti';
    canvas.setAttribute('aria-hidden', 'true');
    document.body.appendChild(canvas);
    const ctx = canvas.getContext('2d');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.scale(dpr, dpr);

    const colours = ['#7fb2ff', '#3b6ef5', '#f2c14e', '#ffffff', '#ff6b8b', '#a9c4ff'];
    const pieces = [];
    const burst = (x, dir) => {
      for (let i = 0; i < 110; i += 1) {
        const angle = (-Math.PI / 2) + dir * (0.25 + Math.random() * 0.55);
        const speed = 9 + Math.random() * 11;
        pieces.push({
          x, y: h + 10,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: 5 + Math.random() * 6,
          spin: Math.random() * Math.PI,
          vs: (Math.random() - 0.5) * 0.35,
          colour: colours[(Math.random() * colours.length) | 0],
          wide: Math.random() < 0.5,
        });
      }
    };
    burst(w * 0.08, 1);
    burst(w * 0.92, -1);

    const start = performance.now();
    const frame = (now) => {
      const t = now - start;
      ctx.clearRect(0, 0, w, h);
      pieces.forEach((p) => {
        p.vy += 0.28;
        p.vx *= 0.99;
        p.vy *= 0.99;
        p.x += p.vx;
        p.y += p.vy;
        p.spin += p.vs;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.spin);
        ctx.globalAlpha = Math.max(0, 1 - Math.max(0, t - 3200) / 900);
        ctx.fillStyle = p.colour;
        const sy = Math.abs(Math.cos(p.spin * 2)); // flutter
        ctx.fillRect(-p.size / 2, -p.size / 2 * sy, p.wide ? p.size * 1.6 : p.size, p.size * sy);
        ctx.restore();
      });
      if (t < 4200) requestAnimationFrame(frame);
      else canvas.remove();
    };
    requestAnimationFrame(frame);
  }

  // ---------- Celebration fanfares (original compositions) ----------
  // Notes are [pitch, beats]; null is a rest. Each song has a lead, a bass
  // and a drum line (k = kick, s = snare, h = hat).
  const N = (name) => {
    const m = /^([A-G])(#?)(\d)$/.exec(name);
    const steps = { C: -9, D: -7, E: -5, F: -4, G: -2, A: 0, B: 2 }[m[1]] + (m[2] ? 1 : 0);
    return 440 * 2 ** ((steps + (Number(m[3]) - 4) * 12) / 12);
  };
  const SONGS = [
    {
      title: 'Level Clear',
      bpm: 152,
      lead: [['C5', .5], ['E5', .5], ['G5', .5], ['C6', 1.5], [null, .5], ['G5', .5], ['C6', .5], ['E6', 2], [null, .5],
        ['D6', .5], ['C6', .5], ['A5', .5], ['B5', .5], ['C6', .5], ['D6', .5], ['E6', .5], ['G6', 1], ['E6', .5], ['C6', 3]],
      bass: [['C3', 2], ['G2', 2], ['A2', 2], ['F2', 2], ['G2', 2], ['C3', 3]],
      drums: 'k.h.s.h.k.h.s.h.k.k.s.h.k.h.s.h.k.h.s.k.s...',
    },
    {
      title: 'Root Shell',
      bpm: 140,
      lead: [['F4', .5], ['A4', .5], ['C5', .5], ['F5', 1], ['E5', .5], ['F5', .5], ['G5', .5], ['A5', 2], [null, .5],
        ['A5', .5], ['G5', .5], ['F5', .5], ['G5', .5], ['A5', .5], ['C6', 1.5], ['A5', .5], ['B5', .5], ['C6', 3]],
      bass: [['F2', 2], ['C3', 2], ['D3', 2], ['A2', 1], ['C3', 1], ['F2', 1], ['C3', 1], ['F3', 3]],
      drums: 'k.h.s.h.k.k.s.h.k.h.s.h.k.h.s.s.k.h.s.h.k...',
    },
    {
      title: 'Flag Captured',
      bpm: 160,
      lead: [['G4', .5], ['B4', .5], ['D5', .5], ['G5', .5], ['D5', .5], ['G5', .5], ['B5', 2], [null, .5],
        ['A5', .5], ['B5', .5], ['D6', 2], [null, .5], ['C6', .5], ['B5', .5], ['A5', .5], ['G5', .5], ['A5', .5], ['B5', .5],
        ['D6', .5], ['G6', 3]],
      bass: [['G2', 2], ['D3', 2], ['E3', 2], ['C3', 2], ['D3', 2], ['G2', 3]],
      drums: 'k.h.s.h.k.h.s.h.k.h.s.k.k.h.s.h.s.s.s.s.k...',
    },
  ];

  let audio = null;
  function play(song) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (audio) audio.close();
    audio = new AC();
    const ac = audio;
    const beat = 60 / song.bpm;
    const out = ac.createGain();
    out.gain.value = 0.22;
    out.connect(ac.destination);
    const t0 = ac.currentTime + 0.05;

    const tone = (type, freq, at, len, vol) => {
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      g.gain.setValueAtTime(0, at);
      g.gain.linearRampToValueAtTime(vol, at + 0.01);
      g.gain.setValueAtTime(vol, at + Math.max(0.02, len - 0.06));
      g.gain.linearRampToValueAtTime(0, at + len);
      osc.connect(g).connect(out);
      osc.start(at);
      osc.stop(at + len + 0.02);
    };
    const line = (notes, type, vol, octave = 1) => {
      let at = t0;
      notes.forEach(([name, beats]) => {
        const len = beats * beat;
        if (name) tone(type, N(name) * octave, at, len * 0.92, vol);
        at += len;
      });
    };
    line(song.lead, 'square', 0.32);
    line(song.lead, 'triangle', 0.18, 0.5); // a softer octave under the lead
    line(song.bass, 'triangle', 0.5);

    // drums: one character per eighth note
    const noise = ac.createBuffer(1, ac.sampleRate * 0.2, ac.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
    [...song.drums].forEach((hit, i) => {
      const at = t0 + i * beat * 0.5;
      if (hit === 'k') {
        const osc = ac.createOscillator();
        const g = ac.createGain();
        osc.frequency.setValueAtTime(150, at);
        osc.frequency.exponentialRampToValueAtTime(40, at + 0.12);
        g.gain.setValueAtTime(0.9, at);
        g.gain.exponentialRampToValueAtTime(0.001, at + 0.15);
        osc.connect(g).connect(out);
        osc.start(at);
        osc.stop(at + 0.16);
      } else if (hit === 's' || hit === 'h') {
        const src = ac.createBufferSource();
        const filter = ac.createBiquadFilter();
        const g = ac.createGain();
        src.buffer = noise;
        filter.type = hit === 's' ? 'bandpass' : 'highpass';
        filter.frequency.value = hit === 's' ? 1800 : 7000;
        g.gain.setValueAtTime(hit === 's' ? 0.5 : 0.18, at);
        g.gain.exponentialRampToValueAtTime(0.001, at + (hit === 's' ? 0.14 : 0.05));
        src.connect(filter).connect(g).connect(out);
        src.start(at);
        src.stop(at + 0.2);
      }
    });
  }

  function celebrate() {
    const song = SONGS[(Math.random() * SONGS.length) | 0];
    confetti();
    play(song);
    return `“${song.title}”, an original 8-bit fanfare`;
  }

  // ---------- Soundtrack (Spotify, loaded on demand) ----------
  // One playlist only: wave to earth. The iframe's src is a fixed string
  // built from the button's data attribute, which this file checks against
  // the one allowed playlist before loading anything.
  const ALLOWED = 'playlist:0edXyF9cMM22m2BXTWh90q';
  const deck = document.querySelector('.soundtrack');
  if (deck) {
    const slot = deck.querySelector('.player-slot');
    const note = deck.querySelector('.player-note');
    const button = deck.querySelector('[data-spotify]');
    if (button && button.dataset.spotify === ALLOWED) {
      button.addEventListener('click', () => {
        if (slot.querySelector('iframe')) return;
        const [type, id] = ALLOWED.split(':');
        const frame = document.createElement('iframe');
        frame.src = `https://open.spotify.com/embed/${type}/${id}?theme=0`;
        frame.title = 'Spotify player: wave to earth, all songs';
        frame.width = '100%';
        frame.height = '352';
        frame.allow = 'autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture';
        frame.referrerPolicy = 'strict-origin-when-cross-origin';
        slot.replaceChildren(frame);
        slot.classList.add('is-live');
        button.setAttribute('aria-pressed', 'true');
        note.textContent = 'Playing from Spotify: wave to earth. Without a Spotify sign-in in this browser, tracks play as 30-second previews.';
      });
    }
  }
})();
