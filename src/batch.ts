/**
 * "Fix many notes": typography for a folder or the whole vault, with a
 * preview and one undo.
 *
 * Everything here is pure (no `obsidian`), so it is tested under plain Node.
 * Each note goes through `typographize`, the same engine as typing and
 * "Apply typography", so front matter, code, math, links and URLs stay
 * exactly as they are. A note with `typography: off`, or one in an excluded
 * folder, is skipped, as it is everywhere else.
 */

import { typographize } from './apply.ts';
import { folderList, inFolder, noteIsOff } from './scope.ts';
import type { SmartTypographySettings } from './settings.ts';

/** One line that would change. `line` counts from 1. */
export interface LineChange {
  line: number;
  before: string;
  after: string;
}

export interface NotePlan {
  path: string;
  original: string;
  result: string;
  lines: LineChange[];
}

export type SkipReason = 'folder' | 'property';

/** Why a note is left alone, or null when it is fixed. */
export function skipReason(path: string, text: string, settings: SmartTypographySettings): SkipReason | null {
  if (settings.excludedFolders && inFolder(path, folderList(settings.excludedFolders))) return 'folder';
  return noteIsOff(text) ? 'property' : null;
}

/**
 * What typography would do to one note, or null when nothing changes. The
 * engine never adds or removes a line break, so the lines pair up exactly.
 * Line endings are kept: a CRLF note stays CRLF.
 */
export function planNote(path: string, text: string, settings: SmartTypographySettings): NotePlan | null {
  const result = typographize(text, settings);
  if (result === text) return null;
  const a = text.split('\n');
  const b = result.split('\n');
  const lines: LineChange[] = [];
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) lines.push({ line: i + 1, before: a[i].replace(/\r$/, ''), after: b[i].replace(/\r$/, '') });
  }
  return { path, original: text, result, lines };
}

/** A short fingerprint of a text (FNV-1a plus its length), enough to tell "unchanged since" from "edited". */
export function fingerprint(text: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return `${(h >>> 0).toString(16)}:${text.length}`;
}

/** What undo needs of one note: the text before, and the fingerprint of what we wrote. */
export interface UndoEntry {
  path: string;
  before: string;
  after: string;
}

export interface UndoBatch {
  time: number;
  entries: UndoEntry[];
}

/** Above this many characters of "before" text the batch is applied but cannot be undone, and the user is told first. */
export const MAX_UNDO_CHARS = 40_000_000;

export function undoSize(plans: readonly NotePlan[]): number {
  return plans.reduce((sum, p) => sum + p.original.length, 0);
}

export function toUndoBatch(plans: readonly NotePlan[], time: number): UndoBatch {
  return { time, entries: plans.map((p) => ({ path: p.path, before: p.original, after: fingerprint(p.result) })) };
}

/** The saved batch, whatever shape the file has (missing, old or edited by hand). */
export function parseUndo(raw: unknown): UndoBatch | null {
  if (!raw || typeof raw !== 'object') return null;
  const { time, entries } = raw as { time?: unknown; entries?: unknown };
  if (typeof time !== 'number' || !Array.isArray(entries)) return null;
  const clean: UndoEntry[] = [];
  for (const item of entries as unknown[]) {
    if (!item || typeof item !== 'object') continue;
    const e = item as Partial<Record<keyof UndoEntry, unknown>>;
    if (typeof e.path === 'string' && typeof e.before === 'string' && typeof e.after === 'string') {
      clean.push({ path: e.path, before: e.before, after: e.after });
    }
  }
  return clean.length > 0 ? { time, entries: clean } : null;
}

/** The text to write back for one note, or null when it was edited since (never overwritten). */
export function restoreText(current: string, entry: UndoEntry): string | null {
  return fingerprint(current) === entry.after ? entry.before : null;
}
