# Changelog

The release workflow uses the section named after the version being released
as the release description, so every version needs one. `npm version <x.y.z>`
renames the `Unreleased` heading below to that version.

## 0.12.4

- Settings on a phone: the preset buttons no longer run off the screen.
- Settings: no more empty row under **Style preset**.

## 0.12.3

- Pro links (the Pro tip and "Pro and templates" in settings) open the Pro page in the shop.

## 0.12.2

- Live Preview tables: text typed through an input method that writes apostrophes while it composes, such as Microsoft Pinyin, is no longer repeated in the cell. Composed words with an apostrophe or quotes, as from Gboard or a dead key, are fixed there too (#49).

## 0.12.1

- New README opening with a short demo, and a clearer description. The README no longer mentions a free trial of the Pro version, which does not exist.

## 0.12.0

- New command "Fix typography in many notes…": pick a folder or the whole vault, see every line that would change, untick the notes you want to skip, and apply. Code, math, front matter, links and URLs stay as they are; a note edited after the scan is left alone.
- New command "Undo the last \"Fix typography in many notes\"" puts the whole batch back, except notes you edited since.
- The Pro tip no longer says Pro fixes whole folders, since this plugin does now.

## 0.11.0

- Optional, static Pro tip after changing the quotation marks. Turn it off with Show Pro tips.

## 0.10.0

- Option: prime marks after numbers. A straight quote typed right after a digit becomes ′ or ″, so 5'10" gives 5′10″ (feet and inches, minutes and seconds); a quote that closes a quotation opened on the same line stays a quote. Off by default, typing only.

## 0.9.0

- Option: a lone `--` or `---` on a quote or callout line, such as `>--` at the end of a quotation, becomes an en or em dash. Off by default; lines outside quotes, tables and front matter are unchanged (#37).
- Status bar: the current note's quotation marks, with "off" when substitutions are off there; hover for why, click to turn the note on or off, set its quotation marks or apply typography. It can be hidden in the settings.
- Right-click menu: Apply typography to the selection, when text is selected.

## 0.8.0

- Settings: the first plugin suggested under "More plugins" is now Book Studio (a link you open yourself; nothing is shown or requested otherwise).
- Extension API: another plugin can choose the quotation marks and the dash characters typed in a note (see the README).

## 0.7.3

- Settings: a link to more plugins, the optional Pro versions and template vaults (opens a web page when clicked).

## 0.7.2

- On Obsidian 1.3, a quote typed through a keyboard that composes it (dead keys on Linux, Gboard on Android) no longer comes out doubled, as in ““hi”.
- "Apply typography" shows its icon on the mobile toolbar in Obsidian versions before 1.7.

## 0.7.1

- Code blocks inside callouts, quotes and list items are no longer changed, as you type or with “Apply typography”.
- Typing = or > right after a closed comment, code span or link (`-->=`) no longer turns the end of it into a symbol.

## 0.7.0

- Interface available in 8 more languages (Simplified Chinese, Japanese, Korean, Spanish, German, French, Brazilian Portuguese and Russian), following Obsidian's language setting.

## 0.6.0

- Quotation marks per note and per folder: the `typography-quotes` property, an optional `lang` property switch (off by default) and a "Quotes per folder" setting choose the convention, and the command "Set quotation marks for this note…" writes the property.
- Typing, step-over, wrapping, Backspace and "Apply typography" all use the note's own convention.

## 0.5.0

- Capitalize sentences (optional, off by default): the first letter of a line and of a sentence after . ! or ? is capitalised as you type, skipping code, math, links, tags, paths, abbreviations and numbers; Backspace restores the lowercase letter.
- Tab jumps out of a closing quote or bracket (on by default), without touching Tab in lists, tables, code or with a selection.
- Typing a quote over selected text wraps it in the convention's curly quotes, in one undo step.
- First-run style presets (Default, Writer, Academic, Developer (quiet)), offered once to new installs and available in the settings tab.

## 0.4.0

- Your own replacements: a list of "sequence -> replacement" rules in settings, such as (c) -> ©, that fire as you type, stay out of code, math, links and front matter, and come back with Backspace like the built-in ones.
- Two optional presets add guillemets (<< and >>, never at the start of a line, where >> is a nested quote) and the symbols ©, ® and ™.
- The settings list any line of your own replacements that is ignored, and why.
- Apply typography to the selection or the whole note uses your own replacements too.

## 0.3.1

- Passes the directory review's API-version check: the per-note on/off command still uses processFrontMatter on Obsidian 1.4.4 and later and falls back to a text edit on older versions.

## 0.3.0

- **Apply typography to text that is already there.** The new command *Apply
  typography to the selection or the whole note* converts pasted text, or a
  note written before the plugin was installed, exactly as if it had been
  typed: code, maths, links, front matter and HTML tags are left alone, and
  one undo reverts it.
- A quotation mark right after an HTML tag now opens: `<b>"` gives `<b>“`,
  not `<b>”`.

## 0.2.0

- **Excluded folders**: a new setting, one folder per line. Nothing is
  substituted in notes inside them (mgmeyers/obsidian-smart-typography#41).
- **Per-note opt-out**: a note with the property `typography: off` is left
  alone, and the new command *Turn substitutions off or on in this note*
  adds or removes that property.
## 0.1.5

- Quotes typed inside an HTML tag stay straight. `<span style="color: red">`
  used to become `<span style=”color: red”>`, which Obsidian no longer reads
  as a style, so the colour, size or link was lost. Text between the tags is
  still curled as before.

## 0.1.4

- Quotes and apostrophes typed on Android now curl. Keyboards such as Gboard
  compose each word as you type it, apostrophe included, and nothing typed
  inside a composition was ever substituted, so `it's` stayed straight. The
  quotes a composition leaves behind are now curled as soon as it ends,
  which also fixes quotes typed with a dead key on a computer.
- Typing is lighter on long notes. Letters and spaces, nearly every
  keystroke, no longer make the plugin read the note up to the cursor;
  only the characters a rule reacts to do.
- The README explains how the plugin and iOS Smart Punctuation get along.

## 0.1.3

- The delimiter row of a table, `| --- | :-: |`, is no longer turned into
  en and em dashes as you type it. The dashes stopped the table rendering.
- `---` typed on its own line inside a quote or callout stays a horizontal
  rule, as it already did outside one.
- Typing `<!--` no longer turns the two hyphens into an en dash, which left
  a broken HTML comment behind.
- A Templater script or an HTML comment that runs over several lines is now
  protected all the way to its closing `%>` or `-->`. Before, only the line
  it opened on was, so quotes inside a `<%* … %>` script were curled and
  broke the script.

## 0.1.2

- Quotation marks are now curled when Obsidian's "Auto-pair brackets" is on,
  which is the default. Until now auto-pairing claimed every `"` and `'`
  first and inserted a straight pair, so no quotation mark was ever curled
  for most users. Apostrophes, dashes and the other substitutions were not
  affected. Inside code, formulas and link targets, auto-pairing still works
  as before.

## 0.1.1

- Settings are now described with Obsidian 1.13's declarative settings API, so
  they turn up when you search the settings window. The settings themselves,
  and what they do, are unchanged.
- Replaced the `builtin-modules` build dependency with Node's own
  `module.builtinModules`. The plugin itself is unaffected.
- The no-break space in the quote-position pattern is written as an escape
  rather than typed, where it was invisible. It matches the same characters.
- Added linting to the build, and release assets now carry a GitHub build
  provenance attestation.

## 0.1.0

First release.

Substitutes as you type: straight quotes to curly quotes in seven conventions,
apostrophes, `--` and `---` to en and em dashes, `...` to an ellipsis, arrows,
and mathematical symbols. Each can be switched off on its own.

Nothing is substituted inside fenced or inline code, `$…$` formulas,
wikilinks, link destinations, frontmatter, Templater expressions, HTML
comments or bare URLs.

Backspace straight after a substitution puts back the characters you typed,
and only then: any other edit, or moving the cursor, ends the chance to revert.
