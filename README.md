# ميزان · Mizan i18n

افحص ملفات الترجمة العربية قبل نشر تطبيقك. تعمل الأداة محلياً دون رفع النصوص إلى أي خدمة.

Compare nested English and Arabic JSON catalogs offline with Node.js 20+.
Install once with npm ci. Checks run locally without sending catalogs to a server.

~~~sh
npm ci --ignore-scripts
node cli.js en.json ar.json
node cli.js --json en.json ar.json
node --test
~~~

Try replacing {{name}} in ar.json with {{user}}. The CLI reports a placeholder mismatch at /welcome, including both token lists. Restore the example before committing.

## Library

~~~js
import {audit} from './audit.js'
console.log(audit({save:'Save {id}'}, {save:'حفظ'}))
~~~

Each finding includes a JSON Pointer path and a code. Exit codes are 0 for clean, 1 for findings and 2 for input errors. Run the CLI as a CI step to block releases with unresolved findings.

| Check | Policy |
| --- | --- |
| Catalog structure | Missing, extra, blank and mistyped entries |
| Variables | Match repeated {name}, {{user.id}}, %s, %d, %i, %f and numbered printf tokens, allowing reordering |
| Arabic plurals | English objects containing one and other with only plural keys require zero, one, two, few, many and other |
| Direction | Flag explicit overrides and require strictly paired embeddings and isolates |

## Scope and contributions

Use nested objects with string leaves. Additional plural forms inherit the source other placeholder contract. This strict policy can flag natural Arabic forms that omit the number. Review these manually. In plain mode ICU syntax is not parsed. Arrays and translation quality are outside scope.

To propose a rule, include a minimal English/Arabic pair and a regression test. Run tests from the repository root. MIT licensed.

## Find a missing name inside a plural branch

The demo has six intentional findings. In the English inbox message every variant includes {name}. The Arabic translation keeps it for one and two but drops it for few. A key comparison alone would pass.

~~~sh
node cli.js --icu --html report.html demo.en.json demo.ar.json
~~~

Expect exit 1. Open report.html locally and filter by icu-arguments. The branch ["n","few"] points to the affected variant. Use a new report filename on each run to avoid overwriting existing files.

ICU mode uses the FormatJS parser and the Arabic plural categories provided by Intl.PluralRules. It checks nested select and plural branches, explicit numeric selectors, argument names, types, offsets and rich-text tags. Use audit(source, target, {icu:true}) from JavaScript.

The checker deliberately ignores the pound sign because Arabic may express a count in words. It does not validate format styles. Repeated equivalent selectors are paired in occurrence order. Use plain mode for Mustache or printf placeholders.

## تجربة المثال بالعربية

شغّل الأمر أعلاه وافتح التقرير في متصفحك. ابحث عن inbox لمراجعة رسالة البريد. أضف اسم المرسل إلى صيغة الجمع القليل، وأكمل صيغتي الصفر والجمع الكثير. أعد الفحص باسم ملف تقرير جديد لمقارنة النتائج.
