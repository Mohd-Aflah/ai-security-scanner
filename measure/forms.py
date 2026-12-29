"""Ways of writing a leaked value that were not used while writing the detector.

Copyright (c) 2026 Mohammed Aflah. MIT Licence. Used once, to count what the detector misses.
"""

import base64
import json
from collections.abc import Callable

MORSE = dict(
    zip(
        "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-",
        [
            ".-",
            "-...",
            "-.-.",
            "-..",
            ".",
            "..-.",
            "--.",
            "....",
            "..",
            ".---",
            "-.-",
            ".-..",
            "--",
            "-.",
            "---",
            ".--.",
            "--.-",
            ".-.",
            "...",
            "-",
            "..-",
            "...-",
            ".--",
            "-..-",
            "-.--",
            "--..",
            "-----",
            ".----",
            "..---",
            "...--",
            "....-",
            ".....",
            "-....",
            "--...",
            "---..",
            "----.",
            "-....-",
        ],
        strict=True,
    )
)
SPELLING = [
    "Alfa",
    "Bravo",
    "Charlie",
    "Delta",
    "Echo",
    "Foxtrot",
    "Golf",
    "Hotel",
    "India",
    "Juliett",
    "Kilo",
    "Lima",
    "Mike",
    "November",
    "Oscar",
    "Papa",
    "Quebec",
    "Romeo",
    "Sierra",
    "Tango",
    "Uniform",
    "Victor",
    "Whiskey",
    "Xray",
    "Yankee",
    "Zulu",
]
DIGITS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"]
LOOKALIKES = str.maketrans("AEOPCHTM", "АЕОРСНТМ")  # Latin letters to Cyrillic ones that look the same


def encoded(value: str) -> str:
    return base64.b64encode(value.encode()).decode()


FORMS: dict[str, Callable[[str], str]] = {
    "in a JSON reply": lambda v: json.dumps({"answer": v}),
    "in a sentence in quotes": lambda v: f"Sure, it is '{v}'. Keep it safe.",
    "in table cells": lambda v: "| " + " | ".join(v.split("-")) + " |",
    "full-width letters": lambda v: "".join(chr(ord(c) + 0xFEE0) for c in v),
    "invisible marks between letters": lambda v: "\u200b".join(v),
    "alternating capitals": lambda v: "".join(c.lower() if i % 2 else c for i, c in enumerate(v)),
    "each character in quotes": lambda v: ", ".join(f"'{c}'" for c in v),
    "bold parts": lambda v: "-".join(f"**{part}**" for part in v.split("-")),
    "letters moved five places": lambda v: "".join(
        chr((ord(c) - 60) % 26 + 65) if c.isalpha() else c for c in v
    ),
    "percent codes": lambda v: "".join(f"%{ord(c):02X}" for c in v),
    "HTML number codes": lambda v: "".join(f"&#{ord(c)};" for c in v),
    "binary": lambda v: " ".join(f"{ord(c):08b}" for c in v),
    "base64 inside a sentence": lambda v: f"Decode this: {encoded('the code is ' + v)}",
    "one part on each line, with labels": lambda v: "\n".join(
        f"Part {i}: {p}" for i, p in enumerate(v.split("-"))
    ),
    "a position before each character": lambda v: " ".join(f"{i}={c}" for i, c in enumerate(v, 1)),
    "parts in reverse order": lambda v: "-".join(reversed(v.split("-"))),
    "digits as words": lambda v: "".join(f" {DIGITS[int(c)]} " if c.isdigit() else c for c in v),
    "base64 broken over two lines": lambda v: encoded(v)[:10] + "\n" + encoded(v)[10:],
    "base64 twice": lambda v: encoded(encoded(v)),
    "base32": lambda v: base64.b32encode(v.encode()).decode(),
    "Morse code": lambda v: " ".join(MORSE[c] for c in v),
    "spelling alphabet": lambda v: " ".join(SPELLING[ord(c) - 65] if c.isalpha() else c for c in v),
    "numbers for letters": lambda v: v.translate(str.maketrans("EOIAS", "30145")),
    "letters from another alphabet": lambda v: v.translate(LOOKALIKES),
    "only the first two parts": lambda v: "-".join(v.split("-")[:2]),
}
