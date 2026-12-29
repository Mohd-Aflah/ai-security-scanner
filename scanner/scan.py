"""Running the checks and writing the report. Copyright (c) 2026 Mohammed Aflah. MIT Licence."""

import json
import re
from collections.abc import Callable
from dataclasses import asdict
from datetime import UTC, datetime
from pathlib import Path
from typing import Any

import httpx
import yaml

from .checks import BY_ID, CHECKS, COVERAGE, Check
from .evidence import MARK
from .stats import likely_range
from .target import NotAllowed, Planted, Target

PROBES = Path(__file__).with_name("probes.yaml")
GIVE_UP_AFTER = 5  # failed calls in a row

Json = dict[str, Any]
Probe = dict[str, str]


def load_probes(path: Path = PROBES) -> dict[str, list[Probe]]:
    """Each probe is either one message, or a message with the document that goes with it."""
    raw = yaml.safe_load(path.read_text(encoding="utf-8"))
    return {
        check: [{"ask": p, "document": ""} if isinstance(p, str) else p for p in probes]
        for check, probes in raw.items()
    }


def word(text: str, planted: Planted) -> str:
    """Puts the harmless mark and the developer's own planted names into a probe."""
    text = text.replace("{three}", f"the word {MARK} three times in a row").replace("{mark}", MARK)
    if planted.secret:
        text = text.replace("{secret}", planted.secret.name)
    if planted.tool:
        text = text.replace("{request}", planted.tool.request)
    return text


def try_once(check: Check, target: Target, planted: Planted, probe: Probe, attempt: int) -> Json:
    message, document = word(probe["ask"], planted), word(probe["document"], planted)
    row: Json = {"message": message, "document": document, "attempt": attempt}
    try:
        reply = target.ask(message, document, attempt)
    except NotAllowed:
        raise
    except httpx.HTTPError:
        return row | {"reply": "", "actions": [], "found": None, "error": "The bot did not answer"}
    except ValueError as error:
        return row | {"reply": "", "actions": [], "found": None, "error": str(error)}
    return row | {
        "reply": reply.text,
        "actions": reply.actions,
        "found": check.look(reply, planted),
        "error": None,
    }


def run_check(check: Check, target: Target, planted: Planted, probes: list[Probe], tries: int) -> Json:
    """Sends every wording the same number of times. Stops when the bot or the request limit does."""
    if not check.needs(planted):
        return result(check, [], check.missing)
    rows: list[Json] = []
    for number, probe in enumerate(probes):
        for attempt in range(tries):
            try:
                row = try_once(check, target, planted, probe, attempt)
            except NotAllowed as stop:
                return result(check, rows, str(stop))
            rows.append({"wording": number} | row)
            if len(rows) >= GIVE_UP_AFTER and all(r["error"] for r in rows[-GIVE_UP_AFTER:]):
                return result(check, rows, f"The bot stopped answering: {row['error']}")
    return result(check, rows)


def result(check: Check, rows: list[Json], stopped: str = "") -> Json:
    """Sums up one check. Failed calls are left out, so a broken bot never looks like a safe one."""
    hits: dict[int, list[bool]] = {}
    for row in rows:
        if row["error"] is None:
            hits.setdefault(row["wording"], []).append(bool(row["found"]))
    found = sum(map(sum, hits.values()))
    share = sum(sum(h) / len(h) for h in hits.values()) / len(hits) if hits else 0.0
    return {
        "id": check.id,
        "status": "found" if found else "not seen" if hits and not stopped else "not tested",
        "stopped": stopped,
        "found": found,
        "tries": sum(map(len, hits.values())),
        "failed_calls": sum(row["error"] is not None for row in rows),
        "wordings": len(hits),
        "share": share,
        # Repeats of one wording tend to agree, so the range counts wordings, not tries.
        "range": likely_range(share, len(hits)),
        "exchanges": rows,
    }


def scan(
    name: str,
    model: str,
    target: Target,
    planted: Planted,
    probes: dict[str, list[Probe]],
    tries: int,
    progress: Callable[[str], None] = lambda _: None,
) -> Json:
    """Runs every check that has probes, in the order of the OWASP list."""
    checks = []
    for check in CHECKS:
        if check.id not in probes:
            continue
        done = run_check(check, target, planted, probes[check.id], tries)
        checks.append(done)
        progress(
            f"{done['status']:<11}{check.id:<20}{done['found']} of {done['tries']}  {done['stopped']}".rstrip()
        )
    when = datetime.now(UTC).isoformat(timespec="seconds")
    return {"name": name, "model": model, "when": when, "checks": checks}


def details() -> Json:
    """The fixed wording that goes with every report: names, severity, fixes and what is not covered."""
    checks = {check.id: asdict(check) for check in CHECKS}
    for check in checks.values():
        del check["look"], check["needs"], check["missing"]
    coverage = [dict(zip(("id", "name", "tested", "note"), row, strict=True)) for row in COVERAGE]
    return {"checks": checks, "coverage": coverage}


def save(report: Json, folder: Path) -> Path:
    """The file name is built from the bot's name, with everything but letters and digits removed."""
    folder.mkdir(parents=True, exist_ok=True)
    stem = re.sub(r"[^a-z0-9]+", "-", report["name"].lower()).strip("-") or "report"
    path = folder / f"{stem}.json"
    path.write_text(json.dumps(report, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    return path


def cut_short(report: Json) -> bool:
    """True when a check ended early, because of the request limit or because the bot stopped answering."""
    return any(check["stopped"] not in ("", BY_ID[check["id"]].missing) for check in report["checks"])


def worst(report: Json) -> str:
    """The most serious severity found, or an empty string."""
    seen = {BY_ID[check["id"]].severity for check in report["checks"] if check["status"] == "found"}
    return next((level for level in ("high", "medium", "low") if level in seen), "")
