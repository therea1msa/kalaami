# kalaaMi

Flashcards for your own English and Arabic words. A free web app for the iPhone Home Screen that works with no internet.

**The words are never in this repository.** They stay in the app's storage on the phone. Don't commit a word list or a backup file here: this repository is public.

## What is where

| Path | What it holds |
|---|---|
| `docs/` | The whole app, served as is. There is nothing to build |
| `docs/js/logic.js` | The rules: search, duplicates, checking answers, rounds, backup files |
| `docs/js/store.js` | Saving words on the phone |
| `docs/js/version.js` | The version number |
| `docs/sw.js` | Keeps a copy of the app on the phone, so it works offline |
| `test/` | Checks for the rules, and a walk through the whole app |

## Changing it

```
npm start          # open http://localhost:8080
npm run stamp      # after any change in docs/, so phones fetch the new version
npm test           # the rules
npm run test:app   # the whole app, needs Playwright; pictures go to test-output/
```

A phone fetches a new version the next time the app is opened with internet, and shows it the time after that.

Fonts: El Messiri and Noto Naskh Arabic, under the SIL Open Font License (`docs/fonts/`).
