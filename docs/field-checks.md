# Running Mizan on public catalogs

A developer can reproduce the comparison with `npm ci --ignore-scripts` and `npm run check:public`. The script fetches only the eight JSON and ARB files below, checks the SHA-256 hashes and compares the counts by rule against [the committed results](catalog-results.json). It executes no external project code. Normal tests and the browser lab run offline after installation.

| Source snapshot | Mode | English leaves | Arabic leaves | Errors | Warnings |
| --- | --- | ---: | ---: | ---: | ---: |
| [Ente](https://github.com/ente-io/ente/tree/2f31317d34281f2d78352fc574b5ad1b38714a05/mobile/packages/strings/lib/l10n/arb) | Flutter ARB | 2,319 | 1,382 | 945 | 20 |
| [Immich](https://github.com/immich-app/immich/tree/25b561540c6e9f0c698cce90ebe3ee924af534eb/i18n) | ICU | 2,459 | 2,293 | 173 | 313 |
| [Excalidraw](https://github.com/excalidraw/excalidraw/tree/0d0121807d4ba7ec50b87f70f2cfcb9dc8817a91/packages/excalidraw/locales) | Plain | 671 | 654 | 27 | 2 |
| [Uptime Kuma](https://github.com/louislam/uptime-kuma/tree/43ee942d84296e34a64399821987b7abe77d9356/src/lang) | Plain | 1,684 | 846 | 877 | 32 |

Each entry is a message string, including untranslated text. Top-level ARB metadata keys beginning with @ are excluded. The test reads 7,133 English and 5,175 Arabic messages. These repositories supplied public test data. Their maintainers have no implied relationship to Mizan.

## What the numbers mean

Mizan reports differences under its selected rules. A maintainer should check the application's fallback policy and message dialect before acting on any finding.

* Ente uses [Flutter ARB](https://docs.flutter.dev/ui/internationalization#placeholders-plurals-and-selects). Descriptions and placeholder declarations are independent of the translated message. A valid Arabic dual can express two without printing the count. The ARB mode makes this exception only for the selector variable, leaving other missing arguments visible.
* In the Immich snapshot, 311 warnings come from ICU cardinal cases that fall back to `other`. That fallback may be intentional. This experiment led to a separate warning level for missing grammatical forms. The parser treats angle brackets as rich text, so examples containing literal angle brackets can also need review.
* The Excalidraw comparison uses plain messages. Keys that happen to end in `_one` do not automatically activate i18next grouping. A matching `_other` and explicit i18next mode are required.
* For Uptime Kuma, 870 findings concern keys absent from the Arabic file and seven concern placeholders. A team using English fallback can save a reviewed baseline and concentrate on regressions in future changes.

## Reproduce a single comparison

Download the English and Arabic files from any linked revision, rename them to `en.json` and `ar.json` in a separate folder, and run the corresponding command from your checkout.

~~~sh
node cli.js --format arb --html ente.html /path/to/en.json /path/to/ar.json
node cli.js --format icu --html immich.html /path/to/en.json /path/to/ar.json
node cli.js --format plain --html other.html /path/to/en.json /path/to/ar.json
~~~

An exit status of 1 is expected for these snapshots. To inspect all underlying counts after a rule change, run `node scripts/public-catalogs.mjs --print`. Review the differences before updating the fixture.
