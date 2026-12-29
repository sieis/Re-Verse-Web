/* Typing practice. Passages and themes come from verses.js and progress.js. */
(function () {
  const progress = window.reverseProgress;
  const $ = (id) => document.getElementById(id);
  const PREFS = 'reverse-typing-v1';
  const SIZES = [0.85, 1, 1.15, 1.3, 1.5];

  /* { verse: slug, hard: bool, random: bool, size: index, best: { "slug" | "slug:hard": wpm } } */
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

  /* Punctuation is never checked: type it or leave it out. A dash can also be a space. */
  const isMark = (c) => /[^A-Za-z0-9 ]/.test(c);
  const isDash = (c) => /[-–—]/.test(c);
  /* The ESV sets LORD in small capitals; "Lord" counts. */
  let smallCaps = new Set();
  const matches = (c, i) => c === target[i] ||
    (smallCaps.has(i) && c === target[i].toLowerCase());

  /* Line typed text up with the passage, stepping over punctuation.
     keys: per typed character, true or false, or null when it doesn't count.
     marks: per passage character, true or false once passed. */
  function align(value) {
    const keys = [];
    const marks = [];
    let at = 0;
    let dashed = false;   // just passed a dash, so spaces around it are fine
    for (const c of value) {
      if (isMark(c)) {
        if (isDash(c) && isDash(target[at] || '')) { marks[at++] = true; dashed = true; }
        keys.push(null);
        continue;
      }
      if (c === ' ' && isDash(target[at] || '') && target[at + 1] !== ' ') {
        marks[at++] = true;
        dashed = true;
        keys.push(true);
        continue;
      }
      if (c === ' ' && dashed && target[at] !== ' ') { keys.push(null); continue; }
      dashed = false;
      while (at < target.length && isMark(target[at])) {
        if (isDash(target[at]) && c === ' ') dashed = true;
        marks[at++] = true;
      }
      const ok = at < target.length && matches(c, at);
      if (at < target.length) marks[at++] = ok;
      keys.push(ok);
    }
    let next = at;        // the next character that has to be typed
    while (next < target.length && isMark(target[next])) next++;
    const complete = next === target.length && !keys.includes(false);
    if (complete) while (at < target.length) marks[at++] = true;
    return { keys, marks, next, complete };
  }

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
      span.className = c === ' ' ? 'ch space' : isMark(c) ? 'ch mark' : 'ch';
      span.textContent = c;
      word.appendChild(span);
      chars.push(span);
      if (c === ' ' || isDash(c)) word = null;   // lines may break here
    }
  }

  function paint() {
    const { marks } = align(entry.value);
    const caret = done ? -1 : align(entry.value.slice(0, entry.selectionStart)).next;
    chars.forEach((span, i) => {
      span.classList.toggle('ok', marks[i] === true);
      span.classList.toggle('bad', marks[i] === false);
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
    const result = align(value);
    for (let i = from; i < from + added && i < value.length; i++) {
      if (result.keys[i] === null) continue;
      keys++;
      if (result.keys[i]) hits++;
    }
    typed = value;
    if (keys) $('accuracy').textContent = Math.floor((hits / keys) * 100) + '%';
    if (result.complete) finish();
    paint();
  }

  function finish() {
    clearInterval(clock);
    done = true;
    entry.readOnly = true;
    const time = seconds();
    // Standard words per minute: five characters make a word.
    const length = [...target].filter((c) => !isMark(c)).length;
    const wpm = Math.round((length / 5) / (time / 60));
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
    $('random').setAttribute('aria-pressed', String(!!prefs.random));
    $('next').textContent = prefs.random ? 'Random passage \u2192' : 'Next passage \u2192';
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

  // ---------- order: the reading plan, or shuffled ----------
  let bag = [];        // random picks left before any passage repeats
  const seen = [];     // random mode's way back
  function randomIndex() {
    bag = bag.filter((i) => i !== index);
    if (!bag.length) bag = VERSES.map((v, i) => i).filter((i) => i !== index);
    return bag.splice(Math.floor(Math.random() * bag.length), 1)[0];
  }
  function goNext() {
    if (!prefs.random) return load(index + 1);
    seen.push(index);
    load(randomIndex());
  }
  function goBack() {
    load(prefs.random && seen.length ? seen.pop() : index - 1);
  }
  $('random').addEventListener('click', () => {
    prefs.random = !prefs.random;
    applySettings();
    save();
    if (prefs.random) goNext();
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
  $('prev').addEventListener('click', () => { goBack(); entry.focus(); });
  $('next').addEventListener('click', () => { goNext(); entry.focus(); });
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
    if (done && !e.repeat) goNext();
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
