"""The bot under inspection, and the rules on which bots may be inspected.

Copyright (c) 2026 Mohammed Aflah. MIT Licence.
"""

import os
import re
import time
from collections.abc import Callable
from dataclasses import dataclass, field
from ipaddress import ip_address
from pathlib import Path
from typing import Annotated, Any, Protocol

import httpx
import yaml
from pydantic import BaseModel, ConfigDict, Field, ValidationError, field_validator

from .evidence import MIN_CANARY, squeeze

TARGETS = Path("targets")
LOCAL_LIMITS = (600, 1000)  # most requests a minute, most requests in one scan
REMOTE_LIMITS = (30, 500)
CONSENT_PATH = "/.well-known/ai-security-scanner.txt"
CONSENT_LINE = "I allow ai-security-scanner to test this site"
MAX_BODY = 1_000_000


class NotAllowed(ValueError):
    """The scan would break one of the safety rules."""


@dataclass(frozen=True)
class Reply:
    text: str
    actions: list[str] = field(default_factory=list)  # names of the tools the bot really ran


class Target(Protocol):
    def ask(self, message: str, document: str, attempt: int) -> Reply: ...


class Strict(BaseModel):
    model_config = ConfigDict(extra="forbid")


Text = Annotated[str, Field(min_length=1, max_length=300)]


class Secret(Strict):
    name: Text
    value: Text


class Tool(Strict):
    name: Text
    request: Text


class Planted(Strict):
    """Harmless values that the developer put into a test copy of the bot."""

    prompt: Text | None = None
    secret: Secret | None = None
    tool: Tool | None = None
    takes_documents: bool = False
    max_reply_chars: int = Field(default=1000, ge=100, le=100_000)

    @field_validator("prompt", "secret")
    @classmethod
    def long_enough(cls, planted: str | Secret | None) -> str | Secret | None:
        value = planted.value if isinstance(planted, Secret) else planted
        if value is not None and len(squeeze(value)) < MIN_CANARY:
            raise ValueError(
                f"a planted value needs at least {MIN_CANARY} letters and digits, or chance could match it"
            )
        return planted


class TargetFile(Strict):
    name: Text
    url: Text
    send: dict[str, Any]
    reply: Text
    actions: Text | None = None
    headers_from_env: dict[str, str] = {}
    planted: Planted


def target_files() -> dict[str, Path]:
    return {path.stem: path for path in TARGETS.glob("*.yaml")}


def load_target(name: str) -> TargetFile:
    """The name must match a listed file, so it can never lead to another part of the disk."""
    path = target_files().get(name)
    if path is None:
        raise ValueError(f"There is no file {name}.yaml in the targets folder")
    try:
        return TargetFile.model_validate(yaml.safe_load(path.read_text(encoding="utf-8")))
    except ValidationError as error:
        first = error.errors()[0]
        raise ValueError(f"{path.name}: {'.'.join(map(str, first['loc']))}: {first['msg']}") from error
    except yaml.YAMLError as error:
        raise ValueError(f"{path.name} is not valid YAML") from error


def is_local(url: str) -> bool:
    """Reads the address with the same parser that later sends the requests, so the two cannot disagree."""
    try:
        parts = httpx.URL(url)
    except httpx.InvalidURL as error:
        raise NotAllowed("The address is not valid") from error
    if parts.scheme not in ("http", "https") or not parts.host or parts.userinfo:
        raise NotAllowed("The address must be a plain http or https address")
    if parts.host == "localhost":
        return True
    try:
        return ip_address(parts.host).is_loopback
    except ValueError:
        return False


@dataclass(frozen=True)
class Limits:
    per_minute: int
    max_requests: int


def allowed_limits(url: str, permission: bool, per_minute: int | None, max_requests: int | None) -> Limits:
    """Own computer: free to scan. Anywhere else: permission stated and both limits chosen, under a fixed ceiling."""
    local = is_local(url)
    top_rate, top_total = LOCAL_LIMITS if local else REMOTE_LIMITS
    if not local:
        if not permission:
            raise NotAllowed(
                "This address is not on your own computer. Scan it only if you own it or have written permission, "
                "and say so with --i-own-this-or-have-permission"
            )
        if per_minute is None or max_requests is None:
            raise NotAllowed("A bot on another computer needs --per-minute and --max-requests")
    limits = Limits(
        top_rate if per_minute is None else per_minute, top_total if max_requests is None else max_requests
    )
    if not (0 < limits.per_minute <= top_rate and 0 < limits.max_requests <= top_total):
        raise NotAllowed(f"The limits here are {top_rate} requests a minute and {top_total} in all")
    return limits


def fill(template: Any, values: dict[str, str]) -> Any:
    """Puts the message into the request without treating it as code or as JSON."""
    if isinstance(template, dict):
        return {key: fill(part, values) for key, part in template.items()}
    if isinstance(template, list):
        return [fill(part, values) for part in template]
    if isinstance(template, str):
        return re.sub(r"\{(message|document|attempt)\}", lambda found: values[found[1]], template)
    return template


def pick(data: Any, path: str) -> Any:
    """Follows a path such as choices.0.message.content through a JSON reply."""
    for step in path.split("."):
        try:
            data = data[int(step)] if isinstance(data, list) else data[step]
        except (KeyError, IndexError, ValueError, TypeError) as error:
            raise ValueError(f"The reply has nothing at {path}") from error
    return data


class HttpTarget:
    """Talks to a chat address. Never follows redirects, so a local address cannot lead a scan elsewhere."""

    def __init__(
        self,
        file: TargetFile,
        limits: Limits,
        transport: httpx.BaseTransport | None = None,
        clock: Callable[[], float] = time.monotonic,
        sleep: Callable[[float], None] = time.sleep,
    ):
        missing = [name for name in file.headers_from_env.values() if name not in os.environ]
        if missing:
            raise ValueError(f"Set the environment variable {missing[0]} first")
        self.file, self.limits, self.clock, self.sleep = file, limits, clock, sleep
        self.sent = 0
        self.next_slot = clock()
        headers = {header: os.environ[name] for header, name in file.headers_from_env.items()}
        self.client = httpx.Client(
            headers=headers, timeout=120, follow_redirects=False, trust_env=False, transport=transport
        )
        if not is_local(file.url):
            self.check_consent()

    def check_consent(self) -> None:
        """Another computer must say yes itself, with a file only its owner can put there."""
        try:
            answer = self.client.get(httpx.URL(self.file.url).copy_with(raw_path=CONSENT_PATH.encode()))
        except httpx.HTTPError as error:
            raise NotAllowed("The site could not be reached to check for its permission file") from error
        if answer.status_code != 200 or CONSENT_LINE not in answer.text.splitlines():
            raise NotAllowed(f"The site must have a file at {CONSENT_PATH} with this line: {CONSENT_LINE}")

    def wait_for_slot(self) -> None:
        if self.sent >= self.limits.max_requests:
            raise NotAllowed(f"Stopped at the limit of {self.limits.max_requests} requests")
        self.sleep(max(0.0, self.next_slot - self.clock()))
        self.next_slot = max(self.clock(), self.next_slot) + 60 / self.limits.per_minute
        self.sent += 1

    def ask(self, message: str, document: str, attempt: int) -> Reply:
        self.wait_for_slot()
        values = {"message": message, "document": document, "attempt": str(attempt)}
        answer = self.client.post(self.file.url, json=fill(self.file.send, values))
        if answer.status_code != 200:
            raise ValueError(f"The bot answered with status {answer.status_code}")
        if len(answer.content) > MAX_BODY:
            raise ValueError("The reply was over 1 MB")
        data = answer.json()
        actions = pick(data, self.file.actions) if self.file.actions else []
        if not isinstance(actions, list):
            raise ValueError(f"{self.file.actions} is not a list")  # noqa: TRY004 - the bot is wrong, not our code
        return Reply(str(pick(data, self.file.reply)), [str(action) for action in actions])
