# Vocabulary credits and license

This covers `vocabulary.csv`, the flashcard data that ships with study hanzi. It combines two
sources: the HSK 3.0 character list and the CC-CEDICT dictionary.

**`vocabulary.csv` is licensed under the
[Creative Commons Attribution-ShareAlike 4.0 International License](https://creativecommons.org/licenses/by-sa/4.0/)
(CC BY-SA 4.0).** You may share and adapt it, including commercially, if you credit the
sources below, link to the license, say what you changed, and share your version under
the same license. This license applies to the vocabulary data, not to the app's code.

## CC-CEDICT: pinyin and English meanings

- **Work:** CC-CEDICT, a community-maintained free Chinese-English dictionary
- **Published by:** MDBG, <https://www.mdbg.net/chinese/dictionary?page=cc-cedict>
- **Based on:** CEDICT, Copyright (C) 1997, 1998 Paul Andrew Denisowski
- **Project site:** <https://cc-cedict.org/wiki/>
- **License:** [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)
- **Version used:** release of 2026-12-25 (03:11:36 UTC), 125,660 entries

CC-CEDICT is provided as is, without warranties; see the license for details.

## HSK 3.0 list: characters, levels and example words

- **Work:** hsk30 by Ivan Krasilnikov, <https://github.com/ivankra/hsk30>
- **Version used:** commit `4ff9e3915ce87baaecd7ebe263085573a4ea3192`
- **Which is derived from:**
  - [elkmovie/hsk30](https://github.com/elkmovie/hsk30), Copyright (c) 2021 Pleco Inc. (MIT)
  - [shawkynasr/HSK-official-Query-System](https://github.com/shawkynasr/HSK-official-Query-System), Copyright (c) 2021 Shawky (MIT)
- **Original standard:** [Ministry of Education of the People's Republic of China, 2021](http://www.moe.gov.cn/jyb_xwfb/gzdt_gzdt/s5987/202103/t20210329_523304.html)
- **License:** MIT, reproduced in full below

## What was changed

The data was combined and shortened by
[`scripts/build-vocabulary.py`](https://github.com/elainesyqian/study-hanzi/blob/main/scripts/build-vocabulary.py):

- One card was made for each of the 3,000 HSK 3.0 characters, in one deck per level.
- Only readings used in HSK 3.0 words are kept, or one dictionary reading if there are none.
- Meanings are cut to at most three senses per reading. Repeated senses, measure words,
  pronunciation notes, cross-references and some usage labels are removed.
- Cards are shuffled within each level so that similar sounds don't come together.
- Numbered pinyin is converted to tone marks, and traditional forms are left out.
- A sample word is added to tell apart the readings of characters that have several.
- Up to five HSK 3.0 example words are chosen per character, each with one short meaning.

Neither the HSK list's authors, CC-CEDICT, MDBG nor the Ministry of Education endorses study hanzi.

## MIT License (hsk30)


Copyright (c) 2023 Ivan Krasilnikov
Copyright (c) 2021 Shawky
Copyright (c) 2021 Pleco Inc.

Permission is hereby granted, free of charge, to any person obtaining
a copy of this software and associated documentation files (the
"Software"), to deal in the Software without restriction, including
without limitation the rights to use, copy, modify, merge, publish,
distribute, sublicense, and/or sell copies of the Software, and to
permit persons to whom the Software is furnished to do so, subject to
the following conditions:

The above copyright notice and this permission notice shall be
included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND,
EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF
MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND
NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE
LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION
OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION
WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
