# Mizan · ميزان

**Catch Arabic localization mistakes that a key-by-key diff misses.** Compare an English JSON or Flutter ARB catalog with its Arabic translation, follow a missing argument to its plural branch, and see which text a count selects.

[**Open the translation lab**](https://sajjadahmed31310.github.io/mizan-i18n/) · [**جرّب المختبر بالعربية**](https://sajjadahmed31310.github.io/mizan-i18n/#ar) · [الدليل العربي](README.ar.md) · [Field checks](docs/field-checks.md)

[![Catalog checks](https://github.com/SajjadAhmed31310/mizan-i18n/actions/workflows/test.yml/badge.svg)](https://github.com/SajjadAhmed31310/mizan-i18n/actions/workflows/test.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-126650)](LICENSE)

[![Mizan shows how the Arabic phrase for three messages loses the sender in the few branch. Open the interactive example.](docs/mizan.svg)](https://sajjadahmed31310.github.io/mizan-i18n/)

Try **3** in the ICU example. The phrase says “٣ رسائل” and loses the sender. Choose **Show corrected example** and the same count shows “٣ رسائل من {name}”. The key exists in both files.

The lab runs locally in your browser. Drop in two JSON files or paste text, choose a format and click a finding to select the relevant text. **Download offline lab** saves a self-contained copy. The page includes no analytics, remote fonts or catalog uploads.

## Quick start

[Download the portable release](https://github.com/SajjadAhmed31310/mizan-i18n/releases/download/v0.3.0/mizan-0.3.0-portable.zip), extract it and open `mizan.html`. For a terminal check with Node already installed, run `node mizan.cjs en.json ar.json`.

Node.js 20.10+ with full Arabic ICU data. For new installations, use Node 22 or 24. Commands below run in the project root.

~~~sh
git clone https://github.com/SajjadAhmed31310/mizan-i18n.git
cd mizan-i18n
npm ci --ignore-scripts
node cli.js en.json ar.json
node cli.js --icu --html review.html demo.en.json demo.ar.json
~~~

The first pair passes. The second deliberately produces four errors, two warnings and exit 1. Open `review.html` for a bilingual report with filters and file positions. Choose a new filename each time. Existing reports and catalogs are never overwritten.

| Mode | Input | Checks |
| --- | --- | --- |
| `--format plain` (default) | Nested strings, arrays and plural objects | Named variables, Mustache-like placeholders, numbered and ordered printf arguments |
| `--format i18next` | JSON v4 suffixes such as `cart_one` and `cart_other` | Arabic cardinal and ordinal families, implicit counts for zero, one and two |
| `--format arb` | Flutter ARB messages with optional metadata | ICU branches, explicit placeholder type conflicts, orphan metadata and locale hints |
| `--format icu` or `--icu` | ICU MessageFormat strings | Nested select and plural branches, exact cases, offsets, argument types and rich-text tags |

Every mode checks duplicate keys, missing or empty translations, mismatched structures and directional controls. Locations use JSON Pointer paths, one-based lines and UTF-16 columns. Missing keys point to the nearest parent in the Arabic file and include a second source location in JSON.

## Use in pull requests

Add a step after checking out the repository. The composite action uses Node.js 24 and the pinned runtime dependencies in this repository. It annotates the relevant lines and exits with the CLI status. Use a release tag or a reviewed commit SHA for a reproducible installation.

~~~yaml
name: Arabic translations
on: pull_request
permissions:
  contents: read
jobs:
  translations:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v6
      - uses: SajjadAhmed31310/mizan-i18n@v0.3.0
        with:
          source: locales/en.json
          translation: locales/ar.json
          format: icu
          fail-on: error
~~~

The default threshold is `warning`. With `--fail-on error`, missing ICU grammatical forms that fall back to `other` remain visible without failing the run. A missing named select branch or source `=n` case is an error. Exit codes are **0** for pass, **1** for findings at the threshold and **2** for invalid input or usage.

## Adopt incrementally

A team with unfinished translations can review the current findings once, save their fingerprints and reject new problems.

~~~sh
node cli.js --format i18next --write-baseline known.json locales/en.json locales/ar.json
node cli.js --format i18next --baseline known.json --json locales/en.json locales/ar.json
~~~

Use the same pair of catalogs and format across runs. The baseline contains SHA-256 hashes of issue identities. Moving lines leaves a fingerprint unchanged. Changing a placeholder or selector produces a new fingerprint. Replace reviewed baselines periodically so a fixed issue cannot silently return. In the action, use `baseline: known.json`.

## Library

~~~js
import { audit, inspect } from './audit.js'

const parsed = audit({ greeting: 'Hi, {name}' }, { greeting: 'أهلاً {user}' })
console.log(parsed[0].code) // placeholder

const [issue] = inspect('{"price":"{p, number}"}', '{"price":"{p}"}', {format:'icu'})
console.log(issue.path, issue.location.line) // /price 1
~~~

Use `inspect` on raw strings for duplicate detection and file positions. Parsed objects have already lost duplicate keys. Type declarations ship with the package. JSON reports may include key names and variables. Review them before sharing.

## What to review manually

- Mizan checks structure. Native speakers should review meaning, grammar, number agreement and visual layout.
- ICU mode treats angle brackets as rich text and ignores format styles and the pound sign when comparing arguments. Repeated equivalent selectors are paired in appearance order. The preview shows the first top-level cardinal selector per string and retains nested runtime expressions.
- Plain mode supports common placeholders rather than a full printf or template grammar. Plural objects with only category names, including `one` and `other`, are treated as cardinal groups.
- i18next grouping uses the default underscore separator. English families must have both `_one` and `_other`. Custom separators and legacy numeric suffixes are outside scope.
- ARB mode checks the ICU-style subset of Flutter messages. It ignores descriptive metadata and treats angle brackets as text. The selector count can be implicit for zero, one and two. Run Flutter's own localization generator as well for Dart identifiers, configured escaping and custom formats.
- Supply strict JSON objects with strings, nested objects and lists. Numbers, nulls and metadata in source catalogs should be extracted before checking.

## Development

~~~sh
npm test
npm run check:examples
npm run build:portable
npm run check:public
~~~

The portable build writes the browser lab to `_site/index.html` and a self-contained kit to `portable/`. The optional public check downloads eight pinned JSON and ARB files from GitHub and validates hashes and findings across 12,308 messages. [Method and caveats](docs/field-checks.md) · [Contribution guide](CONTRIBUTING.md) · [MIT license](LICENSE)
