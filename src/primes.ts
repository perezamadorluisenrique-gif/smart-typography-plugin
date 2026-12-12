/**
 * Prime marks after a number: 5'10" becomes 5′10″ (feet and inches, minutes
 * and seconds of an angle).
 *
 * A straight quote typed right after a digit is ambiguous: it can close a
 * quotation ("I have 5") or mark a measurement. The rule used here is the one
 * a reader would use: it is a closing quote when the line already holds an
 * opening quote of that kind that nothing has closed, and a prime otherwise.
 * It is off by default, and `1990's` needs one Backspace, which puts back
 * the quote that was typed.
 */

import { conventionFor } from './settings.ts';
import type { SmartTypographySettings } from './settings.ts';

export const PRIME = '′';
export const DOUBLE_PRIME = '″';

const DIGIT = /[0-9]/;
const LETTER = /\p{L}/u;

function count(text: string, char: string): number {
  return char === '' ? 0 : text.split(char).length - 1;
}

/** Whether the line holds a quotation of this kind that is still open. */
function quoteIsOpen(line: string, typed: string, settings: SmartTypographySettings): boolean {
  const convention = conventionFor(settings.quoteStyle);
  if (convention === null) {
    // Straight quotes: an odd number of them so far means one is open.
    return count(line, typed) % 2 === 1;
  }
  const double = typed === '"';
  const open = double ? convention.doubleOpen : convention.singleOpen;
  const close = double ? convention.doubleClose : convention.singleClose;
  if (open === close) return count(line, open) % 2 === 1;
  let closed = count(line, close);
  if (!double) {
    // An apostrophe inside a word is not the end of a quotation.
    for (let i = 0; i < line.length; i++) {
      if (line[i] === close && LETTER.test(line[i - 1] ?? '') && LETTER.test(line[i + 1] ?? '')) closed--;
    }
  }
  return count(line, open) > closed;
}

/**
 * The prime mark for a straight quote just typed after a digit, or null
 * when the option is off or the quote closes a quotation.
 */
export function primeFor(
  lineBefore: string,
  typed: string,
  settings: SmartTypographySettings,
): { insert: string; literal: string } | null {
  if (!settings.primeMarks) return null;
  if (typed !== '"' && typed !== "'") return null;
  if (!DIGIT.test(lineBefore.slice(-1))) return null;
  if (quoteIsOpen(lineBefore, typed, settings)) return null;
  return { insert: typed === '"' ? DOUBLE_PRIME : PRIME, literal: typed };
}
