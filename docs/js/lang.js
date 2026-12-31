// The language of the app itself: menus, buttons and messages. The words on the list never change.
// English text is the key. Every key needs an Arabic line here, which "npm test" checks.
export const AR = {
  // Shared
  English: 'الإنجليزية', Arabic: 'العربية', Home: 'الرئيسية', Words: 'الكلمات', Undo: 'تراجع', Cancel: 'إلغاء', Done: 'تم', Save: 'حفظ', Delete: 'حذف', Close: 'إغلاق', Tricky: 'الصعبة', Mastered: 'المتقنة', Marked: 'المميّزة', All: 'الكل',
  'What to practice': 'ماذا تراجع', 'App language': 'لغة التطبيق',
  // Home
  Flashcards: 'البطاقات', '{n} a round': '{n} في الجولة', 'Show first': 'تظهر أولًا', Start: 'ابدأ', 'Match up': 'مطابقة', 'Type it': 'كتابة',
  'No words yet': 'لا توجد كلمات بعد', 'Every word you add becomes a card. Your latest one will show here.': 'كل كلمة تضيفها تصبح بطاقة، وستظهر أحدث بطاقة هنا.', 'Add your first word': 'أضف كلمتك الأولى',
  'No marked words yet': 'لا توجد كلمات مميّزة بعد', 'No tricky words yet': 'لا توجد كلمات صعبة بعد', 'No words in this subset yet': 'لا توجد كلمات في هذه المجموعة بعد',
  'Works offline': 'دون إنترنت', 'Needs internet': 'يحتاج إلى إنترنت',
  // Words
  Search: 'بحث', 'Search {words}': 'ابحث في {words}', 'Clear search': 'مسح البحث', 'Add word': 'إضافة الكلمة', 'Bulk Add': 'إضافة عدة كلمات', Backup: 'نسخ احتياطي',
  'Hide a language': 'إخفاء لغة', 'Show both': 'إظهار اللغتين', 'Hide Arabic': 'إخفاء العربية', 'Hide English': 'إخفاء الإنجليزية', 'Show the English': 'إظهار الإنجليزية', 'Show the Arabic': 'إظهار العربية',
  'Show the card': 'عرض البطاقة', 'Mark for more practice': 'تمييز الكلمة لمراجعتها أكثر', Incomplete: 'ناقصة', 'Incomplete words': 'الكلمات الناقصة',
  '{word} is already on your list': '{word} موجودة في قائمتك', '{en} with {ar}': '{en} مع {ar}', 'Add anyway': 'أضفها على أي حال', 'Add to {name}': 'أضفها إلى {name}', 'Added to {name}': 'أضيفت إلى {name}',
  'Saved to Incomplete': 'حُفظت مع الكلمات الناقصة', 'Moved to Incomplete': 'نُقلت إلى الكلمات الناقصة',
  'Your words will show here.': 'ستظهر كلماتك هنا.', 'No words match your search.': 'لا توجد كلمات تطابق بحثك.',
  'No marked words yet. Tap the red diamond on a word to mark it for more practice.': 'لا توجد كلمات مميّزة بعد. اضغط المعيّن الأحمر بجانب الكلمة لتمييزها.',
  'No tricky words yet. Words you keep missing will show here.': 'لا توجد كلمات صعبة بعد. ستظهر هنا الكلمات التي تخطئ فيها كثيرًا.',
  'No words here yet. Tap Choose words to fill it from your list.': 'لا توجد كلمات هنا بعد. اضغط «اختيار الكلمات» لإضافتها من قائمتك.',
  'Add the English': 'أضف الإنجليزية', 'Add the Arabic': 'أضف العربية', 'Add English': 'أضف الإنجليزية', 'Add Arabic': 'أضف العربية',
  'Kept as it was. To remove a word, tap Delete.': 'بقيت الكلمة كما كانت. لإزالتها اضغط «حذف».', 'Deleted {word}': 'حُذفت {word}', 'Tap to flip, swipe for the next word': 'اضغط لقلب البطاقة، واسحب للكلمة التالية',
  'That pair is already on your list': 'هاتان الكلمتان موجودتان في قائمتك', 'Complete, and moved to your words': 'اكتملت، ونُقلت إلى كلماتك',
  'These stay out of flashcards and games until both sides are filled in.': 'لن تظهر هذه الكلمات في البطاقات والألعاب حتى تكتمل اللغتان.',
  // Mastered
  'No mastered words yet': 'لا توجد كلمات متقنة بعد', 'No mastered words yet. Get a word right 5 times in a row, over 3 different days.': 'لا توجد كلمات متقنة بعد. أجب عن الكلمة إجابة صحيحة ٥ مرات متتالية، في ٣ أيام مختلفة.',
  '1 mastered word is ready to unmark': 'كلمة متقنة لم تعد تحتاج إلى نجمة', '{n} mastered words are ready to unmark': 'كلمات متقنة لم تعد تحتاج إلى نجمة: {n}', 'Mastered. Tap to take the star off': 'متقنة. اضغط لإزالة النجمة',
  'Unmark it': 'إزالة النجمة', 'Unmark both': 'إزالة النجمتين', 'Unmark all': 'إزالة النجوم', 'Star taken off': 'أُزيلت النجمة', 'Stars taken off': 'أُزيلت النجوم', 'Keep the star': 'إبقاء النجمة', 'Keep the stars': 'إبقاء النجوم',
  'You mastered {word}': 'أتقنت {word}', 'You mastered {n} marked words': 'أتقنت كلمات مميّزة: {n}', 'It’s still marked for more practice.': 'ما زالت مميّزة لتراجعها أكثر.', 'They’re still marked for more practice.': 'ما زالت مميّزة لتراجعها أكثر.',
  // Subsets
  New: 'جديدة', 'New subset': 'مجموعة جديدة', 'Rename subset': 'إعادة تسمية المجموعة', Name: 'الاسم', 'Create, then choose words': 'إنشاء، ثم اختيار الكلمات', Create: 'إنشاء', 'You already have that subset': 'لديك مجموعة بهذا الاسم',
  Egyptian: 'مصري', Sudanese: 'سوداني', Jordanian: 'أردني', Slang: 'عامية', Travel: 'سفر', Formal: 'فصحى', Subsets: 'المجموعات',
  'New words go in {name}': 'تُضاف الكلمات الجديدة إلى {name}', 'Choose words': 'اختيار الكلمات', 'Words with {flag} are already ticked': 'اختيرت الكلمات التي فيها {flag} مسبقًا',
  '{n} chosen': 'المختارة: {n}', Rename: 'إعادة تسمية', 'Delete this subset?': 'حذف هذه المجموعة؟', 'Its words stay on your list.': 'ستبقى كلماتها في قائمتك.', 'Delete subset': 'حذف المجموعة',
  // Bulk Add
  'Go to English': 'إلى الإنجليزية', 'Go to Arabic': 'إلى العربية', 'Already on your list, so it will be skipped': 'موجودة في قائمتك، لذا لن تُضاف', 'Already on your list, so it will just join {name}': 'موجودة في قائمتك، لذا ستنضم إلى {name} فقط',
  'No Arabic yet, so it will go to Incomplete': 'تنقصها العربية، لذا ستُحفظ مع الناقصة', 'No English yet, so it will go to Incomplete': 'تنقصها الإنجليزية، لذا ستُحفظ مع الناقصة',
  '{n} complete': 'مكتملة: {n}', '{n} incomplete': 'ناقصة: {n}', '{n} skipped': 'متروكة: {n}', '{n} added': 'مضافة: {n}', '{n} joining': 'منضمة: {n}', '{n} joined': 'انضمت: {n}',
  'Fill one side all the way down, then the other.': 'املأ إحدى اللغتين حتى النهاية، ثم الأخرى.', 'Add words': 'إضافة الكلمات', 'Add {words}': 'إضافة {words}',
  'Leave Bulk Add?': 'هل تريد الخروج؟', 'What you typed is not on your list yet.': 'ما كتبته لم يُضف إلى قائمتك بعد.', 'Keep typing': 'متابعة الكتابة', 'Throw it away': 'تجاهل ما كتبته',
  // Rounds
  'Leave the round': 'الخروج من الجولة', '{n} of {total}': '{n} من {total}', 'of {total}': 'من {total}', 'Round finished': 'انتهت الجولة', 'You got every one.': 'أجبت عنها كلها.',
  'You got {got}. Here is 1 to go over again.': 'الإجابات الصحيحة: {got}، وهذه كلمة لتراجعها مرة أخرى.', 'You got {got}. Here are {n} to go over again.': 'الإجابات الصحيحة: {got}، وهذه كلمات لتراجعها مرة أخرى.',
  'Practice this 1': 'راجع هذه الكلمة', 'Practice these {n}': 'راجع هذه الكلمات', 'Start another round': 'ابدأ جولة أخرى', 'Back to Home': 'العودة إلى الرئيسية',
  'Swipe left for still learning, right for got it': 'اسحب يمينًا إن كنت ما زلت تتعلمها، ويسارًا إن كنت تعرفها', 'Tap the card to flip it': 'اضغط البطاقة لقلبها', 'Still learning': 'ما زلت أتعلمها', 'Got it': 'أعرفها', 'Flip card': 'اقلب البطاقة',
  'Tricky: missed {n} of the last {total} times': 'صعبة: أخطأت {n} من آخر {total} مرات',
  'Board {n} of {total}': 'اللوحة {n} من {total}', 'Tap a card, then its match': 'اضغط بطاقة، ثم البطاقة المطابقة لها', 'Now tap the red card that matches': 'اضغط الآن البطاقة الحمراء المطابقة', 'Now tap the brown card that matches': 'اضغط الآن البطاقة البنية المطابقة',
  "That's a pair": 'أحسنت، متطابقتان', 'Not a pair, try again': 'غير متطابقتين، حاول مرة أخرى', 'Time {time}': 'الوقت {time}', '. A new best, down from {time}.': '. أفضل وقت جديد، وكان {time}.', '. That’s your first best time.': '. هذا أول وقت مسجّل لك.', '. Your best is {time}.': '. أفضل وقت لك {time}.',
  Switch: 'تبديل', 'Type it in English': 'اكتبها بالإنجليزية', 'Type it in Arabic': 'اكتبها بالعربية', 'Show answer': 'إظهار الإجابة', Check: 'تحقق', Correct: 'صحيح', 'Correct, but check the spelling': 'صحيح، لكن انتبه إلى الإملاء', Spelling: 'الإملاء', 'Correct answer': 'الإجابة الصحيحة', 'Next word': 'الكلمة التالية', Finish: 'إنهاء',
  // Backup
  'Your words live only on this iPhone': 'كلماتك محفوظة على هذا الآيفون فقط', 'Save a copy now and then, so you can get them back if iOS ever clears them.': 'احفظ نسخة من حين إلى آخر لتستعيد كلماتك إن مُسحت من الجهاز.',
  'Marked words': 'الكلمات المميّزة', 'Last backup': 'آخر نسخة', Never: 'لا يوجد', 'Save a backup': 'حفظ نسخة احتياطية', 'Restore from a backup': 'استعادة من نسخة احتياطية', 'That file isn’t a kalaaMi backup': 'هذا الملف ليس نسخة احتياطية من kalaaMi', 'That backup has no words in it': 'لا توجد كلمات في هذه النسخة',
  'It has {words}, saved on {day}.': 'فيها {words}، وحُفظت في {day}.', 'It has {words}.': 'فيها {words}.', 'Your list has {words} now.': 'في قائمتك الآن {words}.', 'Your list has no words now.': 'قائمتك فارغة الآن.',
  'Restore this backup?': 'استعادة هذه النسخة؟', 'Add only the missing words': 'إضافة الكلمات غير الموجودة فقط', 'Replace my whole list': 'استبدال قائمتي كلها', 'Restore my words': 'استعادة كلماتي', 'Every word in it is already on your list': 'كل كلماتها موجودة في قائمتك', '{words} added': 'أُضيفت {words}', '{words} restored': 'استُعيدت {words}',
  // Problems
  'Couldn’t save that. Close kalaaMi, open it again and check your last change.': 'تعذّر الحفظ. أغلق kalaaMi ثم افتحه من جديد وتحقق من آخر تغيير.',
  'kalaaMi couldn’t open your words. Nothing was changed. Close the app and open it again.': 'تعذّر على kalaaMi فتح كلماتك. لم يتغيّر شيء. أغلق التطبيق وافتحه من جديد.',
};

export let ui = 'en';
export function setLang(code) {
  ui = code === 'ar' ? 'ar' : 'en';
  const root = document.documentElement;
  root.lang = ui;
  root.dir = ui === 'ar' ? 'rtl' : 'ltr';
  root.classList.toggle('rtl', ui === 'ar');
}

/** Numbers in the app's language: 24 or ٢٤. */
export const num = n => (ui === 'ar' ? String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]) : String(n));

/** Text in the app's language, with {names} filled in. */
export const t = (text, vars = {}) => (ui === 'ar' ? AR[text] ?? text : text).replace(/\{(\w+)\}/g, (all, k) => (k in vars ? num(vars[k]) : all));

/** "1 word", "24 words", in either language. Arabic has a form for one, for two, for 3 to 10, and for more. */
export function wordCount(n) {
  if (ui !== 'ar') return `${n} ${n === 1 ? 'word' : 'words'}`;
  if (n === 1) return 'كلمة واحدة';
  if (n === 2) return 'كلمتان';
  return `${num(n)} ${n % 100 >= 3 && n % 100 <= 10 ? 'كلمات' : 'كلمة'}`;
}

/** A word inside a sentence, kept apart so mixed directions stay in order. */
export const quoted = s => (ui === 'ar' ? `«\u2068${s}\u2069»` : `“${s}”`);
export const apart = s => (ui === 'ar' ? `\u2068${s}\u2069` : s);

export const day = d => new Date(d).toLocaleDateString(ui === 'ar' ? 'ar-EG-u-nu-arab' : 'en-US', { month: 'short', day: 'numeric', ...(new Date(d).getFullYear() !== new Date().getFullYear() && { year: 'numeric' }) });
