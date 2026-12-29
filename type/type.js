/* Typing practice. Passages and themes come from verses.js and progress.js. */
(function () {
  const progress = window.reverseProgress;
  const $ = (id) => document.getElementById(id);
  const PREFS = 'reverse-typing-v1';
  const SIZES = [0.85, 1, 1.15, 1.3, 1.5];

  /* { verse: slug, hard: bool, size: index, best: { "slug" | "slug:hard": wpm } } */
  let prefs = { size: 1, best: {} };
  try { Object.assign(prefs, JSON.parse(localStorage.getItem(PREFS)) || {}); } catch (e) { /* start fresh */ }
  const save = () => {
    try { localStorage.setItem(PREFS, JSON.stringify(prefs)); } catch (e) { /* ignore */ }
  };

  const card = document.querySelector('.type-card');
  const entry = $('entry');
  const select = $('verse');
  const passage = $('passage');
  const sectionBar = document.querySelector('.sections');
  const memToggle = document.querySelector('.mem-toggle');

  let index = 0;       // position in VERSES
  let target = '';     // the text to type
  let chars = [];      // one span per character of target
  let typed = '';      // last seen value, for counting new keystrokes
  let hits = 0;
  let keys = 0;
  let startedAt = 0;
  let clock = 0;
  let done = false;

  /* Characters a keyboard can't easily produce accept a plain stand-in. */
  const plain = (c) => c.replace(/[‘’]/, "'").replace(/[“”]/, '"').replace(/[–—]/, '-');
  /* The ESV sets LORD in small capitals; "Lord" counts. */
  let smallCaps = new Set();
  const matches = (c, i) => plain(c) === plain(target[i]) ||
    (smallCaps.has(i) && c === target[i].toLowerCase());

  // ---------- passage ----------
  function render() {
    passage.textContent = '';
    chars = [];
    let word;
    for (const c of target) {
      if (!word) {
        word = document.createElement('span');
        word.className = 'word';
        passage.appendChild(word);
      }
      const span = document.createElement('span');
      span.className = c === ' ' ? 'ch space' : 'ch';
      span.textContent = c;
      word.appendChild(span);
      chars.push(span);
      if (c === ' ' || plain(c) === '-') word = null;   // lines may break here
    }
  }

  function paint() {
    const value = entry.value;
    const caret = done ? -1 : Math.min(entry.selectionStart, target.length);
    chars.forEach((span, i) => {
      const has = i < value.length;
      const ok = has && matches(value[i], i);
      span.classList.toggle('ok', ok);
      span.classList.toggle('bad', has && !ok);
      span.classList.toggle('cur', i === caret);
    });
  }

  function load(i) {
    index = (i + VERSES.length) % VERSES.length;
    const v = VERSES[index];
    target = v.words.join(' ');
    smallCaps = new Set();
    for (const m of target.matchAll(/LORD/g)) [1, 2, 3].forEach((n) => smallCaps.add(m.index + n));

    const section = progress.sections.find((s) => s.name === v.section);
    card.style.setProperty('--accent', section.color);
    sectionBar.querySelectorAll('button').forEach((b) =>
      b.setAttribute('aria-pressed', String(b.textContent === v.section)));
    select.value = v.slug;
    $('week').textContent = `Week ${index + 1} · ${v.section}`;
    $('anchor').textContent = v.anchor;
    $('ref').textContent = `${v.ref} · ${v.translation || 'ESV'}`;

    prefs.verse = v.slug;
    save();
    const url = new URL(location.href);
    url.searchParams.delete('theme');
    url.searchParams.set('verse', v.slug);
    history.replaceState(history.state, '', url);

    render();
    restart();
  }

  // ---------- one attempt ----------
  function restart() {
    clearInterval(clock);
    startedAt = hits = keys = 0;
    done = false;
    typed = entry.value = '';
    entry.readOnly = false;
    $('time').textContent = '0.0s';
    $('accuracy').textContent = '–';
    showBest();
    $('result').hidden = true;
    $('passage-text').textContent = prefs.hard
      ? 'Hard Mode: the passage is hidden. Type it from memory.' : target;
    paint();
  }

  const bestKey = () => VERSES[index].slug + (prefs.hard ? ':hard' : '');
  function showBest() {
    const best = prefs.best[bestKey()];
    $('wpm').textContent = '–';
    $('wpm').title = best ? `Best: ${best} WPM` : '';
  }

  const seconds = () => (performance.now() - startedAt) / 1000;

  function onInput() {
    const value = entry.value;
    if (!startedAt && value) {
      startedAt = performance.now();
      clock = setInterval(() => { $('time').textContent = seconds().toFixed(1) + 's'; }, 100);
      startSession();
    }
    // Score only what this edit inserted, so fixed typos still count against accuracy.
    let from = 0;
    while (from < typed.length && typed[from] === value[from]) from++;
    const added = Math.max(0, entry.selectionStart - from);
    for (let i = from; i < from + added && i < value.length; i++) {
      keys++;
      if (i < target.length && matches(value[i], i)) hits++;
    }
    typed = value;
    if (keys) $('accuracy').textContent = Math.floor((hits / keys) * 100) + '%';
    if (value.length === target.length && [...value].every(matches)) finish();
    paint();
  }

  function finish() {
    clearInterval(clock);
    done = true;
    entry.readOnly = true;
    const time = seconds();
    // Standard words per minute: five characters make a word.
    const wpm = Math.round((target.length / 5) / (time / 60));
    const best = prefs.best[bestKey()] || 0;
    if (wpm > best) { prefs.best[bestKey()] = wpm; save(); }
    $('time').textContent = time.toFixed(1) + 's';
    $('wpm').textContent = wpm;
    $('wpm').title = `Best: ${Math.max(wpm, best)} WPM`;
    $('result').hidden = false;
    $('result-text').textContent = `Done! ${wpm} WPM. ` +
      (!best ? '' : wpm > best ? `New best, up from ${best}. ` : `Your best is ${best}. `) +
      'Press Enter for the next passage.';
    progress.syncToggle(memToggle, VERSES[index].slug);
  }

  // ---------- session timer ----------
  let banked = 0;      // ms from earlier runs
  let since = 0;       // start of the current run, 0 when stopped
  let ticker = 0;
  function showSession() {
    const s = Math.floor((banked + (since ? performance.now() - since : 0)) / 1000);
    $('session').textContent =
      `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
    $('session-toggle').textContent = since ? 'Pause' : banked ? 'Resume' : 'Start';
  }
  function startSession() {
    if (since) return;
    since = performance.now();
    ticker = setInterval(showSession, 250);
    showSession();
  }
  function pauseSession() {
    if (since) banked += performance.now() - since;
    since = 0;
    clearInterval(ticker);
    showSession();
  }
  $('session-toggle').addEventListener('click', () => (since ? pauseSession() : startSession()));
  $('session-reset').addEventListener('click', () => { pauseSession(); banked = 0; showSession(); });

  // ---------- settings ----------
  function applySettings() {
    card.classList.toggle('is-hard', !!prefs.hard);
    $('hard').setAttribute('aria-pressed', String(!!prefs.hard));
    prefs.size = Math.min(Math.max(prefs.size, 0), SIZES.length - 1);
    card.style.setProperty('--scale', SIZES[prefs.size]);
    $('smaller').disabled = prefs.size === 0;
    $('bigger').disabled = prefs.size === SIZES.length - 1;
  }
  function resize(step) { prefs.size += step; applySettings(); save(); }
  $('smaller').addEventListener('click', () => resize(-1));
  $('bigger').addEventListener('click', () => resize(1));
  // Switching modes restarts, so a Hard Mode score can't begin with the text showing.
  $('hard').addEventListener('click', () => {
    prefs.hard = !prefs.hard;
    applySettings();
    save();
    restart();
  });

  // ---------- picking a passage ----------
  function fillSelect() {
    const value = select.value;
    select.textContent = '';
    for (const section of progress.sections) {
      const group = document.createElement('optgroup');
      group.label = section.name;
      for (const v of section.verses) {
        group.appendChild(new Option(
          `${v.ref} · ${v.anchor}${progress.has(v.slug) ? ' ✓' : ''}`, v.slug));
      }
      select.appendChild(group);
    }
    if (value) select.value = value;
  }
  const indexOfSlug = (slug) => VERSES.findIndex((v) => v.slug === slug);

  for (const section of progress.sections) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = section.name;
    button.style.setProperty('--accent', section.color);
    button.addEventListener('click', () => load(indexOfSlug(section.verses[0].slug)));
    sectionBar.appendChild(button);
  }

  select.addEventListener('change', () => load(indexOfSlug(select.value)));
  $('prev').addEventListener('click', () => { load(index - 1); entry.focus(); });
  $('next').addEventListener('click', () => { load(index + 1); entry.focus(); });
  $('restart').addEventListener('click', () => { restart(); entry.focus(); });
  memToggle.addEventListener('click', () => progress.toggle(memToggle.dataset.memId));
  progress.subscribe(() => {
    fillSelect();
    if (done) progress.syncToggle(memToggle, VERSES[index].slug);
  });

  // ---------- typing ----------
  entry.addEventListener('input', onInput);
  document.addEventListener('selectionchange', () => {
    if (document.activeElement === entry) paint();
  });
  entry.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
    e.preventDefault();                         // passages have no line breaks
    if (done && !e.repeat) load(index + 1);
  });
  // No pasting, dropping or keyboard suggestions.
  entry.addEventListener('beforeinput', (e) => {
    if (/^insert(FromPaste|FromDrop|ReplacementText|FromYank)/.test(e.inputType)) e.preventDefault();
  });
  entry.addEventListener('paste', (e) => e.preventDefault());
  entry.addEventListener('drop', (e) => e.preventDefault());

  // ---------- start: a linked passage or theme, else where you left off ----------
  const params = new URLSearchParams(location.search);
  const theme = progress.sections.find((s) => s.name === params.get('theme'));
  const slug = params.get('verse') || (theme && theme.verses[0].slug) || prefs.verse;
  applySettings();
  fillSelect();
  load(Math.max(0, indexOfSlug(slug)));
})();
