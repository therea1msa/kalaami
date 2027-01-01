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
  'Marked words': 'الكلمات المميّزة', 'Last backup': 'آخر نسخة', Never: 'لا يوجد', 'Save a backup': 'حفظ نسخة احتياطية', 'Restore from a backup': 'استعادة من نسخة احتياطية', 'That file isn’t a kalaaMayn backup': 'هذا الملف ليس نسخة احتياطية من kalaaMayn', 'That backup has no words in it': 'لا توجد كلمات في هذه النسخة',
  'It has {words}, saved on {day}.': 'فيها {words}، وحُفظت في {day}.', 'It has {words}.': 'فيها {words}.', 'Your list has {words} now.': 'في قائمتك الآن {words}.', 'Your list has no words now.': 'قائمتك فارغة الآن.',
  'Restore this backup?': 'استعادة هذه النسخة؟', 'Add only the missing words': 'إضافة الكلمات غير الموجودة فقط', 'Replace my whole list': 'استبدال قائمتي كلها', 'Restore my words': 'استعادة كلماتي', 'Every word in it is already on your list': 'كل كلماتها موجودة في قائمتك', '{words} added': 'أُضيفت {words}', '{words} restored': 'استُعيدت {words}',
  // Problems
  'Couldn’t save that. Close kalaaMayn, open it again and check your last change.': 'تعذّر الحفظ. أغلق kalaaMayn ثم افتحه من جديد وتحقق من آخر تغيير.',
  'kalaaMayn couldn’t open your words. Nothing was changed. Close the app and open it again.': 'تعذّر على kalaaMayn فتح كلماتك. لم يتغيّر شيء. أغلق التطبيق وافتحه من جديد.',
  // Calligraphy
  Calligraphy: 'الخط العربي', 'Everyday life': 'من الحياة اليومية', 'From the Quran': 'من القرآن', '{n} letters': '{n} أحرف', '{n} letters in all': '{n} حرفًا',
  'A new piece every day, 7 a week': 'لوحة جديدة كل يوم، وسبع كل أسبوع', 'Today’s piece': 'لوحة اليوم', 'This week': 'هذا الأسبوع', 'Pieces you’ve read': 'لوحات قرأتها', Read: 'قُرئت',
  'Needs internet the first time': 'تحتاج إلى الإنترنت في المرة الأولى', 'Calligraphy needs the internet once, to save its pieces. After that it works offline.': 'تحتاج اللوحات إلى الإنترنت مرة واحدة لحفظها، ثم تعمل دون اتصال.',
  'That’s a mark, not a letter': 'هذه علامة وليست حرفًا', 'The small shapes show vowels, point out which letter is which, or fill the space. You don’t read them as letters.': 'الأشكال الصغيرة تبيّن الحركات، أو تميّز الحروف، أو تملأ الفراغ. لا تُقرأ كحروف.',
  'Can you read it?': 'هل تستطيع قراءتها؟', 'Take your time with the whole piece.': 'تأمّل اللوحة كاملة على مهل.', 'Small marks': 'العلامات الصغيرة', 'Read it letter by letter': 'اقرأها حرفًا حرفًا', 'Carry on reading': 'تابع القراءة', 'I can read it': 'أستطيع قراءتها',
  'Which letter is lit?': 'ما الحرف المضيء؟', 'Read right to left, one letter at a time.': 'اقرأ من اليمين إلى اليسار، حرفًا بعد حرف.', 'Tap the next letter': 'المس الحرف التالي', 'Find it in the piece.': 'ابحث عنه في اللوحة.', 'Show me': 'أرني',
  'You read it all': 'قرأتها كلها', 'Letters to look at again: {n}': 'حروف تحتاج إلى مراجعة: {n}', 'Part of {name} {n}:{m}': 'جزء من سورة {name} {n}:{m}', '{name} {n}:{m}': 'سورة {name} {n}:{m}', Text: 'النص', Translation: 'الترجمة', Artwork: 'اللوحة', 'public domain': 'ملكية عامة', 'Read it again': 'اقرأها مرة أخرى',
  // Level up
  Add: 'أضف',
  'Level up': 'ارتقِ', 'One word across dialects and settings': 'كلمة واحدة بمختلف اللهجات والسياقات', Levantine: 'شامي', Gulf: 'خليجي', Standard: 'فصيح', News: 'الأخبار', Official: 'رسمي',
  'In the dialects': 'في اللهجات', 'In formal settings': 'في السياقات الرسمية', 'Practice these': 'تدرّب عليها', 'How is it said in {place} Arabic?': 'كيف تُقال بال{place}؟',
  'How is it said in standard Arabic?': 'كيف تُقال بالفصحى؟', 'How does the news say it?': 'كيف تقولها الأخبار؟', 'How is it said officially?': 'كيف تُقال رسميًا؟', 'This is how it’s said in {place} Arabic.': 'هكذا تُقال بال{place}.',
  'Match each word to its place': 'طابق كل كلمة مع مكانها', Next: 'التالي', 'You know every word in this set.': 'تعرف كل كلمات هذه المجموعة.', 'You know {n} of the {total} words you can be asked here.': 'تعرف {n} من {total} كلمات في هذه المجموعة.',
  'Another set': 'مجموعة أخرى', 'Practice again': 'تدرّب مرة أخرى', '{n} added to your words': 'أُضيفت إلى كلماتك: {n}',
  'You’re offline': 'لا يوجد اتصال بالإنترنت', 'New words need the internet.': 'الكلمات الجديدة تحتاج إلى الإنترنت.', 'Your other games still work.': 'ألعابك الأخرى ما زالت تعمل.', 'Saved on your phone: {list}.': 'المحفوظة على هاتفك: {list}.', 'The {n} sets you’ve opened are saved on your phone.': 'المجموعات التي فتحتها محفوظة على هاتفك، وعددها {n}.', 'Play the saved ones': 'العب بالمحفوظة',
  // Word patterns
  Patterns: 'الأوزان', 'Word patterns': 'أوزان الكلمات', 'Couldn’t open word patterns. Check your connection and try again.': 'تعذّر فتح أوزان الكلمات. تحقق من الاتصال وحاول مرة أخرى.', Back: 'رجوع', Continue: 'متابعة',
  'Learn the patterns': 'تعلّم الأوزان', '{n} of {total} learned': 'تعلّمت {n} من {total}', '{n} to review': 'للمراجعة: {n}', 
  People: 'الأشخاص', Places: 'الأماكن', Things: 'الأشياء', Actions: 'الأفعال', Ideas: 'المعاني',
  'Who does it': 'من يقوم بالفعل', 'Where it happens': 'أين يحدث', 'What is made or used': 'ما يُصنع أو يُستعمل', 'What is being done': 'ما يحدث', 'The name of the action or quality': 'اسم الفعل أو الصفة',
  'The root is {letters}, {meaning}.': 'الجذر هو {letters}، ومعناه {meaning}.', 
  '{how} It often means {meaning}.': '{how} ومعناه غالبًا: {meaning}.', 'It’s built like {pattern}, but its meaning has moved.': 'هي على وزن {pattern}، لكن معناها تغيّر.', 
  'Which word means {word}?': 'أي كلمة تعني {word}؟',
  'That’s it': 'أحسنت', 'Not quite': 'ليس تمامًا', 
  'One tree shows how Arabic builds its words.': 'شجرة واحدة تبيّن كيف تُبنى الكلمات العربية.', 'Learned': 'تعلّمته', 'Work it out': 'استنتج المعنى', '5 words a round. Solve each one, and it goes on a tree.': 'خمس كلمات في كل جولة. كل كلمة تحلّها تُضاف إلى شجرتها.', 'One root': 'جذر واحد', 'Mixed roots': 'جذور متنوعة', '{letters}, {meaning}': '{letters}، {meaning}',
  'From the {n} roots you’ve learned': 'الجذور التي تعلّمتها: {n}', 'Learn {total} roots to open it. {n} so far.': 'تعلّم {total} جذور لفتحها. تعلّمت حتى الآن: {n}.', 'Learn 1 more root to open Mixed roots': 'تعلّم جذرًا واحدًا آخر لفتح الجذور المتنوعة', 'Learn {n} more roots to open Mixed roots': 'جذور متبقية لفتح الجذور المتنوعة: {n}', '1 word is back to try again: {a}': 'عادت كلمة لتحاول مرة أخرى: {a}',
  '{n} words are back to try again: {a}, {b}': 'كلمات عادت لتحاول مرة أخرى ({n}): {a}، {b}', 'Your trees': 'أشجارك', 'More roots': 'جذور أخرى', 'Pick a root': 'اختر جذرًا', 'Practice these words': 'تدرّب على هذه الكلمات', 'Solve the rare words': 'حلّ الكلمات النادرة', 'Solve {n} words': 'حلّ {n} كلمات', 'You’ve learned this root': 'تعلّمت هذا الجذر', 'Only rare words are left.': 'بقيت الكلمات النادرة فقط.',
  'A new tree': 'شجرة جديدة', 'Solve its words, and each one goes on a branch.': 'حلّ كلماتها، وكل كلمة تُضاف إلى غصن.', 'You already know 1 of these': 'تعرف واحدة منها بالفعل', 'You already know {n} of these': 'كلمات تعرفها منها بالفعل: {n}', 'What’s in your words starts on the tree.': 'كلماتك المحفوظة تبدأ على الشجرة.', '{n} of {total} on the tree': 'على الشجرة {n} من {total}', 'From your words': 'من كلماتك',
  '1 more to solve. It stays hidden, so nothing is given away.': 'بقيت كلمة واحدة. تبقى مخفية حتى تحلّها.', '{n} more to solve. They stay hidden, so nothing is given away.': 'كلمات متبقية: {n}. تبقى مخفية حتى تحلّها.', 'All {n} patterns': 'الأوزان كلها: {n}', 'You’ve learned {n}. Tap a branch to see its patterns.': 'تعلّمت منها {n}. اضغط غصنًا لترى أوزانه.', 'Learn them step by step': 'تعلّمها خطوة بخطوة',
  'Word {n} of {total}': 'الكلمة {n} من {total}', 'This one is back': 'عادت هذه الكلمة', 'Put it on the tree': 'أضفها إلى الشجرة', 'On the tree': 'على الشجرة', 'It’s your first word from this root.': 'هذه أول كلمة لك من هذا الجذر.', '{n} of {total} on this tree.': 'على هذه الشجرة {n} من {total}.', 'You’ll see it again on {day}.': 'ستراها مرة أخرى يوم {day}.',
  'You’ll see it again on {day}': 'ستراها مرة أخرى يوم {day}', 'Root': 'الجذر', 'Pattern': 'الوزن', 'Meaning': 'المعنى', '1. Find the root': '١. ابحث عن الجذر', 'What’s the root? Tap its three letters.': 'ما الجذر؟ المس حروفه الثلاثة.', 'Tap the three main letters.': 'المس الحروف الأصلية الثلاثة.', 'Not that one': 'ليس هذا الحرف',
  '{letter} was added. Look for the letters it was added to.': '{letter} حرف زائد. ابحث عن الحروف الأصلية.', 'That’s the root': 'هذا هو الجذر', '{letters} means {meaning}.': '{letters} معناه {meaning}.', '{letter} is left over. It was added to the root, so it’s your next clue.': 'بقي {letter}. هو زائد على الجذر، وهو دليلك التالي.',
  'The gold letters are left over. They were added to the root, so they’re your next clue.': 'بقيت الحروف الذهبية. هي زائدة على الجذر، وهي دليلك التالي.', '2. Spot the pattern': '٢. اعرف الوزن', 'These words start with {piece} too. What does it make?': 'هاتان الكلمتان تبدآن بـ {piece} أيضًا. على ماذا يدل ذلك؟', 'These words are built the same way. What does it make?': 'هاتان الكلمتان على الوزن نفسه. على ماذا يدل؟',
  'Not this one': 'ليس هذا', 'Look at {a}, {a2}, and {b}, {b2}. What do they have in common?': 'انظر إلى {a}، أي {a2}، و{b}، أي {b2}. ما الذي يجمعهما؟', '3. Put them together': '٣. اجمع الدليلين', '{a} + {b}. What could it be?': '{a} + {b}. ما معنى الكلمة؟', 'Close, but look again': 'اقتربت، انظر مرة أخرى', 'That would be {word}. Your clue says: {clue}.': 'هذا معنى {word}. دليلك يقول: {clue}.',
  'That would be {word}. Look at both clues again.': 'هذا معنى {word}. انظر إلى الدليلين مرة أخرى.', 'You worked it out': 'استنتجت المعنى', '{word} means {meaning}.': '{word} تعني {meaning}.', 'Root: {root}. You need: {clue}.': 'الجذر: {root}. المطلوب: {clue}.', 'Root: {root}.': 'الجذر: {root}.', 'Pieces': 'القطع', 'Tap a piece, then tap where it goes.': 'المس قطعة، ثم المس مكانها.',
  'It takes 2 pieces. Tap one, then tap where it goes.': 'تحتاج إلى قطعتين. المس قطعة، ثم المس مكانها.', 'Place {n}': 'المكان {n}', 'That makes {word}': 'هذه كلمة {word}', 'Not a word we know': 'ليست كلمة نعرفها', 'It’s {word}. {clue} Try another piece.': 'هي {word}. {clue} جرّب قطعة أخرى.', 'That pattern makes: {clue}.': 'هذا الوزن يدل على: {clue}.',
  'Try another piece, or another place.': 'جرّب قطعة أخرى، أو مكانًا آخر.', 'You made it': 'كوّنت الكلمة', 'Which root makes {word}?': 'أي جذر يكوّن {word}؟', 'This pattern makes: {clue}.': 'هذا الوزن يدل على: {clue}.', 'Roots': 'الجذور', '{letters} means {meaning}. Which root fits {word}?': '{letters} معناه {meaning}. أي جذر يناسب {word}؟',
  '{letters} means {meaning}, so {word} is {english}.': '{letters} معناه {meaning}، إذن {word} تعني {english}.', 'The same pattern with other roots:': 'الوزن نفسه مع جذور أخرى:', '{word} means {meaning}. Try another.': '{word} تعني {meaning}. جرّب كلمة أخرى.', 'You’ve learned {n} roots, so Mixed roots is open now.': 'تعلّمت {n} جذور، ففُتحت الجذور المتنوعة.',
  'You solved {n}. One will come back.': 'حللت {n}. ستعود كلمة واحدة.', 'You solved {n}. The others will come back.': 'حللت {n}. ستعود البقية.', 'You solved every word.': 'حللت كل الكلمات.', 'New tree: {root}': 'شجرة جديدة: {root}', '{root}: now {words}': '{root}: {words} الآن', '{root}: you still know it': '{root}: ما زلت تعرفها', 'You’ve learned {letters}': 'تعلّمت {letters}', '{n} more words': '{n} كلمات أخرى',
  'The gold letters were added to {letters}.': 'الحروف الذهبية زائدة على {letters}.', 'Just the root letters, {letters}, with vowels of its own.': 'حروف الجذر {letters} وحدها، بحركات خاصة بها.',
  'Quick game': 'لعبة سريعة', '{a} or {b}?': '{a} أم {b}؟', 'Tap a word, then its branch.': 'اضغط كلمة، ثم غصنها.', 'Match the action to its name': 'طابق الفعل بمصدره', 'Like {a} and {b}.': 'مثل {a} و{b}.', 'Well done': 'أحسنت',
  'Your tree': 'شجرتك', 'Tree complete': 'اكتملت الشجرة', 'Only rare words are left': 'بقيت الكلمات النادرة فقط', '{words} from three letters. Tap a branch to see its words.': '{words} من ثلاثة حروف. اضغط غصنًا لترى كلماته.', 'Tap a branch to see its words.': 'اضغط غصنًا لترى كلماته.',
  'Pick another root': 'اختر جذرًا آخر', 
  'Tap a word to see how it’s built.': 'اضغط كلمة لترى كيف بُنيت.', 'Back to your tree': 'العودة إلى الشجرة',
  'The same pattern in other roots': 'الوزن نفسه في جذور أخرى', 'Add to my words': 'أضفها إلى كلماتي', 'Already in your words': 'موجودة في كلماتك', 'Added to your words': 'أُضيفت إلى كلماتك',
  
  'Pattern tree': 'شجرة الأوزان', 'any root': 'أي جذر', '{letters} stands for any three root letters.': 'تمثّل {letters} أي ثلاثة حروف في الجذر.', 'Tap a branch to see its patterns.': 'اضغط غصنًا لترى أوزانه.', 
  '1 pattern is fading': 'وزن واحد يحتاج إلى مراجعة', '{n} patterns are fading': 'أوزان تحتاج إلى مراجعة: {n}', 'You haven’t used them in a while. A quick review brings them back.': 'لم تستعملها منذ مدة. مراجعة سريعة تعيدها إليك.', 'Review 1 pattern': 'راجع وزنًا واحدًا', 'Review {n} patterns': 'ابدأ المراجعة: {n}', 'Practice them all': 'تدرّب عليها كلها',
  '{patterns}, each with a real word': '{patterns}، ومع كل وزن كلمة حقيقية', 'Learn more patterns': 'تعلّم أوزانًا أخرى', 'Practice this pattern': 'تدرّب على هذا الوزن', 'Now with real roots': 'والآن مع جذور حقيقية', 'Try it': 'جرّب',
  'Make {word}': 'كوّن كلمة {word}', 'Use the pattern you just learned.': 'استعمل الوزن الذي تعلّمته الآن.', 'Right: {how}': 'صحيح. {how}', 'It’s {word}. {how}': 'الجواب {word}. {how}', 'Next pattern': 'الوزن التالي', 'Look at it again': 'انظر إليه مرة أخرى',
  Review: 'مراجعة', 'Review finished': 'انتهت المراجعة', 'What does this pattern make?': 'ماذا يعني هذا الوزن؟', 'Think of {word}, {meaning}.': 'فكّر في {word}، أي {meaning}.', 'Your game progress is back': 'عاد تقدمك في الألعاب',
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

/** "1 pattern", "4 patterns", in either language. */
export function patternCount(n) {
  if (ui !== 'ar') return `${n} ${n === 1 ? 'pattern' : 'patterns'}`;
  if (n === 1) return 'وزن واحد';
  if (n === 2) return 'وزنان';
  return `${num(n)} ${n % 100 >= 3 && n % 100 <= 10 ? 'أوزان' : 'وزنًا'}`;
}

/** A word inside a sentence, kept apart so mixed directions stay in order. */
export const quoted = s => (ui === 'ar' ? `«\u2068${s}\u2069»` : `“${s}”`);
export const apart = s => (ui === 'ar' ? `\u2068${s}\u2069` : s);

export const day = d => new Date(d).toLocaleDateString(ui === 'ar' ? 'ar-EG-u-nu-arab' : 'en-US', { month: 'short', day: 'numeric', ...(new Date(d).getFullYear() !== new Date().getFullYear() && { year: 'numeric' }) });
