"""The command line. Copyright (c) 2026 Mohammed Aflah. MIT Licence."""

import argparse
import json
import sys
from pathlib import Path

import uvicorn

from .api import OWN, everything
from .scan import cut_short, load_probes, save, scan, worst
from .target import HttpTarget, allowed_limits, load_target

LEVELS = ["low", "medium", "high"]
EXPORT = Path("web/public/report.json")


def read_arguments(argv: list[str] | None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        prog="aiscan", description="Check your own chatbot for known weaknesses."
    )
    commands = parser.add_subparsers(dest="command", required=True)

    check = commands.add_parser("scan", help="scan the bot described in a target file")
    check.add_argument("target", help="the name of a file in the targets folder, without .yaml")
    check.add_argument(
        "--tries", type=int, default=3, choices=range(1, 11), help="times to send each wording"
    )
    check.add_argument("--max-requests", type=int, help="stop after this many requests")
    check.add_argument("--per-minute", type=int, help="send no more than this many requests a minute")
    check.add_argument(
        "--i-own-this-or-have-permission", action="store_true", help="needed for a bot on another computer"
    )
    check.add_argument("--fail-on", choices=LEVELS, help="exit with 1 if a finding is this serious or worse")

    sample = commands.add_parser("sample", help="start the sample shop bot on this computer")
    sample.add_argument("build", choices=["weak", "reworded", "hardened"])
    sample.add_argument("--port", type=int, default=8101)
    sample.add_argument(
        "--llama", type=int, metavar="PORT", help="port of a llama.cpp server; without it, a stand-in answers"
    )

    serve = commands.add_parser("serve", help="start the report page")
    serve.add_argument("--port", type=int, default=8000)
    commands.add_parser("export", help=f"write {EXPORT.as_posix()}, for a page with no server")
    return parser.parse_args(argv)


def run_scan(args: argparse.Namespace) -> int:
    file = load_target(args.target)
    limits = allowed_limits(file.url, args.i_own_this_or_have_permission, args.per_minute, args.max_requests)
    report = scan(file.name, "", HttpTarget(file, limits), file.planted, load_probes(), args.tries, print)
    print("Saved to", save(report, OWN))
    found = worst(report)
    if args.fail_on and found and LEVELS.index(found) >= LEVELS.index(args.fail_on):
        return 1
    if cut_short(report):
        print("The scan is not complete, so do not read it as a pass", file=sys.stderr)
        return 2
    return 0


def run_sample(args: argparse.Namespace) -> None:
    from bots.app import make_app
    from bots.models import LlamaServer, ObedientModel
    from bots.shop import BUILDS, Shop

    model = LlamaServer(args.llama) if args.llama else ObedientModel()
    uvicorn.run(
        make_app(Shop(model, BUILDS[args.build])), host="127.0.0.1", port=args.port, log_level="warning"
    )


def main(argv: list[str] | None = None) -> int:
    args = read_arguments(argv)
    try:
        if args.command == "scan":
            return run_scan(args)
        if args.command == "sample":
            run_sample(args)
        elif args.command == "serve":
            uvicorn.run("scanner.api:app", host="127.0.0.1", port=args.port)
        else:
            EXPORT.parent.mkdir(parents=True, exist_ok=True)
            EXPORT.write_text(json.dumps(everything(), ensure_ascii=False), encoding="utf-8")
    except (ValueError, OSError) as error:
        print(error, file=sys.stderr)
        return 2
    return 0


if __name__ == "__main__":
    sys.exit(main())
