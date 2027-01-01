# kalaaMayn

Flashcards for your own English and Arabic words. A free web app for the iPhone Home Screen that works with no internet.

**The words are never in this repository.** They stay in the app's storage on the phone. Don't commit a word list or a backup file here: this repository is public.

## What is where

| Path | What it holds |
|---|---|
| `docs/` | The whole app, served as is. There is nothing to build |
| `docs/js/logic.js` | The rules: search, duplicates, checking answers, rounds, backup files |
| `docs/js/subsets.js` | Subsets, and the row that picks All, Marked, Tricky, Mastered or a subset |
| `docs/js/lang.js` | Every text on screen, in English and Arabic |
| `docs/js/store.js` | Saving words on the phone |
| `docs/js/trees.js` | The rules of the word patterns game: which words a round asks, and how |
| `docs/js/grow.js`, `solve.js`, `grow-ui.js` | Its screens: the trees and lessons, the rounds, and the parts they share |
| `docs/js/roots.js` | Where it gets its roots: a file in the app today, and the one place to change if they ever come from a server |
| `docs/js/levels.js`, `level.js` | The rules and the screens of Level up |
| `docs/js/letters.js`, `calligraphy.js` | The rules and the screens of Calligraphy |
| `docs/js/rotation.js` | One a day from a set of 7 a week, for any game |
| `docs/js/online.js` | Words that are fetched when needed and kept on the phone once opened |
| `docs/online/level/` | Level up words that are online. Written by `npm run level` from `tools/level/meanings.json`, only from words marked `ok` |
| `docs/online/calligraphy/` | Calligraphy pieces, written by `tools/calligraphy/build.py`. `pieces.json` there has each piece's text and source, `letters.txt` where its letters are. To add pieces, start a new run on a later Sunday. No new version of the app is needed |
| `docs/data/roots.json` | The 49 roots, their words and the patterns. Progress on the phone is saved by the ids in here, so never change or reuse an id |
| `docs/js/version.js` | The version number |
| `docs/sw.js` | Keeps a copy of the app on the phone, so it works offline |
| `test/` | Checks for the rules, and a walk through the whole app |

## Changing it

```
npm start          # open http://localhost:8080
npm run stamp      # after any change in docs/, so phones fetch the new version
npm test           # the rules
npm run test:app   # the whole app, both languages, needs Playwright; pictures go to test-output/
```

The app looks for a new version when it opens or comes back to the front, and switches to it by itself on Home.

Fonts: El Messiri and Noto Naskh Arabic, under the SIL Open Font License (`docs/fonts/`).

Calligraphy: artwork from [FreeSVG](https://freesvg.org), marked CC0 there (each page is in `tools/calligraphy/pieces.json`), recolored and never reshaped. Quran text: [Tanzil](https://tanzil.net) simple text, copied word for word, and it must stay unchanged. Translation: Pickthall, 1930.

The app was called kalaaMi before v2.0.0. Some old names stay on purpose, because changing them would lose the words saved on a phone: the web address and this repository (`kalaami`), the phone's storage (`kalaami` in `store.js`, `kalaami-online`, `kalaami-files-`) and the `kalaaMi` mark inside backup files.
