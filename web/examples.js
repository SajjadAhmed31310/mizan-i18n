import en from '../demo.en.json' with { type: 'json' }
import ar from '../demo.ar.json' with { type: 'json' }

export const examples = {
  arb: {
    en: {
      '@@locale': 'en',
      photos: '{n, plural, one{{n} photo by {name}} other{{n} photos by {name}}}',
      '@photos': { placeholders: { n: { type: 'int' }, name: { type: 'String' } } }
    },
    ar: {
      '@@locale': 'ar_IQ',
      photos: '{n, plural, one{صورة من {name}} two{صورتان} other{{n} صورة من {name}}}',
      '@photos': { placeholders: { n: { type: 'String' } } }
    },
    fixed: {
      '@@locale': 'ar_IQ',
      photos: '{n, plural, zero{لا صور من {name}} one{صورة من {name}} two{صورتان من {name}} few{{n} صور من {name}} many{{n} صورة من {name}} other{{n} صورة من {name}}}',
      '@photos': { placeholders: { n: { type: 'int' } } }
    }
  },
  icu: {
    en, ar,
    fixed: {
      inbox: '{n, plural, zero {لا رسائل من {name}} one {رسالة من {name}} two {رسالتان من {name}} few {# رسائل من {name}} many {# رسالة من {name}} other {# رسالة من {name}}}',
      profile: '{role, select, admin {مدير} other {عضو}}',
      delivery: 'التوصيل {day, date, short}',
      total: 'المجموع {price, number}'
    }
  },
  i18next: {
    en: {
      greeting: 'Hi, {{name}}',
      cart_one: '{{count}} item',
      cart_other: '{{count}} items'
    },
    ar: {
      greeting: 'أهلاً {{user}}',
      cart_one: 'عنصر واحد',
      cart_two: 'عنصران',
      cart_other: '{{count}} عنصر'
    },
    fixed: {
      greeting: 'أهلاً {{name}}',
      cart_zero: 'السلة فارغة',
      cart_one: 'عنصر واحد',
      cart_two: 'عنصران',
      cart_few: '{{count}} عناصر',
      cart_many: '{{count}} عنصرًا',
      cart_other: '{{count}} عنصر'
    }
  },
  plain: {
    en: { profile: { name: 'Hi, {name}', save: 'Save' }, progress: '%d of %d files', back: 'Back' },
    ar: { profile: { name: 'مرحباً {user}', save: '' }, progress: '%d ملف' },
    fixed: { profile: { name: 'مرحباً {name}', save: 'حفظ' }, progress: '%d من %d ملف', back: 'عودة' }
  }
}
