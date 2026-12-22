import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

const source = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8');

// Run the same static scripts as the pages, before DOMContentLoaded.
function loadProgress(saved = {}) {
  const window = { addEventListener() {} };
  const document = { readyState: 'loading', addEventListener() {}, querySelectorAll: () => [] };
  const localStorage = {
    getItem: key => key === 'reverse-progress-v1' ? JSON.stringify({ v: 1, verses: saved }) : null
  };
  runInNewContext(source('verses.js') + '\n' + source('progress.js'), { window, document, localStorage });
  return window.reverseProgress;
}

test('ten themes cover 52 distinct weeks in scheduled order', () => {
  const { sections } = loadProgress();
  const plan = [
    'Foundation', 'Fearless and Free', 'Freedom', 'Spirit and Truth', 'Grace for the Race',
    'Doers of the Word', 'Renewal', 'Eternal Hope', 'Love in Practice', 'Enduring Love'
  ];
  assert.deepEqual(Array.from(sections, s => s.name), plan);
  assert.deepEqual(Array.from(sections, s => s.verses.length), [5, 5, 5, 5, 5, 5, 5, 5, 5, 7]);
  const verses = sections.flatMap(s => s.verses);
  assert.equal(new Set(verses.map(v => v.slug)).size, 52);
  assert.equal(new Set(verses.map(v => v.date)).size, 52);
  assert.equal(verses.at(-1).ref, 'Hebrews 12:1-2');
  assert.equal(verses.at(-1).anchor, 'Endurance');
});

test('saved marks survive regrouping and levels follow the new boundaries', () => {
  const verses = loadProgress().sections.flatMap(s => s.verses);
  const marks = n => Object.fromEntries(verses.slice(0, n).map(v => [v.slug, '2026-12-21T00:00:00Z']));
  const progress = loadProgress(marks(8));
  assert.equal(progress.stats().done, 8);
  assert.equal(progress.stats().level, 1);
  assert.equal(progress.stats().sections[1].done, 3);
  progress.replaceAll(marks(51));
  assert.equal(progress.stats().level, 9);
  assert.equal(progress.stats().next.name, 'Enduring Love');
  progress.replaceAll(marks(52));
  assert.equal(progress.stats().level, 10);
  assert.equal(progress.stats().next, null);
});
