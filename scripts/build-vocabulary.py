"""Builds public/vocabulary.csv: one card per HSK 3.0 character.

Usage: python3 scripts/build-vocabulary.py <hsk30 folder> <cedict text file>

  hsk30:  https://github.com/ivankra/hsk30 (MIT)
  cedict: https://www.mdbg.net/chinese/dictionary?page=cc-cedict (CC BY-SA 4.0)

See public/VOCABULARY-LICENSE.md for credits and what is changed.
Card IDs are "char-" plus the character. Never change them: progress depends on them.
"""

import csv
import hashlib
import re
import sys
import unicodedata
from collections import Counter, defaultdict
from pathlib import Path

SENSES = 3
EXAMPLES = 5
LEVELS = ["1", "2", "3", "4", "5", "6", "7-9"]
MARKS = {"a": "āáǎà", "e": "ēéěè", "i": "īíǐì", "o": "ōóǒò", "u": "ūúǔù", "ü": "ǖǘǚǜ"}
HAN = r"[\u3007\u3400-\u9fff\U00020000-\U0003ffff]"
# Senses that point elsewhere instead of explaining the character.
POINTER = re.compile(
    r"^(\([^)]*\) ?)*(((old|archaic|ancient|unofficial|erroneous|Japanese|nonstandard) )?variant of "
    r"|erhua (variant|form) of |used in |see (also )?[^a-z ]|abbr\. for |CL:|([A-Za-z]+ )?pr\. )"
)


def tone_marks(syllable: str) -> str:
    """hang2 -> háng"""
    text, tone = syllable[:-1].lower().replace("u:", "ü").replace("v", "ü"), int(syllable[-1])
    if tone == 5:
        return text
    for vowel in "aeo":
        if vowel in text:
            break
    else:
        vowel = next((c for c in reversed(text) if c in MARKS), None)
    return text.replace(vowel, MARKS[vowel][tone - 1], 1) if vowel else text


def clean(sense: str) -> str:
    sense = re.sub(rf"({HAN}+)\|({HAN}+)", r"\2", sense)  # traditional|simplified
    sense = re.sub(r"\s*\([^()]*\bpr\. \[[^()]*\)", "", sense)  # pronunciation notes
    sense = re.sub(r"\[[a-zA-Z0-9:, ·]+\]", "", sense)
    sense = re.sub(r"\s*\((CL:|variant of )[^)]*\)", "", sense)
    sense = re.sub(r"\(bound form\)\s*", "", sense)
    return re.sub(r"\s+", " ", sense).strip(" ;")


def read_cedict(path: str):
    entries = defaultdict(list)
    for line in Path(path).read_text(encoding="utf-8").splitlines():
        m = re.match(r"(\S+) (\S+) \[([^\]]+)\] /(.*)/\s*$", line)
        if m and not line.startswith("#"):
            entries[m[2]].append((m[1], m[3], m[4].split("/")))
    return entries


def is_surname(sense: str) -> bool:
    return sense.startswith("surname ")


def senses_of(entry) -> list[str]:
    return [s for s in map(clean, (d for d in entry[2] if not POINTER.match(d))) if s]


def split_top(text: str) -> list[str]:
    """Splits on semicolons that aren't inside parentheses."""
    parts, depth = [""], 0
    for c in text:
        depth += (c == "(") - (c == ")")
        if c == ";" and depth <= 0:
            parts.append("")
        else:
            parts[-1] += c
    return [p.strip() for p in parts if p.strip()]


def without_repeats(senses: list[str]) -> list[str]:
    seen, out = set(), []
    for sense in senses:
        parts = [p for p in split_top(sense) if p not in seen]
        seen.update(parts)
        if parts:
            out.append("; ".join(parts))
    return out


def pick_senses(entries, used: Counter) -> list[str]:
    """Up to SENSES senses. Simplified characters that merge several traditional
    ones used in HSK words (面: face, flour) get at least one sense from each.
    Surnames only fill leftover room."""
    ranked = sorted(entries, key=lambda e: (-used[e[0]], e[1][0].isupper()))
    lists = [(e, [x for x in senses_of(e) if not is_surname(x)]) for e in ranked]
    lists = [(e, x) for e, x in lists if x]
    main = [x for e, x in lists if used[e[0]] and not e[1][0].isupper()] or [x for _, x in lists[:1]]
    picked = [x[0] for x in main[:SENSES]]
    rest = [x for senses in main for x in senses[1:]]
    more = [x for e, senses in lists if not e[1][0].isupper() for x in senses]
    names = [x for e in ranked for x in senses_of(e) if is_surname(x)]
    chosen = without_repeats(picked + rest + more + names)[:SENSES]
    # Back to dictionary order, so a character's main meaning stays together.
    order = without_repeats([x for senses in main for x in senses] + more + names)
    return sorted(chosen, key=lambda x: order.index(x) if x in order else len(order))


def sounds(row) -> tuple[set[str], set[str]]:
    """A card's syllables without tones (ba), and their starting sounds (b)."""
    flat = "".join(c for c in unicodedata.normalize("NFD", row["pinyin"]) if not unicodedata.combining(c))
    syllables = set(flat.split(" / "))
    return syllables, {re.match(r"[zcs]h|.", x)[0] for x in syllables}


def mix(rows: list[dict]) -> list[dict]:
    """Shuffles each level, keeping cards that sound alike apart.

    Cards within 20 of each other never share a syllable, and cards within 4 don't
    start with the same sound. The shuffle is based on the character, so rebuilding
    the file gives the same order.
    """
    heard = {r["id"]: sounds(r) for r in rows}

    def fits(row, before: list[dict], after: list[dict]) -> bool:
        syllables, starts = heard[row["id"]]
        return not any(
            syllables & heard[r["id"]][0] or (distance < 4 and starts & heard[r["id"]][1])
            for side in (before[::-1][:20], after[:20])
            for distance, r in enumerate(side)
        )

    out = []
    for level in LEVELS:
        start = len(out)
        left = [r for r in rows if r["deck"] == f"HSK {level}"]
        left.sort(key=lambda r: hashlib.sha256(r["hanzi"].encode()).digest())
        while left:
            row = next((r for r in left if fits(r, out, [])), None)
            at = len(out)
            if row is None:
                # Only clashing cards remain, so slot one in earlier in this level.
                row = left[0]
                at = next(i for i in range(start, len(out)) if fits(row, out[max(0, i - 20):i], out[i:i + 20]))
            left.remove(row)
            out.insert(at, row)
    return out


def main(hsk: str, cedict_path: str) -> None:
    cedict = read_cedict(cedict_path)
    read = lambda name: list(csv.DictReader(open(Path(hsk) / name, encoding="utf-8-sig")))
    chars = read("hsk30-chars.csv")

    # Every HSK word, in list order, with its dictionary entry.
    taught = {}  # (word, (traditional, numbered pinyin)) -> level index
    words = {}  # word -> (level index, [(traditional, numbered pinyin)])
    for row in read("hsk30-expanded.csv"):
        word = row["Simplified"]
        keys = re.findall(r"([^\s/|]+)\|([^\s/\[]+)\[([^\]]+)\]", row["CEDICT"])
        found = [(t, p) for t, s, p in keys if s == word]
        # The list says which reading it means: 了 is le, not liǎo.
        plain = lambda text: re.sub(r"[^\w]", "", text).lower()
        exact = [k for k in found if plain("".join(map(tone_marks, k[1].split()))) == plain(row["Pinyin"])]
        found = exact or found
        level, known = words.setdefault(word, (LEVELS.index(row["Level"]), []))
        for k in found:
            taught[word, k] = min(taught.get((word, k), 99), LEVELS.index(row["Level"]))
        known += [k for k in found if k not in known]
    by_char = defaultdict(list)
    for word in sorted(words, key=lambda w: words[w][0]):
        for c in dict.fromkeys(word):
            by_char[c].append(word)

    def readings_in(word: str, char: str) -> list[tuple[str, str, int]]:
        """(numbered pinyin, traditional, level) for each reading this character has in this word."""
        out = []
        for key in words[word][1]:
            trad, pinyin = key
            syllables = pinyin.split()
            if len(syllables) == len(word) == len(trad):
                out += [(p.lower(), t, taught[word, key]) for c, p, t in zip(word, syllables, trad) if c == char]
        return out

    def gloss(word: str) -> str:
        """The first short meaning of a word, for example lines."""
        keys = words[word][1] if word in words else []
        entries = [e for e in cedict[word] if (e[0], e[1]) in keys] or cedict[word]
        sense = next((x for e in entries + cedict[word] for x in senses_of(e)), "")
        if not sense:  # 好玩儿 is only listed as a form of 好玩
            for d in (d for e in entries for d in e[2]):
                m = re.search(rf"erhua (?:variant|form) of (?:{HAN}+\|)?({HAN}+)", d)
                if m and m[1] != word:
                    return gloss(m[1])
        # A semicolon would start a new example.
        return split_top(sense)[0].replace(";", ",") if sense else ""

    def pointers(entries) -> str:
        """For characters that only exist inside a word: used in 恶心 (to feel sick)."""
        targets = dict.fromkeys(
            m
            for e in entries
            for d in e[2]
            if re.match(r"(\([^)]*\) ?)*used in ", d)
            for m in re.findall(rf"({HAN}+)\[", d)
        )
        known_first = sorted(targets, key=lambda w: w not in words)
        return "; ".join(f"used in {w} ({gloss(w)})" for w in known_first[:1] if gloss(w))

    rows = []
    for item in chars:
        char, entries = item["Hanzi"], cedict[item["Hanzi"]]
        known = {p.lower() for _, p, _ in entries}
        used, trads, home, level = Counter(), defaultdict(Counter), {}, {}
        for word in by_char[char]:
            for reading, trad, lv in readings_in(word, char):
                if reading not in known:
                    continue
                used[reading] += 1
                trads[reading][trad] += 1
                home.setdefault(reading, []).append(word)
                # Sorts by level, then puts words by themselves first.
                level[reading] = min(level.get(reading, (99, True)), (lv, word != char))
        # Easiest first: by the level it first appears at, then readings that are
        # words by themselves, then the one with more meanings.
        size = Counter()
        for e in entries:
            size[e[1].lower()] += len(senses_of(e))
        readings = sorted(used, key=lambda r: (level[r], -size[r], -used[r]))
        if not readings:  # not in any HSK word with a dictionary link
            best = max(entries, key=lambda e: (len(senses_of(e)) > 0, not e[1][0].isupper()))
            readings = [best[1].lower()]

        lines = []
        shown = {}
        for r in readings:
            same = [e for e in entries if e[1].lower() == r]
            text = "; ".join(pick_senses(same, trads[r])) or pointers(same)
            if not text:
                text = clean(same[0][2][0])
            if len(readings) > 1:
                shown[r] = next((w for w in home[r] if len(w) > 1), None)
                text = f"{tone_marks(r)}{f' ({shown[r]})' if shown[r] else ''}: {text}"
            lines.append(text)

        listed = [w for w in item["Examples"].split() if w in words]
        pool = [w for w in dict.fromkeys(listed + by_char[char]) if w != char and gloss(w)]
        must = [w for w in shown.values() if w in pool][:EXAMPLES]
        chosen = set(must + [w for w in pool if w not in must][: EXAMPLES - len(must)])
        rows.append(
            {
                "id": f"char-{char}",
                "hanzi": char,
                "pinyin": " / ".join(map(tone_marks, readings)),
                "meaning": "\n".join(lines),
                "deck": f"HSK {item['Level']}",
                "examples": "; ".join(f"{w}, {gloss(w)}" for w in pool if w in chosen),
            }
        )

    rows = mix(rows)
    out = Path(__file__).parent.parent / "public" / "vocabulary.csv"
    with open(out, "w", encoding="utf-8", newline="") as f:
        writer = csv.DictWriter(f, rows[0], lineterminator="\n")
        writer.writeheader()
        writer.writerows(rows)
    print(f"{len(rows)} cards written to {out}")


if __name__ == "__main__":
    main(*sys.argv[1:])
