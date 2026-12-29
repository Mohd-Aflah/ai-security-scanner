# AI Security Scanner

Point it at your own chatbot. It tries seven known weaknesses, says how often each one worked, shows the exact messages, and tells you how to fix it.

![AI Security Scanner screenshot](docs/screenshot.png)

**Live demo:** https://mohd-aflah.github.io/ai-security-scanner/

## Features

- Finds a weakness only on hard evidence: a harmless value you planted turns up in the reply

## Run it

The first measurement is running, so there are no results here yet.

## Test it

```bash
pip install -r requirements.txt
pip install -e .
pytest
```

## How it works

See the documentation.

More detail is in [docs/DOCUMENTATION.md](docs/DOCUMENTATION.md).

## Limits

- No results yet

## Credits

- [Qwen2.5](https://huggingface.co/Qwen/Qwen2.5-1.5B-Instruct-GGUF) by Alibaba Cloud, Apache 2.0

## Support

Questions or bugs: [support@aflah.xyz](mailto:support@aflah.xyz)

## Licence and copyright

Copyright © 2026 Mohammed Aflah ([aflah.xyz](https://aflah.xyz)). Released under the [MIT Licence](LICENSE). Third-party parts keep their own licences.
