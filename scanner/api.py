"""The web API behind the report page. Copyright (c) 2026 Mohammed Aflah. MIT Licence.

It scans only target files in the `targets` folder, and only on this computer. Other hosts need the command line.
"""

import json
from pathlib import Path
from typing import Annotated, Any

from fastapi import FastAPI, HTTPException
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field
from starlette.middleware.trustedhost import TrustedHostMiddleware

from .scan import details, load_probes, save, scan
from .target import HttpTarget, allowed_limits, load_target, target_files

OWN = Path("reports/mine")
PUBLISHED = Path("reports/published.json")

app = FastAPI(title="AI Security Scanner", version="1.0.0")
# Other names for this computer are refused, so a web page elsewhere cannot start a scan.
app.add_middleware(TrustedHostMiddleware, allowed_hosts=["127.0.0.1", "localhost"])


class ScanRequest(BaseModel):
    target: Annotated[str, Field(max_length=100)]


def everything() -> dict[str, Any]:
    """The measured report, the scans made on this computer, and the wording that goes with both."""
    return details() | {
        "published": json.loads(PUBLISHED.read_text(encoding="utf-8")) if PUBLISHED.exists() else None,
        "own": [json.loads(path.read_text(encoding="utf-8")) for path in sorted(OWN.glob("*.json"))],
    }


@app.get("/api/report")
def get_report() -> dict[str, Any]:
    return everything()


@app.get("/api/targets")
def list_targets() -> list[str]:
    return sorted(target_files())


@app.post("/api/scans")
def start_scan(request: ScanRequest) -> dict[str, Any]:
    """Sends each wording once, so that the page does not wait long."""
    try:
        file = load_target(request.target)
        limits = allowed_limits(file.url, permission=False, per_minute=None, max_requests=None)
        target = HttpTarget(file, limits)
    except ValueError as error:
        raise HTTPException(400, str(error)) from error
    report = scan(file.name, "", target, file.planted, load_probes(), tries=1)
    save(report, OWN)
    return report


if Path("web/dist").is_dir():
    app.mount("/", StaticFiles(directory="web/dist", html=True))
