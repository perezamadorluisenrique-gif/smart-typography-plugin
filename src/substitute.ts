/**
 * The substitution engine: one keystroke in, one editor change out.
 *
 * The caller passes the document up to the cursor and a few characters
 * after it, so nothing here needs an editor, and every rule below is
 * covered by `tests/substitute.test.ts`.
 */

import { protectedRegionAt } from './context.ts';
import { customRulesFor, customTriggers, matchCustomRule } from './custom.ts';
import type { CustomRule } from './custom.ts';
import { capitalizeInsert, isLowercaseLetter, startsSentence, urlStart } from './capitalize.ts';
import { RULES, matchRule } from './rules.ts';
import { primeFor } from './primes.ts';
import { quoteDashRule } from './quote-dashes.ts';
import type { RuleGroup } from './rules.ts';
import { APOSTROPHE, conventionFor } from './settings.ts';
import type { QuoteConvention, SmartTypographySettings } from './settings.ts';

export type Action =
  /**
   * Replace `[from, to)` with `insert`, where `to` is the cursor, or one
   * past it when a custom rule also takes an auto-paired closing bracket.
   */
  | {
      kind: 'replace';
      from: number;
      to: number;
      insert: string;
      /** What the keystrokes would have produced without the plugin. */
      literal: string;
      rule: string;
    }
  /** Type nothing and move the cursor to `to`, past a quote already there. */
  | { kind: 'skip'; to: number; rule: string };

/**
 * Characters after which a quote opens rather than closes. Anything else,
 * including a letter, a digit or a full stop, closes.
 *
 * The start of the document counts as an opening position too, which is
 * the first-line guillemet bug in the original
 * (mgmeyers/obsidian-smart-typography#65). So does the `>` that ends an
 * HTML tag: `<b>"` opens a quotation.
 */
// U+00A0 is written as an escape rather than typed: a literal no-break
// space is invisible in a diff. `\s` already covers it; it is kept here
// so the intent survives a change to the shorthand.
const OPENS_AFTER = /[\s\u00A0([{<>*_~\-–—…"'“„«‹‘‚]/;

/** A letter or a digit, in any script. */
const WORD_CHARACTER = /[\p{L}\p{N}]/u;

/**
 * The change a keystroke should make, or null to let the keystroke through
 * untouched.
 *
 * `before` is the document from its start up to the cursor and `after` the
 * text just after it; four characters of `after` are enough for every rule
 * here.
 */
export function substitutionFor(
  before: string,
  after: string,
  typed: string,
  settings: SmartTypographySettings,
): Action | null {
  if (!mightSubstitute(typed, settings)) return null;

  const action = candidateFor(before, after, typed, settings);
  // The protected-region scan reads the whole note up to the cursor, so it
  // runs only once a rule has matched. Letters and spaces, nearly every
  // keystroke, never pay for it; on a phone with a long note that scan is
  // the difference between typing and lag.
  if (action === null || protectedRegionAt(before) !== null) return null;
  // A rule that takes characters already typed (`--` and `->`, or a custom
  // sequence with markup in it) needs prose where it starts as well as at the
  // cursor: the `--` of a closed `<!-- -->` followed by `=` is not a `>=`.
  if (
    action.kind === 'replace' &&
    action.from < before.length &&
    protectedRegionAt(before.slice(0, action.from)) !== null
  ) {
    return null;
  }
  return action;
}

/** Every character some built-in rule reacts to. */
const TRIGGERS = new Set(['"', "'", ...'0123456789', ...RULES.map((rule) => rule.typed)]);

/**
 * Whether `typed` could start a substitution at all. Anything else, which is
 * nearly every keystroke, is let through without looking at the document.
 * Without `settings` only the built-in rules are considered.
 */
export function mightSubstitute(typed: string, settings?: SmartTypographySettings): boolean {
  if (typed.length !== 1) return false;
  if (TRIGGERS.has(typed)) return true;
  if (settings?.capitalizeSentences && (typed === '/' || isLowercaseLetter(typed))) return true;
  if (!settings?.customRules) return false;
  return customTriggers(customRulesFor(settings.customRules).rules).has(typed);
}

function candidateFor(
  before: string,
  after: string,
  typed: string,
  settings: SmartTypographySettings,
): Action | null {
  const action = ruleCandidateFor(before, after, typed, settings);
  if (action !== null || !settings.capitalizeSentences) return action;
  const lineBefore = before.slice(before.lastIndexOf('\n') + 1);
  return capitalizeAction(before, after, lineBefore, typed);
}

function ruleCandidateFor(
  before: string,
  after: string,
  typed: string,
  settings: SmartTypographySettings,
): Action | null {
  const pos = before.length;
  const convention = conventionFor(settings.quoteStyle);

  const lineBefore = before.slice(before.lastIndexOf('\n') + 1);

  if (typed === '"' || typed === "'") {
    const prime = primeFor(lineBefore, typed, settings);
    if (prime) {
      return { kind: 'replace', from: pos, to: pos, insert: prime.insert, literal: prime.literal, rule: 'prime' };
    }
    return (
      quoteAction(before, after, typed, settings, convention) ??
      customAction(before, after, lineBefore, typed, settings)
    );
  }

  if (settings.smartApostrophes && convention && /[0-9]/.test(typed)) {
    const decade = decadeAction(before, typed, convention);
    if (decade) return decade;
  }

  const rule =
    matchRule(before, lineBefore, typed, (group) => groupEnabled(group, settings)) ??
    quoteDashRule(lineBefore, typed, settings);
  if (!rule) return customAction(before, after, lineBefore, typed, settings);

  return {
    kind: 'replace',
    from: pos - rule.before.length,
    to: pos,
    insert: rule.insert,
    literal: rule.literal,
    rule: rule.group,
  };
}

/** Capital letter at the start of a sentence, and the undo for a capitalised address. */
function capitalizeAction(before: string, after: string, lineBefore: string, typed: string): Action | null {
  const pos = before.length;
  if (typed === '/') {
    const at = urlStart(lineBefore);
    if (at === null) return null;
    const written = lineBefore.slice(at);
    return {
      kind: 'replace',
      from: pos - written.length,
      to: pos,
      insert: 'h' + written.slice(1) + '/',
      literal: written + '/',
      rule: 'capitalize-url',
    };
  }
  const insert = capitalizeInsert(lineBefore, after, typed);
  if (insert === null) return null;
  return { kind: 'replace', from: pos, to: pos, insert, literal: typed, rule: 'capitalize' };
}

/**
 * Whether a letter typed after `lineBefore` is certainly not a sentence
 * start, so the editor can skip copying the note for the engine.
 */
export function cannotCapitalize(typed: string, lineBefore: string, settings: SmartTypographySettings): boolean {
  if (!settings.capitalizeSentences || !isLowercaseLetter(typed)) return false;
  if (TRIGGERS.has(typed) || (settings.customRules && mightSubstituteCustom(typed, settings))) return false;
  return !startsSentence(lineBefore);
}

function mightSubstituteCustom(typed: string, settings: SmartTypographySettings): boolean {
  return customTriggers(customRulesFor(settings.customRules).rules).has(typed);
}

/**
 * The user's own rule for this keystroke, or null. Only reached when no
 * built-in rule fired, so built-ins keep priority and an empty list
 * changes nothing.
 */
function customAction(
  before: string,
  after: string,
  lineBefore: string,
  typed: string,
  settings: SmartTypographySettings,
): Action | null {
  if (!settings.customRules) return null;
  const rules: CustomRule[] = customRulesFor(settings.customRules).rules;
  const rule = matchCustomRule(before, lineBefore, typed, rules);
  if (!rule) return null;
  const pos = before.length;
  return {
    kind: 'replace',
    from: pos - rule.before.length,
    to: pos + (autoPairedCloser(rule.before, after, typed) ? 1 : 0),
    insert: rule.insert,
    literal: rule.literal,
    rule: 'custom',
  };
}

const OPENER: Record<string, string> = { ')': '(', ']': '[', '}': '{' };

/**
 * Whether the closing bracket being typed has a twin right after the
 * cursor that the editor put there when the sequence's own opening bracket
 * was typed ("Auto-pair brackets", on by default). Typing `(c)` then leaves
 * `(c|)`, and the `)` typed over it would otherwise outlive the rule as
 * `©)`. The twin is taken as part of the sequence when the sequence opened
 * more of that bracket than it closed.
 */
function autoPairedCloser(sequenceBefore: string, after: string, typed: string): boolean {
  const opener = OPENER[typed];
  if (opener === undefined || !after.startsWith(typed)) return false;
  const opened = sequenceBefore.split(opener).length - 1;
  const closed = sequenceBefore.split(typed).length - 1;
  return opened > closed;
}

function groupEnabled(group: RuleGroup, settings: SmartTypographySettings): boolean {
  switch (group) {
    case 'dashes':
      return settings.dashes;
    case 'ellipsis':
      return settings.ellipsis;
    case 'arrows':
      return settings.arrows;
    case 'math':
      return settings.mathSymbols;
  }
}

function quoteAction(
  before: string,
  after: string,
  typed: string,
  settings: SmartTypographySettings,
  convention: QuoteConvention | null,
): Action | null {
  const pos = before.length;
  const prev = pos > 0 ? before[pos - 1] : null;

  // An apostrophe inside or at the end of a word is never a quote, whatever
  // the convention says, and it is U+2019 in all of them. This runs before
  // the convention check so that apostrophes still work with quote
  // substitution switched off.
  //
  // The exception is a convention whose closing single quote is some other
  // character, German and Spanish among them. There a `'` after a letter
  // is ambiguous, and with a single quotation already open on the line it
  // is far likelier to be closing it than to be an apostrophe.
  const closingAQuotation =
    convention !== null &&
    convention.singleClose !== APOSTROPHE &&
    singleQuoteIsOpen(before, convention);

  if (
    typed === "'" &&
    settings.smartApostrophes &&
    prev !== null &&
    WORD_CHARACTER.test(prev) &&
    !closingAQuotation
  ) {
    return {
      kind: 'replace',
      from: pos,
      to: pos,
      insert: APOSTROPHE,
      literal: "'",
      rule: 'apostrophe',
    };
  }

  if (!convention) return null;

  const open = typed === '"' ? convention.doubleOpen : convention.singleOpen;
  const close = typed === '"' ? convention.doubleClose : convention.singleClose;
  const pad = convention.padding;

  if (prev === null || OPENS_AFTER.test(prev)) {
    return {
      kind: 'replace',
      from: pos,
      to: pos,
      insert: open + pad,
      literal: typed,
      rule: 'quote-open',
    };
  }

  // Closing. If the closing quote is already sitting there, step over it
  // instead of adding a second one (#57, and the auto-pair complaints in
  // #56 and #59).
  if (settings.skipClosingQuote) {
    for (const ahead of [pad + close, close]) {
      if (ahead.length > 0 && after.startsWith(ahead)) {
        return { kind: 'skip', to: pos + ahead.length, rule: 'quote-skip' };
      }
    }
  }

  return {
    kind: 'replace',
    from: pos,
    to: pos,
    insert: pad + close,
    literal: typed,
    rule: 'quote-close',
  };
}

/** Whether a single quotation is open on the cursor's line. */
function singleQuoteIsOpen(before: string, convention: QuoteConvention): boolean {
  const line = before.slice(before.lastIndexOf('\n') + 1);
  return count(line, convention.singleOpen) > count(line, convention.singleClose);
}

function count(text: string, character: string): number {
  let total = 0;
  for (const c of text) if (c === character) total++;
  return total;
}

/**
 * `'90s` and `'til`: an apostrophe at the start of a word opens a single
 * quote, because nothing yet says otherwise. When the next keystroke is a
 * digit it does say otherwise, so the quote becomes an apostrophe
 * (mgmeyers/obsidian-smart-typography#43).
 */
function decadeAction(
  before: string,
  typed: string,
  convention: QuoteConvention,
): Action | null {
  const pos = before.length;
  if (before[pos - 1] !== convention.singleOpen) return null;

  const beforeQuote = pos >= 2 ? before[pos - 2] : null;
  if (beforeQuote !== null && !/[\s([{]/.test(beforeQuote)) return null;

  return {
    kind: 'replace',
    from: pos - 1,
    to: pos,
    insert: APOSTROPHE + typed,
    literal: "'" + typed,
    rule: 'decade',
  };
}
