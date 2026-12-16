# Contributing to Mizan

A small pair of strings is often enough to reproduce a localization problem. Reports in English or Arabic are welcome.

يمكنك كتابة البلاغ بالعربية. أرفق أصغر مثال يوضح المشكلة، والتنسيق المختار، والنتيجة التي تتوقعها. استخدم بيانات تجريبية بدل ملفات العملاء.

## Test a change

1. Use Node 22 or 24 with full ICU support. Install with `npm ci --ignore-scripts`.
2. Add a regression test in `test/`. Show both a genuine mismatch and a nearby valid Arabic translation.
3. Run `npm test`, `npm run check:examples` and `npm run build`. Open `_site/index.html` directly to check both languages.
4. If you changed a rule, run `npm run check:public` with network access and explain any changes to [the comparison](docs/field-checks.md).
5. Keep generated files, private catalogs and local reports out of the pull request. Describe the expected behavior and any dialect assumptions.

## Review checklist

- Does the finding point to the right file and branch, even after an escaped character?
- Should the rule fail a build or simply ask for review?
- Does a natural singular or dual translation pass?
- Are the label and guidance available in both languages?
- Can the CLI and browser reproduce the same finding?
