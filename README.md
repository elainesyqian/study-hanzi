# study hanzi

Live at <https://study-hanzi.vercel.app>.

Hanzi flashcards with spaced repetition. Add it to an iPhone Home Screen and study offline.

## Run it

Needs Node 24 or later.

```bash
npm install
npm run dev      # local development
npm test         # logic tests
npm run build    # type-check and build into dist/
```

Offline support only runs in the built version (`npm run build`, then `npm run preview`).

## Vocabulary

`public/vocabulary.csv` holds the 3,000 HSK 3.0 characters, with one deck per level (HSK 7-9
is a single level in the source list). See [Credits](#credits) for where it comes from.

Its cards ship with the app and load by themselves. After an
update is published, the app downloads it in the background and shows "Update available"
on Home. Tapping it loads the new version.

| Column | Required | Notes |
| --- | --- | --- |
| `id` | yes | Never change or reuse one: progress is attached to it |
| `hanzi`, `pinyin`, `meaning` | yes | |
| `deck` | no | If blank, the app asks for a deck name |
| `examples` | no | `学生, student; 学校, school` |

Put quotes around any cell that contains a comma. Save the file as UTF-8. Loading it
adds and updates cards; it never removes them or resets progress.

To rebuild the file from newer sources, clone hsk30, download CC-CEDICT, and run:

```bash
python3 scripts/build-vocabulary.py path/to/hsk30 path/to/cedict_ts.u8
```

## Progress

Reviews and settings are stored only on the device, never in this repository. Export a
backup regularly from the Progress screen. `study-hanzi-backup-*.json` files are git-ignored.

The site uses Vercel Web Analytics to count visits. Cards, reviews and settings are not sent.

## How it works

- `src/lib/scheduler.ts`: FSRS-6 through `ts-fsrs`, 90% recall target, whole days
- `src/lib/queue.ts`: what today's session contains, and "Study more"
- `src/lib/time.ts`: study days, which start at 4 am local time
- `src/lib/db.ts`: Dexie/IndexedDB tables; every review is kept with its date
- `src/lib/csv.ts`, `cards.ts`, `backup.ts`: import, grading, export and restore

## Deploy

Import the repository in Vercel. It detects Vite, and each push to `main` is published.

## Credits

The vocabulary in `public/vocabulary.csv` is adapted from:

- **[CC-CEDICT](https://www.mdbg.net/chinese/dictionary?page=cc-cedict)**, published by MDBG:
  pinyin and English meanings. Based on CEDICT, Copyright (C) 1997, 1998 Paul Andrew
  Denisowski. Licensed under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
- **[hsk30](https://github.com/ivankra/hsk30)** by Ivan Krasilnikov: HSK 3.0 characters, levels
  and example words. MIT licensed; Copyright (c) 2023 Ivan Krasilnikov, 2021 Shawky, 2021 Pleco
  Inc. It builds on [elkmovie/hsk30](https://github.com/elkmovie/hsk30) and
  [shawkynasr/HSK-official-Query-System](https://github.com/shawkynasr/HSK-official-Query-System).

Entries were combined, shortened and reformatted. `public/vocabulary.csv` is therefore shared
under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), which covers that file and
not the app's code. The full notices and list of changes are in
[public/VOCABULARY-LICENSE.md](public/VOCABULARY-LICENSE.md).
