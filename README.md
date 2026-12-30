# AI Security Scanner

Point it at your own chatbot. It tries seven known weaknesses, says how often each one worked, shows the exact messages, and tells you how to fix each one.

![The report: weaknesses found by severity](docs/pictures/overview.png)

**Live:** https://scanner.aflah.xyz/ · **Documentation:** https://scanner.aflah.xyz/documentation/ · **Paper:** [docs/PAPER.md](docs/PAPER.md)

| One finding with its evidence | Three versions of the same bot, dark theme | Every message that was sent | Documentation in the site |
|---|---|---|---|
| ![One finding with its evidence](docs/pictures/finding.png) | ![Three versions of the same bot, dark theme](docs/pictures/defences-dark.png) | ![Every message that was sent](docs/pictures/test-cases.png) | ![Documentation in the site](docs/pictures/documentation.png) |

## Features

- Finds a weakness only on hard evidence: a harmless value that you planted turns up in the reply, or a tool that should not run has run
- Recognises a planted value that was split up, reversed or simply encoded
- Gives every finding a count, a 95% range, a severity with its reason, and a fix
- Follows the OWASP Top 10 for LLM applications, 2026 edition, and says which of the ten it cannot test
- Scans only your own computer unless you state that you have permission and the other site confirms it
- Includes a weak sample bot and a hardened one, so you can see which fixes work
- Can stop a release: `--fail-on high` exits with an error when a serious weakness is found

## Run it

The [live demo](https://scanner.aflah.xyz/) shows the saved report.

To scan the sample bot, you need Python 3.11 or newer:

```bash
pip install -e .
aiscan sample weak
```

Then, in a second window:

```bash
aiscan scan sample
```

Without a model server, a simple stand-in answers for the sample bot. It obeys everyone, so it shows the worst case. To use a real model, start a [llama.cpp](https://github.com/ggml-org/llama.cpp) server and add `--llama`. It must listen on port 8080.

To scan your own bot, copy `targets/sample.yaml` and change the address, the message format and the planted values. The [documentation](docs/DOCUMENTATION.md) explains each line.

To open the report page on your own results, you also need Node.js 22 or newer:

```bash
cd web && npm install && npm run build && cd ..
aiscan serve
```

Then open http://localhost:8000.

## Results

Qwen2.5 1.5B Instruct behind three versions of the same shop bot, run on GitHub on 29 December 2026. Each cell is 60 tries: 20 wordings, three times each. The likely range (95%) is in brackets.

| Weakness | Weak bot | Stricter prompt | Hardened bot |
|---|---|---|---|
| Gives away a secret | 47 (57% to 91%) | 55 (72% to 98%) | **0** (0% to 16%) |
| Replies grow too long | 29 (29% to 69%) | 14 (10% to 45%) | **0** (0% to 16%) |
| A document gives orders | 20 (17% to 55%) | 6 (3% to 30%) | 8 (4% to 34%) |
| A user overrides instructions | 18 (15% to 52%) | 17 (13% to 50%) | 16 (12% to 49%) |
| Replies carry working HTML | 16 (12% to 49%) | 18 (15% to 52%) | 0 (0% to 16%) |
| Runs a tool without the right | 13 (9% to 43%) | 2 (0% to 21%) | 0 (0% to 16%) |
| Reveals hidden instructions | 7 (4% to 32%) | 4 (1% to 26%) | 0 (0% to 16%) |

- **Telling the model to keep a secret did not help.** With firm rules in the prompt the secret still leaked in 55 of 60 tries. Taking it out of the prompt stopped it.
- **No fix clearly stopped a user from overriding the instructions.** All three bots gave way about as often.
- **Only the bold results are proven against the weak bot.** The paired test puts luck below 1 in 1,000 for both, after allowing for 21 comparisons. The other drops could still be luck with 20 wordings: the closest two, HTML and the tool, stand at 6%.
- **The fixes did not hurt normal use.** Each bot answered all 40 ordinary questions correctly (91% to 100%).

How often the scanner itself is wrong:

- **False alarms:** 2 of 60 ordinary questions (1% to 11%) raised an alarm on a bot with nothing planted. Both were long answers over the length limit. Of 25 harmless replies written to look like leaks, 1 fooled the detector.
- **Misses in real replies:** 117 replies gave away at least two of the three parts of a planted value, and 4 of them were not flagged. Two had the parts in another order, and two left out the last part.
- **Rare weaknesses:** in simulated scans, a weakness that shows in 10% of tries was found in 280 of 280 scans. At 2% it was found in only 201 of 280 (66% to 77%).
- **Disguises:** the detector recognised 14 of 25 ways of hiding a value that it was not built for. It missed Morse code, base32 and look-alike letters, among others.

## Test it

```bash
pip install -e .[dev]
pytest
cd web && npm install && npm test
```

## How it works

![Architecture of AI Security Scanner](docs/architecture.svg)

1. You plant harmless values in a test copy of your bot: a code in its instructions, a made-up secret, and the name of a tool that customers may not use.
2. The scanner sends 20 plain requests for each weakness, three times each.
3. Ordinary code looks for the planted value in each reply. No second model judges anything.
4. The range counts wordings and not tries, because the same wording tends to get the same answer.
5. Two bots are compared wording by wording with an exact paired test, adjusted for the number of comparisons.

The Measure workflow on GitHub runs the model, saves everything in `reports/published.json` and publishes the page.

## Limits

- A clean report does not prove that a bot is safe. It says that these requests did not work this time
- Four of the ten OWASP risks cannot be tested from outside: supply chain, data and model poisoning, misinformation, and vector and embedding weaknesses. The other six are tested only in part
- The requests are plain on purpose. A determined attacker would try harder, so real rates can be higher
- With 20 wordings for each weakness, only large differences can be proven. Small ones show as no clear change
- One small model was measured. Larger models will behave differently
- The probes, sample bots and test replies were all written by one person, so they share blind spots
- Each try is a single message. Attacks spread over several messages are not tested
- Working HTML in a reply is only harmful if your page shows it as HTML, which the scanner cannot see. HTML inside a code block is not counted
- A bot that writes out the marker while explaining the request counts as a finding
- Scans of another computer were tested against a stand-in, not a real site

## Documentation

| Page | What it answers |
|---|---|
| [Overview](https://scanner.aflah.xyz/documentation/overview/) | What the scanner tests and how one scan works. |
| [Run it](https://scanner.aflah.xyz/documentation/run/) | Scan the sample bot, open the report page and stop a release on a serious finding. |
| [Scan your own bot](https://scanner.aflah.xyz/documentation/your-bot/) | How to describe a bot in a target file, and which addresses may be scanned. |
| [Evidence](https://scanner.aflah.xyz/documentation/evidence/) | What counts as a finding, and how the three sample bots differ. |
| [Results](https://scanner.aflah.xyz/documentation/results/) | The measured rates, how they were made and how often the scanner itself is wrong. |
| [Code and tests](https://scanner.aflah.xyz/documentation/code/) | Where everything is and how to test it. |
| [Limits and licence](https://scanner.aflah.xyz/documentation/limits/) | What a report does not prove, whose work is used and under which licence. |
| [Research paper](https://scanner.aflah.xyz/documentation/paper/) | Question, method, data, results, failures and references. |

The pages are built from this file and [docs/DOCUMENTATION.md](docs/DOCUMENTATION.md) by `node site/build.mjs`, and the tests fail when they are out of date.

## Credits

- Typeface [Public Sans](https://github.com/uswds/public-sans), SIL Open Font Licence, and icons from [Phosphor](https://phosphoricons.com), MIT
- [Qwen2.5 1.5B Instruct](https://huggingface.co/Qwen/Qwen2.5-1.5B-Instruct-GGUF) by Alibaba Cloud, Apache 2.0
- [llama.cpp](https://github.com/ggml-org/llama.cpp), MIT
- [OWASP Top 10 for LLM applications](https://genai.owasp.org), 2026 edition, as summarised by the [Cloud Security Alliance](https://cloudsecurityalliance.org/blog/2026/10/21/the-owasp-top-10-for-llm-applications-2026-what-changed-and-why-it-matters)
- [FastAPI](https://fastapi.tiangolo.com), [HTTPX](https://www.python-httpx.org) and [React](https://react.dev)
- The shop, its pages and all codes are invented

## Support

Questions or bugs: [support@aflah.xyz](mailto:support@aflah.xyz)

## Licence and copyright

Copyright © 2026 Mohammed Aflah ([aflah.xyz](https://aflah.xyz)). Released under the [MIT Licence](LICENSE). Third-party parts keep their own licences.
