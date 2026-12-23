/* Memorized-verse progress. Honor system, stored in this browser,
   and synced to an account by sync.js when that is loaded and signed in.

   Storage shape (localStorage 'reverse-progress-v1'):
     { v: 1, verses: { "<verse slug>": "<ISO date checked>" } }
   Keyed by the stable slugs in verses.js.

   Levels: one level per section (theme) with every verse checked.
   The rule lives in stats() below; change it there and every screen follows.
   Sections grow as weekly passages are added, so a finished section can
   reopen when a new verse joins it.

   Also renders the shared progress pill ([data-progress-pill]) and the
   level-up toast, so every page gets them for free. */
(function () {
  if (typeof VERSES === 'undefined') return;

  const KEY = 'reverse-progress-v1';
  const listeners = new Set();

  /* Sections in verses.js order, with the same colors the library and wheel use. */
  const sections = [];
  const verseIndex = new Map();
  VERSES.forEach((v) => {
    let sec = sections.find((s) => s.name === v.section);
    if (!sec) {
      const index = sections.length;
      const token = `--sec-${index + 1}`;
      sec = { index, name: v.section, token, color: `var(${token}, var(--sec-1))`, verses: [] };
      sections.push(sec);
    }
    sec.verses.push(v);
    verseIndex.set(v.slug, { verse: v, sec });
  });

  let marks = load();

  function load() {
    try {
      const raw = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (raw && raw.verses && typeof raw.verses === 'object') {
        const clean = {};
        for (const [id, at] of Object.entries(raw.verses)) if (verseIndex.has(id)) clean[id] = at;
        return clean;
      }
    } catch (e) { /* storage unavailable or corrupt: start empty */ }
    return {};
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify({ v: 1, verses: marks })); } catch (e) { /* ignore */ }
  }

  const has = (id) => Object.prototype.hasOwnProperty.call(marks, id);

  function stats() {
    const secs = sections.map((sec) => {
      const done = sec.verses.filter((v) => has(v.slug)).length;
      return { index: sec.index, name: sec.name, color: sec.color, done, total: sec.verses.length,
        complete: done === sec.verses.length };
    });
    const done = secs.reduce((n, s) => n + s.done, 0);
    const total = secs.reduce((n, s) => n + s.total, 0);
    const level = secs.filter((s) => s.complete).length;
    /* The next level comes from whichever section is closest to finished. */
    const open = secs.filter((s) => !s.complete);
    const next = open.length
      ? open.reduce((a, b) => (b.total - b.done < a.total - a.done ? b : a))
      : null;
    return { done, total, sections: secs, level, maxLevel: secs.length, next };
  }

  function emit(change) { listeners.forEach((fn) => fn(change)); }

  function set(id, on) {
    if (!verseIndex.has(id) || on === has(id)) return;
    const before = stats();
    if (on) marks[id] = new Date().toISOString();
    else delete marks[id];
    save();
    emit({ id, on, before, after: stats() });
  }

  function clear() {
    const before = stats();
    marks = {};
    save();
    emit({ cleared: true, before, after: stats() });
  }

  /* Used by sync.js: swap in marks from the server and redraw everything. */
  function replaceAll(next) {
    const before = stats();
    marks = {};
    for (const [id, at] of Object.entries(next || {})) if (verseIndex.has(id)) marks[id] = at;
    save();
    emit({ external: true, synced: true, before, after: stats() });
  }

  function reloadFromStorage() {
    const before = stats();
    marks = load();
    emit({ external: true, before, after: stats() });
  }
  /* Another tab changed it, or the page came back from the back/forward cache. */
  window.addEventListener('storage', (e) => { if (e.key === KEY) reloadFromStorage(); });
  window.addEventListener('pageshow', (e) => { if (e.persisted) reloadFromStorage(); });

  /* ===== SHARED UI: pill + toast ===== */
  const RING_R = 9;
  const RING_C = 2 * Math.PI * RING_R;

  function renderPills() {
    const s = stats();
    document.querySelectorAll('[data-progress-pill]').forEach((pill) => {
      if (!pill.dataset.built) {
        pill.dataset.built = '1';
        pill.innerHTML =
          '<svg class="pill-ring" viewBox="0 0 24 24" aria-hidden="true">' +
          `<circle cx="12" cy="12" r="${RING_R}" class="pill-ring-track"/>` +
          `<circle cx="12" cy="12" r="${RING_R}" class="pill-ring-fill" stroke-dasharray="${RING_C}"/>` +
          '</svg><span class="pill-level"></span><span class="pill-count"></span>' +
          (pill.tagName === 'BUTTON'
            ? '<svg class="pill-chevron" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>'
            : '');
      }
      pill.querySelector('.pill-ring-fill')
        .setAttribute('stroke-dashoffset', String(RING_C * (1 - (s.total ? s.done / s.total : 0))));
      pill.querySelector('.pill-level').textContent = `Lv ${s.level}`;
      pill.querySelector('.pill-count').textContent = `${s.done}/${s.total}`;
      pill.setAttribute('aria-label', `Level ${s.level}. ${s.done} of ${s.total} passages memorized.`);
      pill.title = `Level ${s.level} · ${s.done} of ${s.total} passages memorized`;
    });
  }

  let toastEl = null;
  let toastTimer = null;
  function toast(title, body, accent) {
    if (!toastEl) {
      toastEl = document.createElement('div');
      toastEl.className = 'toast';
      toastEl.setAttribute('role', 'status');
      /* As a popover it sits in the top layer, so it shows over an open dialog too. */
      if ('popover' in HTMLElement.prototype) toastEl.popover = 'manual';
      toastEl.innerHTML = '<div class="toast-badge" aria-hidden="true"></div>' +
        '<div><div class="toast-title"></div><div class="toast-body"></div></div>';
      document.body.appendChild(toastEl);
    }
    toastEl.style.setProperty('--accent', accent || 'var(--primary)');
    toastEl.querySelector('.toast-badge').textContent = String(stats().level);
    toastEl.querySelector('.toast-title').textContent = title;
    toastEl.querySelector('.toast-body').textContent = body;
    clearTimeout(toastTimer);
    toastEl.classList.remove('is-in');
    if (toastEl.popover) {
      try { toastEl.hidePopover(); } catch (e) { /* not showing */ }
      toastEl.showPopover();
    }
    void toastEl.offsetWidth;
    toastEl.classList.add('is-in');
    toastTimer = setTimeout(() => {
      toastEl.classList.remove('is-in');
      setTimeout(() => { if (toastEl.popover) try { toastEl.hidePopover(); } catch (e) { /* ignore */ } }, 300);
    }, 3600);
  }

  listeners.add((c) => {
    renderPills();
    if (c.external || c.cleared || !c.on || c.after.level <= c.before.level) return;
    const { sec } = verseIndex.get(c.id);
    if (c.after.level === c.after.maxLevel) {
      toast(`Level ${c.after.level}: every theme done`, `All ${c.after.total} passages memorized.`, sec.color);
    } else {
      toast(`Level ${c.after.level}`, `Theme complete: ${sec.name}`, sec.color);
    }
  });

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', renderPills);
  else renderPills();

  /* ===== SHARED UI: check button =====
     A round check used on verse cards. */
  const CHECK_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.2 4.2L19 7"/></svg>';
  function checkButton(id, extraClass) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'mem-btn' + (extraClass ? ' ' + extraClass : '');
    btn.dataset.memId = id;
    btn.innerHTML = CHECK_SVG;
    syncCheck(btn);
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      set(id, !has(id));
    });
    return btn;
  }
  function syncCheck(btn) {
    const id = btn.dataset.memId;
    const on = has(id);
    const ref = verseIndex.get(id).verse.ref;
    btn.setAttribute('aria-pressed', String(on));
    btn.setAttribute('aria-label', `Memorized: ${ref}`);
    btn.title = on ? 'Memorized. Tap to uncheck.' : 'Mark as memorized';
  }

  /* A labeled toggle for dialogs: "Mark memorized" / "Memorized". */
  function syncToggle(btn, id) {
    btn.dataset.memId = id || '';
    const on = !!id && has(id);
    btn.setAttribute('aria-pressed', String(on));
    btn.querySelector('.mem-toggle-label').textContent = on ? 'Memorized' : 'Mark memorized';
  }

  window.reverseProgress = {
    sections,
    has,
    all: () => ({ ...marks }),
    replaceAll,
    set,
    toggle: (id) => set(id, !has(id)),
    clear,
    stats,
    subscribe: (fn) => { listeners.add(fn); return () => listeners.delete(fn); },
    checkButton,
    syncCheck,
    syncToggle,
    CHECK_SVG
  };
})();
