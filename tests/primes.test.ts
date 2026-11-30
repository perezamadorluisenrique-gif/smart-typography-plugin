import assert from 'node:assert/strict';
import test from 'node:test';

import { typographize } from '../src/apply.ts';
import { DEFAULT_SETTINGS } from '../src/settings.ts';
import type { SmartTypographySettings } from '../src/settings.ts';
import { substitutionFor } from '../src/substitute.ts';

const ON: Partial<SmartTypographySettings> = { primeMarks: true };

function type(keys: string, patch: Partial<SmartTypographySettings> = ON, start = ''): string {
  const settings = { ...DEFAULT_SETTINGS, ...patch };
  let doc = start;
  for (const key of keys) {
    const action = substitutionFor(doc, '', key, settings);
    doc = action?.kind === 'replace' ? doc.slice(0, action.from) + action.insert : doc + key;
  }
  return doc;
}

test('off by default', () => {
  assert.equal(DEFAULT_SETTINGS.primeMarks, false);
  assert.equal(type('5\'10"', {}), '5’10”');
});

test('feet and inches become primes', () => {
  assert.equal(type('He is 5\'10" tall'), 'He is 5′10″ tall');
  assert.equal(type('a 12" ruler'), 'a 12″ ruler');
});

test('a quote after a digit that closes an open quotation stays a quote', () => {
  assert.equal(type('He said "I have 5"'), 'He said “I have 5”');
  assert.equal(type("She wrote 'room 5'"), 'She wrote ‘room 5’');
});

test('a quote after a letter or space is not a prime', () => {
  assert.equal(type('say "hi"'), 'say “hi”');
  assert.equal(type('5 "x"'), '5 “x”');
});

test('an apostrophe inside a word does not count as a closed quotation', () => {
  assert.equal(type("'it's 5'"), '‘it’s 5’');
});

test('works with straight quotes and other conventions', () => {
  assert.equal(type('5"', { primeMarks: true, quoteStyle: 'off' }), '5″');
  assert.equal(type('He said «5"', { primeMarks: true, quoteStyle: 'french' }), 'He said «5\u00a0»');
});

test('typing only: applying typography to existing text leaves it alone', () => {
  assert.equal(typographize('5\'10"', { ...DEFAULT_SETTINGS, primeMarks: true }), '5’10”');
});
