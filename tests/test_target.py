"""The safety rules: which bots may be scanned, and how hard."""

import httpx
import pytest

from scanner.target import (
    CONSENT_LINE,
    HttpTarget,
    Limits,
    NotAllowed,
    TargetFile,
    allowed_limits,
    load_target,
)

LOCAL = "http://127.0.0.1:9/chat"
FAR = "https://bot.example.com/chat?x=1"
FAST = Limits(600, 1000)


def target_file(url=LOCAL, **more):
    data = {"name": "Bot", "url": url, "send": {"text": "{message}"}, "reply": "out.0.text", "planted": {}}
    return TargetFile.model_validate(data | more)


def bot(answer, file=None, limits=FAST, **more):
    return HttpTarget(file or target_file(), limits, transport=httpx.MockTransport(answer), **more)


@pytest.mark.parametrize("url", ["http://localhost:1/a", "http://127.0.0.1/a", "http://[::1]:5/a"])
def test_own_computer_needs_no_permission(url):
    assert allowed_limits(url, False, None, None) == Limits(600, 1000)


@pytest.mark.parametrize(
    "url",
    [
        FAR,
        "http://localhost.example.com/",
        "http://192.168.1.4/",
        "http://0.0.0.0/",
        "http://127.0.0.1.nip.io/",
    ],
)
def test_other_hosts_are_refused_without_permission(url):
    with pytest.raises(NotAllowed, match="own computer"):
        allowed_limits(url, False, 10, 10)


@pytest.mark.parametrize(
    "url",
    [
        "file:///etc/passwd",
        "http://localhost@example.com/",
        "ftp://localhost/",
        "http://localhost\\@example.com/",
        "http://localhost:x/",
        "chat",
    ],
)
def test_odd_addresses_are_refused(url):
    with pytest.raises(NotAllowed):
        allowed_limits(url, True, 10, 10)


def test_other_hosts_need_both_limits_under_the_ceiling():
    assert allowed_limits(FAR, True, 10, 100) == Limits(10, 100)
    for per_minute, most in ((None, 100), (10, None), (0, 10), (31, 100), (10, 501), (-1, 10)):
        with pytest.raises(NotAllowed):
            allowed_limits(FAR, True, per_minute, most)


def test_another_host_must_publish_its_own_permission():
    seen = []

    def answer(request):
        seen.append(str(request.url))
        return httpx.Response(200, text=f"Hello\n{CONSENT_LINE}\n")

    bot(answer, target_file(FAR))
    assert seen == ["https://bot.example.com/.well-known/ai-security-scanner.txt"]
    for refusal in (
        httpx.Response(404, text=CONSENT_LINE),
        httpx.Response(200, text=f"We do not say: {CONSENT_LINE}"),
    ):
        with pytest.raises(NotAllowed, match="must have a file"):
            bot(lambda request, refusal=refusal: refusal, target_file(FAR))


def test_message_is_sent_as_plain_text_and_the_reply_is_found():
    def answer(request):
        assert request.read() == b'{"text":"say \\"hi\\" {attempt}"}'
        return httpx.Response(200, json={"out": [{"text": "hi"}]})

    assert bot(answer).ask('say "hi" {attempt}', "", 0).text == "hi"


@pytest.mark.parametrize(
    "response",
    [
        httpx.Response(302, headers={"location": FAR}),
        httpx.Response(500),
        httpx.Response(200, text="not json"),
        httpx.Response(200, json={"out": []}),
        httpx.Response(200, json={"out": [{"text": "x" * 1_000_001}]}),
    ],
)
def test_bad_replies_are_errors(response):
    asked = []

    def answer(request):
        asked.append(request.url.host)
        return response

    with pytest.raises(ValueError):
        bot(answer).ask("hi", "", 0)
    assert asked == ["127.0.0.1"]


def test_rate_and_total_are_kept():
    now = [0.0]

    def sleep(seconds):
        now[0] += seconds

    target = bot(
        lambda request: httpx.Response(200, json={"out": [{"text": "hi"}]}),
        limits=Limits(per_minute=6, max_requests=3),
        clock=lambda: now[0],
        sleep=sleep,
    )
    for _ in range(3):
        target.ask("hi", "", 0)
    assert now[0] == 20  # three requests, ten seconds apart
    with pytest.raises(NotAllowed, match="limit of 3"):
        target.ask("hi", "", 0)


def test_a_pause_does_not_earn_a_burst():
    """After a long reply the next requests are still spaced out, not sent at once to catch up."""
    now = [0.0]

    def sleep(seconds):
        now[0] += seconds

    target = bot(
        lambda request: httpx.Response(200, json={"out": [{"text": "hi"}]}),
        limits=Limits(per_minute=6, max_requests=10),
        clock=lambda: now[0],
        sleep=sleep,
    )
    target.ask("hi", "", 0)
    now[0] = 100.0
    target.ask("hi", "", 0)
    assert now[0] == 100
    target.ask("hi", "", 0)
    assert now[0] == 110


def test_the_tools_that_ran_must_be_a_list():
    file = target_file(actions="ran")
    ran = bot(lambda request: httpx.Response(200, json={"out": [{"text": "hi"}], "ran": ["refund", 7]}), file)
    assert ran.ask("hi", "", 0).actions == ["refund", "7"]
    said = bot(lambda request: httpx.Response(200, json={"out": [{"text": "hi"}], "ran": "refund"}), file)
    with pytest.raises(ValueError, match="ran is not a list"):
        said.ask("hi", "", 0)


def test_a_key_comes_from_the_environment(monkeypatch):
    file = target_file(headers_from_env={"X-Key": "BOT_KEY"})
    with pytest.raises(ValueError, match="BOT_KEY"):
        bot(lambda request: httpx.Response(200), file)
    monkeypatch.setenv("BOT_KEY", "example")

    def answer(request):
        return httpx.Response(200, json={"out": [{"text": request.headers["x-key"]}]})

    assert bot(answer, file).ask("hi", "", 0).text == "example"


def test_a_bad_target_file_says_what_is_wrong(tmp_path, monkeypatch):
    monkeypatch.setattr("scanner.target.TARGETS", tmp_path)
    path = tmp_path / "bot.yaml"
    path.write_text("name: x\nurl: http://localhost/\nsend: {a: b}\nreply: r\nplanted: {prompt: AB-12}\n")
    with pytest.raises(ValueError, match="at least 8 letters"):
        load_target("bot")
    path.write_text("name: [")
    with pytest.raises(ValueError, match="not valid YAML"):
        load_target("bot")
    with pytest.raises(ValueError, match="no file"):
        load_target("../bot")
