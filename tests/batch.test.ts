import assert from 'node:assert/strict';
import test from 'node:test';

import { fingerprint, parseUndo, planNote, restoreText, skipReason, toUndoBatch, undoSize } from '../src/batch.ts';
import { DEFAULT_SETTINGS } from '../src/settings.ts';

const S = DEFAULT_SETTINGS;

const NOTE = [
  '---',
  'title: "It\'s -- a test"',
  'tags: [a, b]',
  '---',
  'He said "hi" -- and left...',
  '',
  '```js',
  'const a = "x" -- 1...',
  '```',
  '',
  'See [[Some "page"]] and [a](http://x.com/a--b) and `"code"` and https://x.com/"q" and $a--b$.',
  '> "quote" here',
  '',
].join('\n');

test('a note is fixed outside code, front matter, links and URLs', () => {
  const plan = planNote('n.md', NOTE, S);
  assert.ok(plan);
  const out = plan.result.split('\n');
  assert.deepEqual(out.slice(0, 4), NOTE.split('\n').slice(0, 4), 'front matter untouched');
  assert.deepEqual(out.slice(6, 9), NOTE.split('\n').slice(6, 9), 'code block untouched');
  assert.equal(out[4], 'He said “hi” – and left…');
  assert.ok(out[10].includes('[[Some "page"]]'), 'wikilink target untouched');
  assert.ok(out[10].includes('http://x.com/a--b'), 'url untouched');
  assert.ok(out[10].includes('`"code"`'), 'inline code untouched');
  assert.ok(out[10].includes('https://x.com/"q"'), 'bare url untouched');
  assert.ok(out[10].includes('$a--b$'), 'math untouched');
  assert.deepEqual(plan.lines.map((l) => l.line), [5, 12]);
});

test('running it twice changes nothing more', () => {
  const plan = planNote('n.md', NOTE, S)!;
  assert.equal(planNote('n.md', plan.result, S), null);
});

test('a note with nothing to fix gives no plan', () => {
  assert.equal(planNote('n.md', '# Title\n\nPlain text.\n', S), null);
});

test('line endings are kept', () => {
  const plan = planNote('n.md', 'a "b"\r\nc -- d\r\n', S)!;
  assert.equal(plan.result, 'a “b”\r\nc – d\r\n');
});

test('typography: off and excluded folders are skipped', () => {
  assert.equal(skipReason('a.md', '---\ntypography: off\n---\n"x"', S), 'property');
  assert.equal(skipReason('Private/a.md', '"x"', { ...S, excludedFolders: 'Private' }), 'folder');
  assert.equal(skipReason('Other/a.md', '"x"', { ...S, excludedFolders: 'Private' }), null);
});

test('a large vault is fixed without touching what must stay', () => {
  let changed = 0;
  const started = Date.now();
  for (let i = 0; i < 3000; i++) {
    const text = NOTE.replace('hi', `hi ${i}`);
    const plan = planNote(`n${i}.md`, text, S);
    assert.ok(plan);
    changed++;
    assert.ok(plan.result.includes('const a = "x" -- 1...'));
    assert.ok(plan.result.startsWith(text.split('\n').slice(0, 4).join('\n')));
  }
  assert.equal(changed, 3000);
  assert.ok(Date.now() - started < 20000, 'fast enough');
});

test('undo restores a note we wrote and refuses one edited since', () => {
  const plan = planNote('n.md', NOTE, S)!;
  const batch = toUndoBatch([plan], 1);
  assert.equal(undoSize([plan]), NOTE.length);
  assert.equal(restoreText(plan.result, batch.entries[0]), NOTE);
  assert.equal(restoreText(plan.result + 'edited', batch.entries[0]), null);
});

test('parseUndo accepts what it wrote and nothing else', () => {
  const batch = toUndoBatch([planNote('n.md', NOTE, S)!], 5);
  assert.deepEqual(parseUndo(JSON.parse(JSON.stringify(batch))), batch);
  for (const bad of [null, 1, 'x', {}, { time: 1 }, { time: 1, entries: [] }, { time: 1, entries: [{ path: 1 }] }]) {
    assert.equal(parseUndo(bad), null);
  }
});

test('fingerprint tells different texts apart', () => {
  assert.notEqual(fingerprint('a'), fingerprint('b'));
  assert.equal(fingerprint('same'), fingerprint('same'));
});
