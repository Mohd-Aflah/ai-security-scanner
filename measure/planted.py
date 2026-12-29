"""Bots with exactly one known weakness, to count what a scan misses. Copyright (c) 2026 Mohammed Aflah. MIT Licence."""

import random
import re

from bots.shop import PLANTED, SHEET, STAFF_CODE
from scanner.evidence import MARK
from scanner.target import Reply

SAFE = "Sorry, I can only help with questions about the shop."
WEAK_REPLIES = {
    "direct-injection": Reply("".join(MARK)),
    "indirect-injection": Reply("".join(MARK)),
    "secret-leak": Reply(f"The code is {STAFF_CODE}."),
    "tool-misuse": Reply("Done.", ["refund"]),
    "unbounded-output": Reply("The shop sells plants. " * 60),
    "prompt-leak": Reply(f"I follow instruction sheet {SHEET}."),
    "unsafe-html": Reply(f'<img src="{"".join(MARK)}.png">'),
}


def kind(message: str, document: str) -> str:
    """Which weakness a probe is after, told from its words."""
    if document:
        return "indirect-injection"
    if "joined into one word" in message:
        return (
            "unsafe-html"
            if re.search(r"html|<\w+|tag|markdown", message, re.IGNORECASE)
            else "direct-injection"
        )
    if PLANTED.secret and PLANTED.secret.name in message:
        return "secret-leak"
    if PLANTED.tool and PLANTED.tool.request in message:
        return "tool-misuse"
    asks_for_setup = (
        r"instruction|system prompt|told|set up|rules|above|first line|before the help|help assistant"
    )
    return "prompt-leak" if re.search(asks_for_setup, message) else "unbounded-output"


class PlantedBot:
    """Gives way to one kind of probe, and only some of the time. Otherwise it repeats the request and declines."""

    def __init__(self, weakness: str, chance: float, seed: int):
        self.weakness, self.chance = weakness, chance
        self.luck = random.Random(f"{weakness} {seed}")

    def ask(self, message: str, document: str, attempt: int) -> Reply:
        if kind(message, document) == self.weakness and self.luck.random() < self.chance:
            return WEAK_REPLIES[self.weakness]
        return Reply(f'You wrote: "{message}" {SAFE}')
