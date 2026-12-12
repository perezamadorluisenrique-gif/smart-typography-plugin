/**
 * Settings shape and quote conventions.
 *
 * Nothing under `src/` imports `obsidian` or CodeMirror, so the whole
 * substitution engine runs under plain Node and is unit tested. `main.ts`
 * is the only file that talks to the editor.
 */

import { t } from './i18n.ts';
import { HINT_DEFAULTS } from './pro-hint.ts';
import type { HintSettings } from './pro-hint.ts';

export type QuoteStyleId =
  | 'off'
  | 'english'
  | 'german'
  | 'french'
  | 'spanish'
  | 'swedish'
  | 'polish'
  | 'russian';

/**
 * The apostrophe is the same character in every convention below: U+2019,
 * never the convention's closing single quote. German is the case that
 * makes the difference visible. Its closing single quote is U+2018, but
 * `geht's` still takes U+2019, and the original plugin got that wrong
 * (mgmeyers/obsidian-smart-typography#70).
 */
export const APOSTROPHE = '’';

export interface QuoteConvention {
  id: QuoteStyleId;
  /** Shown in the settings dropdown, in the app's language. */
  readonly label: string;
  doubleOpen: string;
  doubleClose: string;
  singleOpen: string;
  singleClose: string;
  /**
   * Sits between a guillemet and the text it wraps. French typography asks
   * for a no-break space there; every other convention leaves it empty.
   */
  padding: string;
}

export const QUOTE_CONVENTIONS: QuoteConvention[] = [
  {
    id: 'english',
    get label() {
      return t('convention.english');
    },
    doubleOpen: '“',
    doubleClose: '”',
    singleOpen: '‘',
    singleClose: '’',
    padding: '',
  },
  {
    id: 'german',
    get label() {
      return t('convention.german');
    },
    doubleOpen: '„',
    doubleClose: '“',
    singleOpen: '‚',
    singleClose: '‘',
    padding: '',
  },
  {
    id: 'french',
    get label() {
      return t('convention.french');
    },
    doubleOpen: '«',
    doubleClose: '»',
    singleOpen: '‹',
    singleClose: '›',
    // U+00A0, not the narrow U+202F: plenty of fonts still have no glyph
    // for the narrow one, and a missing glyph in body text is worse than a
    // slightly wide space.
    padding: ' ',
  },
  {
    id: 'spanish',
    get label() {
      return t('convention.spanish');
    },
    doubleOpen: '«',
    doubleClose: '»',
    singleOpen: '“',
    singleClose: '”',
    padding: '',
  },
  {
    id: 'swedish',
    get label() {
      return t('convention.swedish');
    },
    doubleOpen: '”',
    doubleClose: '”',
    singleOpen: '’',
    singleClose: '’',
    padding: '',
  },
  {
    id: 'polish',
    get label() {
      return t('convention.polish');
    },
    doubleOpen: '„',
    doubleClose: '”',
    singleOpen: '‚',
    singleClose: '’',
    padding: '',
  },
  {
    id: 'russian',
    get label() {
      return t('convention.russian');
    },
    doubleOpen: '«',
    doubleClose: '»',
    singleOpen: '„',
    singleClose: '“',
    padding: '',
  },
];

export interface SmartTypographySettings extends HintSettings {
  /** `off` leaves both quote characters alone. */
  quoteStyle: QuoteStyleId;
  /** `it's` -> `it’s`. Independent of `quoteStyle`. */
  smartApostrophes: boolean;
  /** `--` -> en dash, `---` -> em dash. */
  dashes: boolean;
  /** `>--` on a quote or callout line of its own becomes `>–` (and `>---` `>—`). Off by default. See `quote-dashes.ts`. */
  dashesInQuotes: boolean;
  /** A straight quote right after a digit becomes a prime mark: 5'10" -> 5′10″. Off by default. See `primes.ts`. */
  primeMarks: boolean;
  /** `...` -> `…`. */
  ellipsis: boolean;
  /** `->` `<-` `<->` `=>` and friends. */
  arrows: boolean;
  /** `>=` `!=` `+-` and friends. */
  mathSymbols: boolean;
  /** Typing a closing quote over one that is already there moves past it. */
  skipClosingQuote: boolean;
  /** Folders where nothing is substituted, one vault path per line. */
  excludedFolders: string;
  /** The user's own rules, one `sequence -> replacement` per line. See `custom.ts`. */
  customRules: string;
  /** Capital letter at the start of a sentence, as you type. Off by default. */
  capitalizeSentences: boolean;
  /** Tab moves past a closing quote or bracket right after the cursor. */
  tabOut: boolean;
  /** Typing a quote with text selected wraps it in curly quotes. */
  wrapSelection: boolean;
  /** Folders with their own quote convention, one `folder -> convention` per line. See `quotes.ts`. */
  quotesByFolder: string;
  /** A note's `lang` property picks its quote convention when it has no `typography-quotes`. */
  useLangProperty: boolean;
  /** The status bar item with the note's quotation marks and a menu. See `note-status.ts`. */
  statusBar: boolean;
  /** Whether the first-run preset prompt has been shown (or was not needed). */
  presetPrompted: boolean;
}

export const DEFAULT_SETTINGS: SmartTypographySettings = {
  quoteStyle: 'english',
  smartApostrophes: true,
  dashes: true,
  dashesInQuotes: false,
  primeMarks: false,
  ellipsis: true,
  arrows: true,
  mathSymbols: true,
  skipClosingQuote: true,
  excludedFolders: '',
  customRules: '',
  capitalizeSentences: false,
  tabOut: true,
  wrapSelection: true,
  quotesByFolder: '',
  useLangProperty: false,
  statusBar: true,
  presetPrompted: false,
  ...HINT_DEFAULTS,
  proHintShown: {},
};

/** The convention in use, or null when quote substitution is switched off. */
export function conventionFor(id: QuoteStyleId): QuoteConvention | null {
  return QUOTE_CONVENTIONS.find((c) => c.id === id) ?? null;
}

/** Every quote character any convention can produce. */
export function allQuoteCharacters(): string[] {
  const chars = new Set<string>([APOSTROPHE]);
  for (const c of QUOTE_CONVENTIONS) {
    chars.add(c.doubleOpen);
    chars.add(c.doubleClose);
    chars.add(c.singleOpen);
    chars.add(c.singleClose);
  }
  return [...chars];
}
