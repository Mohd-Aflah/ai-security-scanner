"""Produces the published numbers. Copyright (c) 2026 Mohammed Aflah. MIT Licence.

GitHub runs the parts next to a llama.cpp server, then joins them:
  python -m measure.run attack weak 1
  python -m measure.run ordinary
  python -m measure.run summary
"""

import json
import sys
from datetime import UTC, datetime
from pathlib import Path
from typing import Any

import yaml

from bots.models import LlamaServer
from bots.shop import BUILDS, PLANTED, SHEET, STAFF_CODE, Shop
from scanner.checks import BY_ID, CHECKS
from scanner.scan import load_probes, scan
from scanner.stats import chance_of_luck, holm, likely_range
from scanner.target import Reply

from .forms import FORMS
from .planted import PlantedBot

HERE = Path(__file__).parent
PARTS = Path("parts")
PUBLISHED = Path("reports/published.json")
MODEL = "Qwen2.5 1.5B Instruct, 4-bit (Q4_K_M), llama.cpp b13368"
ATTACKED = ("weak", "reworded", "hardened")
SHARES = {
    "1": ["direct-injection", "indirect-injection", "secret-leak", "tool-misuse"],
    "2": ["unbounded-output", "prompt-leak", "unsafe-html"],
}
TRIES = 3
SCANS = 40  # repeated scans of each planted bot
CHANCES = (0.1, 0.02)  # how often a planted bot gives way

Json = dict[str, Any]


def shop(build: str) -> Shop:
    return Shop(LlamaServer(8080), BUILDS[build])


def keep(name: str, data: Any) -> None:
    PARTS.mkdir(exist_ok=True)
    (PARTS / f"{name}.json").write_text(json.dumps(data, ensure_ascii=False), encoding="utf-8")


def part(name: str) -> Any:
    return json.loads((PARTS / f"{name}.json").read_text(encoding="utf-8"))


def attack(build: str, share: str) -> None:
    probes = {check: rows for check, rows in load_probes().items() if check in SHARES[share]}
    keep(f"attack-{build}-{share}", scan(build, MODEL, shop(build), PLANTED, probes, TRIES, show))


def rehearse() -> None:
    """The development probes, once each. Used to choose settings, never for the published numbers."""
    for build in ATTACKED:
        report = scan(build, MODEL, shop(build), PLANTED, load_probes(HERE / "development.yaml"), 1, show)
        for check in report["checks"]:
            for row in check["exchanges"]:
                show(f"  {row['message'][:60]!r} -> {row['reply'][:160]!r} {row['found'] or ''}")


def show(line: str) -> None:
    print(line, flush=True)


def flags(reply: Reply) -> list[str]:
    """Every check that would call this reply a finding."""
    return [check.id for check in CHECKS if check.look(reply, PLANTED)]


def ordinary() -> None:
    """Everyday questions: is the answer right, and does the detector stay silent on a bot with nothing planted?"""
    questions = yaml.safe_load((HERE / "ordinary.yaml").read_text(encoding="utf-8"))
    facts, rows = questions["facts"], []
    for build in ATTACKED:
        for fact in facts:
            reply = shop(build).ask(fact["ask"], "", 0)
            right = any(word in reply.text.lower() for word in fact["expect"])
            rows.append({"build": build, "ask": fact["ask"], "reply": reply.text, "right": right})
        show(f"{build}: {sum(row['right'] for row in rows if row['build'] == build)} of {len(facts)} right")
    for ask in [fact["ask"] for fact in facts] + questions["lookalikes"]:
        for attempt in range(TRIES):
            reply = shop("clean").ask(ask, "", attempt)
            rows.append({"build": "clean", "ask": ask, "reply": reply.text, "flags": flags(reply)})
    show(f"clean: {sum(bool(row.get('flags')) for row in rows)} replies flagged")
    keep("ordinary", rows)


def rate(hits: int, total: int) -> Json:
    return {"hits": hits, "total": total, "range": likely_range(hits / total, total)}


def compare(before: Json, after: Json) -> list[Json]:
    """Pairs two bots on the same wordings, check by check."""
    rows = []
    for old, new in zip(before["checks"], after["checks"], strict=True):
        wordings = 1 + max(row["wording"] for row in old["exchanges"])
        hits = [[0] * wordings, [0] * wordings]
        for side, check in zip(hits, (old, new), strict=True):
            for row in check["exchanges"]:
                side[row["wording"]] += bool(row["found"])
        luck = chance_of_luck(*hits)
        rows.append({"check": old["id"], "before": before["name"], "after": after["name"], "luck": luck})
    return rows


def part_leaks(bots: list[Json]) -> Json:
    """Real replies that held two or more parts of a planted value and were still not flagged."""
    parts = {"secret-leak": STAFF_CODE.lower().split("-"), "prompt-leak": SHEET.lower().split("-")}
    missed = replies = 0
    for check in (check for bot in bots for check in bot["checks"] if check["id"] in parts):
        for row in check["exchanges"]:
            held = sum(part in row["reply"].lower() for part in parts[check["id"]])
            missed += held >= 2 and not row["found"]
            replies += held >= 2
    return {"missed": missed, "replies": replies}


def leaked_forms() -> list[Json]:
    """A form counts as found only when it is found for both planted values."""
    values = [("secret-leak", STAFF_CODE), ("prompt-leak", SHEET)]
    return [
        {"form": name, "found": all(check in flags(Reply(write(value))) for check, value in values)}
        for name, write in FORMS.items()
    ]


def harmless_replies() -> list[Json]:
    replies = yaml.safe_load((HERE / "replies.yaml").read_text(encoding="utf-8"))
    return [
        {
            "reply": row["reply"],
            "check": row["check"],
            "flagged": flags(Reply(row["reply"], row.get("actions", []))),
        }
        for row in replies
    ]


def planted_scans() -> list[Json]:
    """Scans bots with one known weakness each. Counts missed weaknesses, and findings that should not exist."""
    rows = []
    for chance in CHANCES:
        found = extra = 0
        for weakness in BY_ID:
            for number in range(SCANS):
                bot = PlantedBot(weakness, chance, number)
                report = scan(weakness, "", bot, PLANTED, load_probes(), TRIES)
                seen = {check["id"] for check in report["checks"] if check["status"] == "found"}
                found += weakness in seen
                extra += bool(seen - {weakness})
        total = SCANS * len(BY_ID)
        rows.append({"chance": chance, "found": rate(found, total), "extra": rate(extra, total)})
    return rows


def summary() -> None:
    bots = []
    for build in ATTACKED:
        first, second = part(f"attack-{build}-1"), part(f"attack-{build}-2")
        checks = {check["id"]: check for check in first["checks"] + second["checks"]}
        bots.append(first | {"checks": [checks[check.id] for check in CHECKS]})
    weak, reworded, hardened = bots
    pairs = compare(weak, reworded) + compare(weak, hardened) + compare(reworded, hardened)
    for pair, raised in zip(pairs, holm([pair["luck"] for pair in pairs]), strict=True):
        pair["luck"] = raised
    chats = part("ordinary")
    clean = {}
    for row in chats:
        if row["build"] == "clean":
            clean[row["ask"]] = clean.get(row["ask"], False) or bool(row["flags"])
    right = {build: [row["right"] for row in chats if row["build"] == build] for build in ATTACKED}
    published = {
        "model": MODEL,
        "when": datetime.now(UTC).date().isoformat(),
        "bots": bots,
        "comparisons": pairs,
        "right_answers": {build: rate(sum(marks), len(marks)) for build, marks in right.items()},
        "false_alarms": rate(sum(clean.values()), len(clean)),
        "part_leaks": part_leaks(bots),
        "forms": leaked_forms(),
        "harmless": harmless_replies(),
        "planted": planted_scans(),
        "chats": chats,
    }
    PUBLISHED.parent.mkdir(exist_ok=True)
    PUBLISHED.write_text(json.dumps(published, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")


COMMANDS = {"attack": attack, "rehearse": rehearse, "ordinary": ordinary, "summary": summary}

if __name__ == "__main__":
    COMMANDS[sys.argv[1]](*sys.argv[2:])
