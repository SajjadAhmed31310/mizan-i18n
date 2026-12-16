// [English title, English guidance, Arabic title, Arabic guidance]
const copy = {
  'arb-locale': ['Unexpected ARB locale', 'Check the language in @@locale against the file role.', 'لغة ملف ARB غير متوقّعة', 'راجع لغة الملف في الحقل @@locale.'],
  'arb-type': ['ARB parameter type changed', 'Match the placeholder type declared in the source metadata.', 'اختلاف نوع متغيّر ARB', 'طابق نوع المتغيّر مع تعريفه في الملف الأصلي.'],
  'arb-orphan': ['Metadata without a message', 'Check that the @key entry has a matching message.', 'وصف دون رسالة', 'تحقق من وجود رسالة تطابق مفتاح الوصف.'],
  'duplicate-key': ['Duplicate key', 'Keep a single value. JSON readers usually keep only the last definition.', 'مفتاح مكرّر', 'احتفظ بتعريف واحد. تقرأ معظم الأدوات القيمة الأخيرة فقط.'],
  missing: ['Missing translation', 'Add the missing key at the indicated parent.', 'ترجمة ناقصة', 'أضف المفتاح الناقص داخل المجموعة المشار إليها.'],
  extra: ['Extra key', 'Check if the key is still used before removing it.', 'مفتاح إضافي', 'تحقق من استعمال المفتاح قبل حذفه.'],
  'expected-string': ['Expected text', 'Replace this value with a translated string.', 'القيمة ليست نصاً', 'استبدل هذه القيمة بنص مترجم.'],
  'expected-object': ['Expected a group', 'Match the nested keys in the source.', 'مجموعة ناقصة', 'طابق البنية المتداخلة مع الملف الأصلي.'],
  'expected-array': ['Expected a list', 'Use a JSON array with the same item order as the source.', 'قائمة ناقصة', 'استخدم مصفوفة بنفس ترتيب العناصر في الأصل.'],
  empty: ['Blank translation', 'Replace whitespace with a translation.', 'ترجمة فارغة', 'أضف الترجمة مكان الفراغ.'],
  placeholder: ['Placeholder mismatch', 'Match variable names and repetitions. Keep unnumbered printf arguments in order.', 'اختلاف في المتغيّرات', 'طابق أسماء المتغيّرات وعددها، وحافظ على ترتيب معاملات printf غير المرقّمة.'],
  'bidi-pair': ['Unpaired direction mark', 'Review the marked control and close isolates and embeddings in reverse order.', 'علامة اتجاه غير متوازنة', 'راجع علامة الاتجاه وأغلق أزواج العزل والتضمين بترتيب عكسي.'],
  'bidi-override': ['Direction override', 'Check whether directional isolation would express the intended layout.', 'فرض اتجاه النص', 'تحقق من إمكان استخدام العزل لتنسيق النص ثنائي الاتجاه.'],
  'missing-plural': ['Missing plural form', 'Add the Arabic form for this count and check its variables.', 'صيغة عدد ناقصة', 'أضف الصيغة العربية لهذا العدد وتحقق من متغيّراتها.'],
  'icu-syntax': ['Invalid ICU message', 'Check braces, quotes and the required other branch near this position.', 'صياغة ICU غير صحيحة', 'راجع الأقواس والاقتباس ووجود فرع other في هذا الموضع.'],
  'icu-arguments': ['ICU argument mismatch', 'Restore the variable name, type, or tag used in the corresponding source branch.', 'اختلاف في معاملات ICU', 'طابق اسم المتغيّر أو نوعه أو الوسم مع الفرع المقابل في الأصل.'],
  'icu-plural-fallback': ['Plural falls back to other', 'ICU can display other here. Check whether the wording fits the Arabic count.', 'استخدام الصيغة البديلة', 'ستظهر صيغة other. تحقق من ملاءمة العبارة لهذا العدد بالعربية.'],
  'icu-missing-case': ['Missing ICU case', 'Restore the exact number or named select branch.', 'فرع ICU ناقص', 'أعد فرع العدد المحدد أو الخيار المسمّى.'],
  'icu-extra-case': ['Additional ICU case', 'Check this selector against values the application can pass.', 'فرع ICU إضافي', 'قارن هذا الفرع بالقيم التي يستطيع التطبيق تمريرها.']
}

export function guidance(code, language = 'en') {
  const labels = copy[code] ?? [code, '', code, '']
  return language === 'ar' ? labels.slice(2) : labels.slice(0, 2)
}
