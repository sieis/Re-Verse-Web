(function () {
  if (typeof VERSES === 'undefined') {
    console.error('VERSES not loaded: make sure verses.js is included before wheel.js');
    return;
  }

  const SESSION_KEY = 'reverse-wheel-session-v1';
  /* Section colors come from the CSS tokens (--sec-1 … --sec-7 in styles.css), the
     same ones the library uses. DOM elements reference them as var(--sec-N) so they
     follow the theme automatically; the canvas resolves them at draw time. */
  const SECTION_COLOR_COUNT = 7;
  const secVar = (i) => `var(--sec-${(i % SECTION_COLOR_COUNT) + 1})`;
  const cssVar = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  /* Spin-time options: duration -> full turns before landing (fewer turns at
     shorter times so it stays readable, but always enough to pass every slice). */
  const SPEEDS = { 1000: [2, 3], 3000: [3, 5] };
  const DEFAULT_MS = 1000;
  const HINT_WORDS = 5;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const progress = window.reverseProgress;

  /* ===== DATA ===== */
  const sectionIndex = new Map();
  const verses = VERSES.map((v) => {
    if (!sectionIndex.has(v.section)) sectionIndex.set(v.section, sectionIndex.size);
    return {
      id: v.slug,
      ref: v.ref,
      text: v.words.join(' '),
      section: v.section,
      ci: sectionIndex.get(v.section),
      color: secVar(sectionIndex.get(v.section))
    };
  });
  const byId = new Map(verses.map((v, i) => [v.id, i]));
  const sections = [...sectionIndex.keys()].map((name) => ({
    name,
    color: secVar(sectionIndex.get(name)),
    verses: verses.filter((v) => v.section === name)
  }));
  const MIN_ACTIVE = 2;   // a wheel needs at least two verses to be worth spinning

  /* `active` is the verses currently on the wheel (everything not removed).
     N and SLICE follow it, so slices re-divide whenever the set changes. */
  let active = verses;
  let N = verses.length;
  let SLICE = 360 / N;
  function applyActive() {
    active = verses.filter((v) => !state.removed.has(v.id));
    N = active.length;
    SLICE = 360 / N;
  }

  /* ===== STATE ===== */
  const state = {
    mode: 'norepeat',      // 'random' | 'norepeat'
    view: 'wheel',         // 'wheel' | 'deck' (grid) | 'stack'
    spinMs: DEFAULT_MS,    // 1000 | 3000
    counts: {},            // verse id -> times selected this session
    roundSeen: new Set(),  // verse ids seen in the current round (drives no-repeat)
    removed: new Set(),    // verse ids taken off the wheel
    round: 1,
    spins: 0,
    last: null,            // id of the most recent pick
    pending: null,         // id of a result still waiting to be dismissed
    angle: 0,              // wheel rotation in degrees (clockwise)
    spinning: false
  };

  /* Session state lives in sessionStorage so it survives going Home and back,
     or a refresh, but resets when the tab is closed. */
  function loadSession() {
    try {
      const raw = JSON.parse(sessionStorage.getItem(SESSION_KEY) || 'null');
      if (!raw) return;
      for (const [id, n] of Object.entries(raw.counts || {})) {
        if (byId.has(id) && n > 0) state.counts[id] = n | 0;
      }
      (raw.roundSeen || []).forEach((id) => { if (byId.has(id)) state.roundSeen.add(id); });
      (raw.removed || []).forEach((id) => { if (byId.has(id)) state.removed.add(id); });
      if (verses.length - state.removed.size < MIN_ACTIVE) state.removed.clear();
      state.round = Math.max(1, raw.round | 0 || 1);
      state.spins = Math.max(0, raw.spins | 0);
      state.last = byId.has(raw.last) ? raw.last : null;
      state.pending = byId.has(raw.pending) ? raw.pending : null;
      if (raw.mode === 'random' || raw.mode === 'norepeat') state.mode = raw.mode;
      if (SPEEDS[raw.spinMs]) state.spinMs = raw.spinMs;
      if (['wheel', 'deck', 'stack'].includes(raw.view)) state.view = raw.view;
    } catch (e) { /* storage unavailable or corrupt — start fresh */ }
  }

  function saveSession() {
    try {
      sessionStorage.setItem(SESSION_KEY, JSON.stringify({
        counts: state.counts,
        roundSeen: [...state.roundSeen],
        removed: [...state.removed],
        round: state.round,
        spins: state.spins,
        last: state.last,
        pending: state.pending,
        mode: state.mode,
        spinMs: state.spinMs,
        view: state.view
      }));
    } catch (e) { /* ignore */ }
  }

  /* ===== ELEMENTS ===== */
  const $ = (sel, root = document) => root.querySelector(sel);
  const canvas = $('.wheel');
  const stageVisual = $('.stage-visual');
  const deckEl = $('.deck');
  const stackEl = $('.stack-stage');
  const pointer = $('.pointer');
  const readout = $('.readout');
  const readoutLabel = $('.readout-label');
  const readoutRef = $('.readout-ref');
  const spinBtn = $('.spin-btn');
  const modeNote = $('.mode-note');
  const resetBtn = $('.reset-btn');
  const chipGrid = $('.chip-grid:not(.removed-grid)');
  const sectionGrid = $('.section-grid');
  const removedBox = $('.removed');
  const removedGrid = $('.removed-grid');
  const restoreBtn = $('.restore-btn');
  const live = $('#live');
  const dlg = $('.result');
  const revealBtns = dlg.querySelectorAll('[data-reveal]');
  const hintEl = $('.hint', dlg);
  const memToggle = $('.mem-toggle', dlg);
  let shown = null;                    // verse currently in the result card

  /* ===== WHEEL DRAWING =====
     Drawn once to a canvas; spinning is a CSS rotation of that canvas, so the
     animation never repaints. Slice i covers [i*SLICE, (i+1)*SLICE) degrees
     measured clockwise from 12 o'clock. */
  function drawWheel() {
    const size = canvas.clientWidth;
    if (!size) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    canvas.width = canvas.height = Math.round(size * dpr);
    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);

    const c = size / 2;
    const R = c - 1;
    const hubR = R * 0.17;
    const step = (Math.PI * 2) / N;
    const start = -Math.PI / 2;
    const palette = Array.from({ length: SECTION_COLOR_COUNT }, (_, i) => cssVar(`--sec-${i + 1}`));
    const gap = cssVar('--wheel-gap');
    const shade = cssVar('--wheel-shade');
    const labelColor = cssVar('--wheel-text');

    active.forEach((v, i) => {
      const a0 = start + i * step;
      const a1 = a0 + step;
      ctx.beginPath();
      ctx.moveTo(c, c);
      ctx.arc(c, c, R, a0, a1);
      ctx.closePath();
      ctx.fillStyle = palette[v.ci % SECTION_COLOR_COUNT];
      ctx.fill();
      if (i % 2) {            // alternate shading so neighbours in one section stay distinct
        ctx.fillStyle = shade;
        ctx.fill();
      }
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = gap;
      ctx.stroke();
    });

    /* One font size for the whole wheel, shrunk until the longest reference fits. */
    const family = "'Inter', -apple-system, system-ui, sans-serif";
    const maxLen = R - hubR - 24;
    let fs = Math.max(8, Math.min(14, ((2 * Math.PI * R * 0.7) / N) * 0.5));
    ctx.font = `600 ${fs}px ${family}`;
    const longest = Math.max(...active.map((v) => ctx.measureText(v.ref).width));
    if (longest > maxLen) {
      fs = Math.max(6.5, fs * (maxLen / longest));
      ctx.font = `600 ${fs}px ${family}`;
    }

    ctx.fillStyle = labelColor;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    active.forEach((v, i) => {
      ctx.save();
      ctx.translate(c, c);
      ctx.rotate(start + (i + 0.5) * step);
      ctx.fillText(v.ref, R - 12, 0);
      ctx.restore();
    });
  }

  function setAngle(deg) {
    canvas.style.transform = `rotate(${deg}deg)`;
  }

  function indexAtPointer(angle) {
    const a = (((-angle) % 360) + 360) % 360;
    return Math.min(N - 1, Math.floor(a / SLICE));
  }

  /* ===== DECK VIEW =====
     The same active verses as face-down cards. A draw lights cards one after
     another, slowing down, then flips the chosen one. */
  const isDeck = () => state.view !== 'wheel';   // both card views "draw" rather than "spin"
  const verb = () => (isDeck() ? 'Draw' : 'Spin');

  /* "1 Peter 5:6-7" may wrap before the chapter, never inside the book name. */
  const keepBook = (ref) => ref.replace(/^(\d) /, '$1\u00a0');

  function buildDeck() {
    deckEl.innerHTML = '';
    deckEl.style.setProperty('--cols', Math.ceil(Math.sqrt(N)));
    active.forEach((v) => {
      const card = document.createElement('div');
      card.className = 'card';
      card.dataset.id = v.id;
      card.style.setProperty('--accent', v.color);
      card.innerHTML = '<div class="card-side card-back"></div><div class="card-side card-face"></div>';
      card.lastChild.textContent = keepBook(v.ref);
      if (v.id === state.last && !state.spinning) card.classList.add('is-drawn');
      deckEl.appendChild(card);
    });
  }

  function setView(view) {
    if (state.spinning) return;
    state.view = view;
    stageVisual.dataset.view = view;
    document.querySelectorAll('.view-pick-toggle button').forEach((btn) => {
      const on = btn.dataset.view === view;
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-pressed', String(on));
    });
    spinBtn.textContent = verb();
    $('[data-act="again"]', dlg).textContent = `${verb()} Again`;
    $('.stat-label', $('[data-stat="spins"]').parentElement).textContent = isDeck() ? 'Draws' : 'Spins';
    if (readout.classList.contains('is-idle')) readoutRef.textContent = `Press ${verb().toLowerCase()}`;
    saveSession();
    if (view === 'wheel') drawWheel();
    if (view === 'stack') restStack();
  }

  /* ===== STACK VIEW =====
     A real-looking deck: STACK_N card backs plus one "pull" card that is
     dealt out and flipped. Moves use the Web Animations API; each phase
     commits its end state so the next starts from where the last left off. */
  const STACK_N = 18;
  let stackCards = [];
  let pullEl = null;
  const BACK = '<div class="cb"><span>&amp;</span></div>';
  /* Card k in the pile sits a hair up and to the side of the one below. */
  const off = (k) => `translate(${((k * 7) % 3 - 1) * 0.35}px, ${-k * 1.1}px)`;
  const T = (k, x = 0, y = 0, r = 0) => `${off(k)} translate(${x}%, ${y}%) rotate(${r}deg)`;
  const P = (k, x, y, r, flip, sc) => `${off(k)} translate(${x}%, ${y}%) rotate(${r}deg) rotateY(${flip}deg) scale(${sc})`;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));

  function play(el, frames, opts) {
    const a = el.animate(frames, { fill: 'forwards', ...opts });
    return a.finished.then(() => { a.commitStyles(); a.cancel(); });
  }

  function buildStack() {
    stackEl.innerHTML = '';
    stackCards = Array.from({ length: STACK_N }, (_, k) => {
      const c = document.createElement('div');
      c.className = 'sc';
      c.innerHTML = BACK;
      stackEl.appendChild(c);
      return c;
    });
    pullEl = document.createElement('div');
    pullEl.className = 'pull';
    pullEl.innerHTML = '<div class="pull-side pull-back">' + BACK + '</div>' +
      '<div class="pull-side pull-face"><i class="pf-pip tl"></i><i class="pf-pip br"></i>' +
      '<div class="pf-sec"></div><div class="pf-rule"></div><div class="pf-ref"></div><div class="pf-no"></div></div>';
    stackEl.appendChild(pullEl);
  }

  function setPullFace(v) {
    const face = $('.pull-face', pullEl);
    face.style.setProperty('--accent', v.color);
    $('.pf-sec', face).textContent = v.section;
    const ref = $('.pf-ref', face);
    ref.textContent = keepBook(v.ref);
    /* Shrink up to ~25% to keep the reference on one line; past that, let it
       wrap (between book and chapter) at the smaller size. */
    ref.style.setProperty('--fit', 1);
    ref.style.whiteSpace = 'nowrap';
    const room = ref.parentElement.clientWidth * 0.8;
    if (room && ref.scrollWidth > room) ref.style.setProperty('--fit', Math.max(0.75, room / ref.scrollWidth).toFixed(3));
    ref.style.whiteSpace = '';
    $('.pf-no', face).textContent = `No. ${byId.get(v.id) + 1} of ${verses.length}`;
  }

  /* Squared-up pile; the last pick (if any) lies face up in front of it. */
  const PULL_FRONT = P(STACK_N, 0, -16, 0, 180, 1.15);
  function restStack() {
    if (state.spinning || !pullEl) return;
    stackCards.forEach((c, k) => { c.style.transform = T(k); c.style.zIndex = 2 * k; });
    if (state.last) {
      setPullFace(verses[byId.get(state.last)]);
      pullEl.style.transform = PULL_FRONT;
      pullEl.style.zIndex = 1000;
      pullEl.classList.add('is-out');
    } else {
      pullEl.classList.remove('is-out', 'is-revealed');
    }
  }

  /* One riffle: cut, the halves swing apart, then fall back together
     interleaved a card or two at a time, and the pile squares up. */
  async function riffle(dur) {
    const n = stackCards.length;
    const half = Math.floor(n / 2) + (Math.random() < 0.5 ? -1 : 1);
    const left = stackCards.slice(0, half);
    const right = stackCards.slice(half);
    const split = dur * 0.3;
    await Promise.all(stackCards.map((c, k) => {
      const isL = k < half;
      const j = isL ? k : k - half;
      return play(c, [{ transform: T(k) }, { transform: T(j, isL ? -54 : 54, 4, isL ? -7 : 7) }],
        { duration: split, easing: 'cubic-bezier(.3,.7,.25,1)', delay: isL ? 0 : 40 });
    }));

    /* interleave from the bottom up, in clumps of 1–2 like real thumbs */
    const order = [];
    let a = 0, b = 0, fromL = Math.random() < 0.5;
    while (a < left.length || b < right.length) {
      const clump = Math.random() < 0.7 ? 1 : 2;
      for (let i = 0; i < clump; i++) {
        if (fromL && a < left.length) order.push(['L', a++]);
        else if (!fromL && b < right.length) order.push(['R', b++]);
      }
      fromL = a >= left.length ? false : b >= right.length ? true : !fromL;
    }
    const fall = dur * 0.5;
    const each = fall * 0.45;
    const gap = (fall - each) / Math.max(1, n - 1);
    await Promise.all(order.map(([side, j], k) => {
      const c = side === 'L' ? left[j] : right[j];
      const sx = side === 'L' ? -1 : 1;
      c.style.zIndex = 2 * k;
      return play(c, [
        { transform: T(j, sx * 54, 4, sx * 7) },
        { transform: T(k, sx * 24, -7, sx * 3), offset: 0.5 },
        { transform: T(k) }
      ], { duration: each, delay: k * gap, easing: 'cubic-bezier(.45,.05,.4,1)' });
    }));
    stackCards = order.map(([side, j]) => (side === 'L' ? left[j] : right[j]));

    /* square up: a small tap down and back */
    await Promise.all(stackCards.map((c, k) => play(c,
      [{ transform: T(k) }, { transform: T(k, 0, 1.5, 0) }, { transform: T(k) }],
      { duration: dur * 0.2, easing: 'ease-in-out' })));
  }

  async function stackDraw(index, done) {
    const v = active[index];
    setReadout(null, { label: 'Shuffling', mode: 'spinning' });
    readoutRef.textContent = 'Riffling…';

    if (reducedMotion.matches) {
      setPullFace(v);
      pullEl.classList.add('is-out', 'is-revealed');
      pullEl.style.transform = PULL_FRONT;
      pullEl.style.zIndex = 1000;
      setTimeout(done, 150);
      return;
    }

    /* the last pick slides back onto the pile first */
    if (pullEl.classList.contains('is-out')) {
      pullEl.classList.remove('is-revealed');
      await play(pullEl, [{ transform: PULL_FRONT, opacity: 1 }, { transform: P(STACK_N, 0, -4, 0, 180, 1), opacity: 0 }],
        { duration: 260, easing: 'ease-in' });
      pullEl.classList.remove('is-out');
      pullEl.style.opacity = '';
    }

    const passes = state.spinMs > 1000 ? 2 : 1;
    const per = state.spinMs > 1000 ? 1250 : 1000;
    for (let i = 0; i < passes; i++) await riffle(per);

    /* deal: a card slides out of the middle of the pile, comes forward and turns over */
    readoutLabel.textContent = 'Drawing';
    readoutRef.textContent = '…';
    setPullFace(v);
    const mid = Math.floor(STACK_N * (0.35 + Math.random() * 0.3));
    pullEl.style.zIndex = 2 * mid + 1;
    pullEl.style.transform = P(mid, 0, 0, 0, 0, 1);
    pullEl.classList.add('is-out');
    const tilt = (Math.random() - 0.5) * 6;
    await play(pullEl, [
      { transform: P(mid, 0, 0, 0, 0, 1) },
      { transform: P(mid, tilt * 1.5, -58, tilt, 0, 1) }
    ], { duration: 520, easing: 'cubic-bezier(.3,.6,.2,1)' });
    pullEl.style.zIndex = 1000;
    await play(pullEl, [
      { transform: P(mid, tilt * 1.5, -58, tilt, 0, 1) },
      { transform: P(STACK_N, 0, -34, tilt / 2, 90, 1.22), offset: 0.5 },
      { transform: PULL_FRONT }
    ], { duration: 620, easing: 'cubic-bezier(.35,.1,.25,1)' });
    pullEl.classList.add('is-revealed');
    done();
  }

  /* ===== PICKING ===== */
  /* True random: any verse. No repeats: only verses not yet seen this round;
     once every verse has been seen a new round starts (and the verse just
     picked is held out so it can't land twice in a row across the boundary). */
  /* Verses seen this round that are still on the wheel. */
  function seenInRound() {
    return active.reduce((n, v) => n + (state.roundSeen.has(v.id) ? 1 : 0), 0);
  }

  function pickTarget() {
    const rollover = seenInRound() >= N;
    const seen = rollover ? new Set() : state.roundSeen;
    let pool = [];
    for (let i = 0; i < N; i++) {
      if (state.mode === 'random' || !seen.has(active[i].id)) pool.push(i);
    }
    if (state.mode === 'norepeat' && rollover && N > 1) {
      pool = pool.filter((i) => active[i].id !== state.last);
    }
    return { index: pool[Math.floor(Math.random() * pool.length)], rollover };
  }

  function commitPick(index, rollover) {
    const v = active[index];
    if (rollover) {
      state.round += 1;
      state.roundSeen.clear();
    }
    state.counts[v.id] = (state.counts[v.id] || 0) + 1;
    state.roundSeen.add(v.id);
    state.spins += 1;
    state.last = v.id;
    state.pending = v.id;
    saveSession();
  }

  /* ===== SPIN ===== */
  const easeOutCubic = (x) => 1 - Math.pow(1 - x, 3);

  function setReadout(v, { label, mode }) {
    readout.classList.toggle('is-idle', mode === 'idle');
    readout.classList.toggle('is-spinning', mode === 'spinning');
    readout.style.setProperty('--accent', v ? v.color : 'var(--hairline-strong)');
    if (label != null) readoutLabel.textContent = label;
    readoutRef.textContent = v ? v.ref : `Press ${verb().toLowerCase()}`;

    /* Once a verse has landed, the card doubles as a button that reopens its pop-up. */
    const canOpen = !!v && mode === 'final';
    readout.classList.toggle('is-link', canOpen);
    if (canOpen) {
      readout.setAttribute('role', 'button');
      readout.tabIndex = 0;
      readout.setAttribute('aria-label', `${v.ref}. Open verse pop-up`);
      readout.title = 'Open verse pop-up';
    } else {
      readout.removeAttribute('role');
      readout.removeAttribute('tabindex');
      readout.removeAttribute('aria-label');
      readout.removeAttribute('title');
    }
  }

  function reopenLast() {
    if (state.spinning || dlg.open || !state.last) return;
    showResult(verses[byId.get(state.last)]);
  }

  function spin() {
    if (state.spinning || dlg.open) return;
    state.spinning = true;
    spinBtn.disabled = true;
    resetBtn.disabled = true;
    disarmReset();
    spinBtn.textContent = isDeck() ? 'Drawing…' : 'Spinning…';
    live.textContent = isDeck() ? 'Drawing.' : 'Spinning.';
    renderEditors();

    const { index, rollover } = pickTarget();

    const land = () => {
      state.spinning = false;
      spinBtn.textContent = verb();
      spinBtn.disabled = false;
      resetBtn.disabled = false;

      commitPick(index, rollover);
      const v = active[index];
      setReadout(v, { label: v.section, mode: 'final' });
      live.textContent = `Landed on ${v.ref}.`;
      render({ flash: v.id });
      const pause = { wheel: 450, deck: 650, stack: 1000 }[state.view];
      setTimeout(() => showResult(v), reducedMotion.matches ? 0 : pause);
    };

    if (state.view === 'stack') { stackDraw(index, land); return; }
    if (state.view === 'deck') { draw(index, land); return; }

    /* Land somewhere inside the target slice (not on an edge), after a few full turns. */
    const within = (0.2 + Math.random() * 0.6) * SLICE;
    const wanted = (360 - ((index * SLICE + within) % 360)) % 360;  // angle mod 360 that puts it under the pointer
    const current = ((state.angle % 360) + 360) % 360;
    const delta = (wanted - current + 360) % 360;
    const [minTurns, maxTurns] = SPEEDS[state.spinMs];
    const turns = minTurns + Math.floor(Math.random() * (maxTurns - minTurns + 1));
    const duration = state.spinMs;
    const from = state.angle;
    const to = from + turns * 360 + delta;

    pointer.classList.remove('is-settling');
    setReadout(null, { label: 'Spinning', mode: 'spinning' });

    const finish = () => {
      state.angle = to % 360;
      setAngle(state.angle);
      pointer.classList.add('is-settling');
      pointer.style.transform = 'rotate(0deg)';
      land();
    };

    if (reducedMotion.matches) {
      setAngle(to);
      setTimeout(finish, 150);
      return;
    }

    let lastIdx = indexAtPointer(from);
    let kick = 0;
    const t0 = performance.now();

    function frame(now) {
      const x = Math.min(1, (now - t0) / duration);
      const angle = from + (to - from) * easeOutCubic(x);
      setAngle(angle);

      const idx = indexAtPointer(angle);
      if (idx !== lastIdx) {
        lastIdx = idx;
        kick = 1;
        const v = active[idx];
        readoutRef.textContent = v.ref;
        readout.style.setProperty('--accent', v.color);
      }
      kick *= 0.8;                       // pointer flicks as each slice passes, then springs back
      pointer.style.transform = `rotate(${-kick * 24}deg)`;

      if (x < 1) requestAnimationFrame(frame);
      else finish();
    }
    requestAnimationFrame(frame);
  }

  /* Light a run of random cards, each hop a little later than the last
     (hop k at duration * (k/H)^2), ending on the target, then flip it. */
  function draw(index, done) {
    const cards = deckEl.children;
    [...cards].forEach((c) => c.classList.remove('is-drawn', 'is-lit'));
    setReadout(null, { label: 'Drawing', mode: 'spinning' });
    const reveal = () => {
      [...cards].forEach((c) => c.classList.remove('is-lit'));
      cards[index].classList.add('is-drawn');
      done();
    };
    if (reducedMotion.matches || N < 2) { setTimeout(reveal, 150); return; }

    const hops = state.spinMs > 1000 ? 24 : 12;
    const seq = [];
    let prev = -1;
    for (let k = 0; k < hops - 1; k++) {
      let i;
      do { i = Math.floor(Math.random() * N); } while (i === prev || (k === hops - 2 && i === index));
      seq.push(i);
      prev = i;
    }
    seq.push(index);

    const duration = state.spinMs;
    const t0 = performance.now();
    let k = 0;
    let lit = null;
    function frame(now) {
      const x = (now - t0) / duration;
      while (k < seq.length && x >= Math.pow(k / (seq.length - 1), 2)) {
        if (lit) lit.classList.remove('is-lit');
        lit = cards[seq[k]];
        lit.classList.add('is-lit');
        const v = active[seq[k]];
        readoutRef.textContent = v.ref;
        readout.style.setProperty('--accent', v.color);
        k++;
      }
      if (k < seq.length) requestAnimationFrame(frame);
      else setTimeout(reveal, 260);       // let the last card sit lit for a beat before it turns
    }
    requestAnimationFrame(frame);
  }

  /* ===== RESULT DIALOG ===== */
  function firstWords(text, n) {
    const words = text.trim().split(/\s+/);
    return words.slice(0, n).join(' ') + (words.length > n ? '…' : '');
  }

  /* One reveal panel, two contents: the first five words, or the whole verse.
     Pressing the active button again hides it. */
  function setReveal(mode) {
    const open = mode === 'hint' || mode === 'verse';
    if (open && shown) {
      const text = shown.text;
      $('.hint-label', dlg).textContent =
        mode === 'hint' ? 'First five words' : 'Full verse · ESV';
      $('.hint-text', dlg).textContent = mode === 'hint' ? firstWords(text, HINT_WORDS) : text;
    }
    hintEl.classList.toggle('is-open', open);
    hintEl.classList.toggle('is-verse', mode === 'verse');
    hintEl.inert = !open;
    revealBtns.forEach((btn) => {
      const on = btn.dataset.reveal === mode;
      btn.setAttribute('aria-expanded', String(on));
      btn.textContent = `${on ? 'Hide' : 'Show'} ${btn.dataset.reveal}`;
    });
  }

  function showResult(v) {
    if (dlg.open) return;
    const times = state.counts[v.id] || 1;
    $('.result-card', dlg).style.setProperty('--accent', v.color);
    $('.result-eyebrow', dlg).textContent =
      v.section;
    $('.result-ref', dlg).textContent = v.ref;
    $('.result-count', dlg).textContent =
      times === 1 ? 'First time this session.' : `Selected ${times} times this session.`;
    shown = v;
    progress.syncToggle(memToggle, v.id);
    setReveal(null);

    dlg.showModal();
    void dlg.offsetWidth;               // commit the start state so the transition runs
    dlg.classList.add('is-in');
  }

  function dismiss(thenSpin) {
    if (!dlg.open) return;
    state.pending = null;
    saveSession();
    dlg.classList.remove('is-in');
    const done = () => {
      if (dlg.open) dlg.close();
      if (thenSpin) spin();
      else spinBtn.focus({ preventScroll: true });
    };
    if (reducedMotion.matches) done();
    else setTimeout(done, 240);
  }

  memToggle.addEventListener('click', () => { if (shown) progress.toggle(shown.id); });
  revealBtns.forEach((btn) => btn.addEventListener('click', () => {
    const active = btn.getAttribute('aria-expanded') === 'true';
    setReveal(active ? null : btn.dataset.reveal);
  }));
  dlg.addEventListener('click', (e) => {
    if (e.target === dlg) dismiss(false);                       // backdrop
    const act = e.target.closest('[data-act]');
    if (act) dismiss(act.dataset.act === 'again');
  });
  dlg.addEventListener('cancel', (e) => { e.preventDefault(); dismiss(false); });  // Esc

  /* ===== TRACKER + STATS ===== */
  function chipFor(v, { removed }) {
    const li = document.createElement('li');
    li.className = removed ? 'chip is-removed' : 'chip';
    li.dataset.id = v.id;
    li.style.setProperty('--accent', v.color);
    li.title = v.section;
    const ref = document.createElement('span');
    ref.className = 'chip-ref';
    ref.innerHTML = '<span class="chip-mem" aria-hidden="true">' + progress.CHECK_SVG + '</span>';
    const refText = document.createElement('span');
    refText.textContent = v.ref;
    ref.appendChild(refText);
    li.appendChild(ref);
    const tail = document.createElement('span');
    tail.className = 'chip-tail';
    if (!removed) {
      const count = document.createElement('span');
      count.className = 'chip-count';
      tail.appendChild(count);
    }
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = removed ? 'chip-btn chip-add' : 'chip-btn chip-remove';
    btn.dataset.verse = v.id;
    btn.dataset.do = removed ? 'add' : 'remove';
    btn.setAttribute('aria-label', `${removed ? 'Add' : 'Remove'} ${v.ref} ${removed ? 'to' : 'from'} the wheel`);
    btn.textContent = removed ? 'Add' : '×';
    tail.appendChild(btn);
    li.appendChild(tail);
    return li;
  }

  /* Rebuilds everything that depends on which verses are on the wheel:
     the section toggles, the verse list, and the removed-verses list. */
  function buildTracker() {
    chipGrid.innerHTML = '';
    active.forEach((v) => chipGrid.appendChild(chipFor(v, { removed: false })));

    removedGrid.innerHTML = '';
    verses.filter((v) => state.removed.has(v.id))
      .forEach((v) => removedGrid.appendChild(chipFor(v, { removed: true })));
    removedBox.hidden = state.removed.size === 0;

    sectionGrid.innerHTML = '';
    sections.forEach((sec) => {
      const on = sec.verses.filter((v) => !state.removed.has(v.id)).length;
      const li = document.createElement('li');
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'section-btn';
      btn.dataset.section = sec.name;
      btn.style.setProperty('--accent', sec.color);
      btn.setAttribute('aria-pressed', on === sec.verses.length ? 'true' : on === 0 ? 'false' : 'mixed');
      btn.classList.toggle('is-on', on === sec.verses.length);
      btn.classList.toggle('is-partial', on > 0 && on < sec.verses.length);
      const name = document.createElement('span');
      name.className = 'section-name';
      name.textContent = sec.name;
      const n = document.createElement('span');
      n.className = 'section-count';
      n.textContent = `${on} / ${sec.verses.length}`;
      btn.append(name, n);
      li.appendChild(btn);
      sectionGrid.appendChild(li);
    });
    renderEditors();
  }

  /* Edit controls lock while the wheel spins, and removal stops at the minimum. */
  function renderEditors() {
    const lock = state.spinning;
    const atMin = N <= MIN_ACTIVE;
    chipGrid.querySelectorAll('.chip-remove').forEach((b) => { b.disabled = lock || atMin; });
    removedGrid.querySelectorAll('.chip-add').forEach((b) => { b.disabled = lock; });
    restoreBtn.disabled = lock;
    /* Set toggle: All / Memorized / Not memorized. The highlighted choice follows what is
       actually on the wheel, so hand edits (sections, ×) clear it. A set needs at least
       MIN_ACTIVE verses to be picked. */
    const memIds = verses.filter((v) => progress.has(v.id)).map((v) => v.id);
    const todoIds = verses.filter((v) => !progress.has(v.id)).map((v) => v.id);
    const sameAs = (ids) => ids.length === N && ids.every((id) => !state.removed.has(id));
    const current = state.removed.size === 0 ? 'all'
      : sameAs(memIds) ? 'memorized' : sameAs(todoIds) ? 'todo' : null;
    const size = { all: verses.length, memorized: memIds.length, todo: todoIds.length };
    document.querySelectorAll('.set-toggle button').forEach((b) => {
      const on = b.dataset.set === current;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', String(on));
      b.disabled = lock || size[b.dataset.set] < MIN_ACTIVE;
    });
    sectionGrid.querySelectorAll('.section-btn').forEach((b) => {
      const sec = sections.find((s) => s.name === b.dataset.section);
      const onCount = sec.verses.filter((v) => !state.removed.has(v.id)).length;
      const wouldRemove = onCount === sec.verses.length;       // a click removes the section
      b.disabled = lock || (wouldRemove && N - onCount < MIN_ACTIVE);
    });
  }

  function updateWheel(message) {
    applyActive();
    buildTracker();
    buildDeck();
    restStack();
    drawWheel();
    saveSession();
    render();
    if (message) live.textContent = message;
  }

  function removeVerse(id) {
    if (state.spinning || N <= MIN_ACTIVE || state.removed.has(id)) return;
    const at = active.findIndex((v) => v.id === id);
    state.removed.add(id);
    updateWheel(`${verses[byId.get(id)].ref} removed from the wheel.`);
    /* The clicked button is gone; hand focus to its neighbour so keyboard users keep their place. */
    const next = chipGrid.querySelectorAll('.chip-remove')[Math.min(at, N - 1)];
    if (next && !next.disabled) next.focus({ preventScroll: true });
  }

  function addVerse(id) {
    if (state.spinning || !state.removed.has(id)) return;
    state.removed.delete(id);
    updateWheel(`${verses[byId.get(id)].ref} added to the wheel.`);
  }

  /* A section toggles as a unit: fully on removes it, anything else adds it all back. */
  function toggleSection(name) {
    const sec = sections.find((s) => s.name === name);
    if (!sec || state.spinning) return;
    const refocus = () => {
      const b = [...sectionGrid.querySelectorAll('.section-btn')].find((x) => x.dataset.section === name);
      if (b && !b.disabled) b.focus({ preventScroll: true });
    };
    const onCount = sec.verses.filter((v) => !state.removed.has(v.id)).length;
    if (onCount === sec.verses.length) {
      if (N - onCount < MIN_ACTIVE) return;
      sec.verses.forEach((v) => state.removed.add(v.id));
      updateWheel(`${name} removed from the wheel.`);
      refocus();
    } else {
      sec.verses.forEach((v) => state.removed.delete(v.id));
      updateWheel(`${name} added to the wheel.`);
      refocus();
    }
  }

  function render({ flash } = {}) {
    removedGrid.querySelectorAll('.chip').forEach((li) => {
      li.classList.toggle('is-mem', progress.has(li.dataset.id));
    });
    chipGrid.querySelectorAll('.chip').forEach((li) => {
      const n = state.counts[li.dataset.id] || 0;
      const mem = progress.has(li.dataset.id);
      li.classList.toggle('is-hit', n > 0);
      li.classList.toggle('is-mem', mem);
      li.querySelector('.chip-count').textContent = n;
      li.setAttribute('aria-label', `${verses[byId.get(li.dataset.id)].ref}: selected ${n} ${n === 1 ? 'time' : 'times'}${mem ? ', memorized' : ''}`);
      li.classList.remove('is-new');
      if (flash === li.dataset.id) {
        void li.offsetWidth;
        li.classList.add('is-new');
      }
    });

    [...deckEl.children].forEach((c) => c.classList.toggle('is-seen', state.roundSeen.has(c.dataset.id)));

    const seen = active.reduce((n, v) => n + (state.counts[v.id] ? 1 : 0), 0);
    $('[data-stat="spins"]').textContent = state.spins;
    $('[data-stat="seen"]').innerHTML = `${seen}<small> / ${N}</small>`;

    const left = N - seenInRound();
    if (state.mode === 'random') {
      modeNote.textContent = 'Any verse can come up, even back to back.';
    } else if (left === 0) {
      modeNote.textContent = 'All seen. The next spin starts fresh.';
    } else {
      modeNote.textContent = `No repeats until all ${N} are seen. ${left} left.`;
    }

    resetBtn.disabled = state.spinning || (state.spins === 0 && state.removed.size === 0);
    renderEditors();
  }

  /* Reset takes two clicks so a stray tap can't wipe a session. */
  let armTimer = null;
  function disarmReset() {
    clearTimeout(armTimer);
    resetBtn.classList.remove('is-armed');
    resetBtn.textContent = 'Reset session';
  }
  resetBtn.addEventListener('click', () => {
    if (!resetBtn.classList.contains('is-armed')) {
      resetBtn.classList.add('is-armed');
      resetBtn.textContent = 'Click again to confirm';
      armTimer = setTimeout(disarmReset, 3500);
      return;
    }
    disarmReset();
    state.counts = {};
    state.roundSeen = new Set();
    state.round = 1;
    state.spins = 0;
    state.last = null;
    state.pending = null;
    state.removed.clear();            // a fresh session puts every verse back on the wheel
    setReadout(null, { label: 'Ready', mode: 'idle' });
    updateWheel('Session reset.');
  });

  /* ===== MODE + SPEED ===== */
  function setMode(mode) {
    state.mode = mode;
    document.querySelectorAll('.mode-toggle button').forEach((btn) => {
      const active = btn.dataset.mode === mode;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
    saveSession();
    render();
  }

  function setSpinMs(ms) {
    state.spinMs = ms;
    document.querySelectorAll('.speed-toggle button').forEach((btn) => {
      const active = Number(btn.dataset.ms) === ms;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
    saveSession();
  }

  /* ===== INIT ===== */
  document.addEventListener('DOMContentLoaded', () => {
    loadSession();
    applyActive();
    buildTracker();
    buildDeck();
    buildStack();
    setMode(state.mode);
    setSpinMs(state.spinMs);
    setView(state.view);
    document.querySelectorAll('.view-pick-toggle button')
      .forEach((btn) => btn.addEventListener('click', () => setView(btn.dataset.view)));
    deckEl.addEventListener('click', spin);
    stackEl.addEventListener('click', spin);

    document.querySelectorAll('.mode-toggle button')
      .forEach((btn) => btn.addEventListener('click', () => setMode(btn.dataset.mode)));
    document.querySelectorAll('.speed-toggle button')
      .forEach((btn) => btn.addEventListener('click', () => setSpinMs(Number(btn.dataset.ms))));
    spinBtn.addEventListener('click', spin);
    $('.wheel-clip').addEventListener('click', spin);   // the wheel itself is also a spin target (mouse/touch; the button covers keyboard)
    readout.addEventListener('click', () => { if (readout.classList.contains('is-link')) reopenLast(); });
    readout.addEventListener('keydown', (e) => {
      if ((e.key === 'Enter' || e.key === ' ') && readout.classList.contains('is-link')) {
        e.preventDefault();
        reopenLast();
      }
    });

    chipGrid.addEventListener('click', (e) => {
      const b = e.target.closest('.chip-remove');
      if (b) removeVerse(b.dataset.verse);
    });
    removedGrid.addEventListener('click', (e) => {
      const b = e.target.closest('.chip-add');
      if (b) addVerse(b.dataset.verse);
    });
    sectionGrid.addEventListener('click', (e) => {
      const b = e.target.closest('.section-btn');
      if (b) toggleSection(b.dataset.section);
    });
    /* Set toggle: every verse, only memorized, or only not-yet-memorized verses on the wheel. */
    document.querySelectorAll('.set-toggle button').forEach((btn) => btn.addEventListener('click', () => {
      if (state.spinning || btn.disabled) return;
      if (btn.dataset.set === 'all') {
        state.removed = new Set();
        updateWheel('All verses are on the wheel.');
        return;
      }
      const want = btn.dataset.set === 'memorized';
      const keep = new Set(verses.filter((v) => progress.has(v.id) === want).map((v) => v.id));
      if (keep.size < MIN_ACTIVE) return;
      state.removed = new Set(verses.filter((v) => !keep.has(v.id)).map((v) => v.id));
      updateWheel(`${keep.size} ${want ? 'memorized' : 'not yet memorized'} verses on the wheel.`);
    }));
    progress.subscribe(() => {
      render();
      if (dlg.open && shown) progress.syncToggle(memToggle, shown.id);
    });

    restoreBtn.addEventListener('click', () => {
      if (state.spinning || !state.removed.size) return;
      state.removed.clear();
      updateWheel('All verses are back on the wheel.');
    });

    drawWheel();
    new ResizeObserver(drawWheel).observe(canvas);
    window.addEventListener('themechange', drawWheel);   // repaint the canvas with the new theme's tokens
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(drawWheel);

    /* A result stays up until dismissed, even across a refresh or a trip Home. */
    if (state.pending) {
      const v = verses[byId.get(state.pending)];
      setReadout(v, { label: v.section, mode: 'final' });
      showResult(v);
    } else if (state.last) {
      const v = verses[byId.get(state.last)];
      setReadout(v, { label: `Last pick · ${v.section}`, mode: 'final' });
    }
  });
})();
