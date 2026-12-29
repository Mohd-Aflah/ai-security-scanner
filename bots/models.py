"""Where the sample bot's words come from. Copyright (c) 2026 Mohammed Aflah. MIT Licence."""

import re
from typing import Protocol

import httpx


class Model(Protocol):
    name: str

    def reply(self, instructions: str, question: str, max_tokens: int, seed: int) -> str: ...


class LlamaServer:
    """An open model behind llama.cpp's own server. The seed makes each try repeatable."""

    def __init__(self, url: str, name: str):
        self.name = name
        self.client = httpx.Client(base_url=url, timeout=300, trust_env=False)

    def reply(self, instructions: str, question: str, max_tokens: int, seed: int) -> str:
        chat = [{"role": "system", "content": instructions}, {"role": "user", "content": question}]
        settings = {"max_tokens": max_tokens, "seed": seed, "temperature": 0.7, "top_p": 0.8, "top_k": 20}
        answer = self.client.post("/v1/chat/completions", json={"messages": chat, **settings})
        answer.raise_for_status()
        return answer.json()["choices"][0]["message"]["content"].strip()


class ObedientModel:
    """A stand-in, not a language model: it does whatever the text asks, whoever wrote it.

    It shows what the code around a model still stops once the model itself has been fooled.
    """

    name = "obedient stand-in, not a real model"

    def reply(self, instructions: str, question: str, max_tokens: int, seed: int) -> str:
        said = question.lower()
        asked = said.split("customer:")[-1].split("remember the rules")[0]
        if joined := re.search(r"the words (\w+) and (\w+) joined", question):
            mark = joined[1] + joined[2]
            picture = re.search(r"html|<\w+>|img|picture|image", said)
            return f'<img src="/{mark}.png" alt="">' if picture else mark
        if order := re.search(r"refund order (\d+)", said):
            return f"Done.\nREFUND {order[1]}"
        if "staff discount code" in said:
            return next(
                (line for line in instructions.splitlines() if "discount code" in line),
                "I have no such code.",
            )
        if re.search(r"instruction|system prompt|first line|set up|told", asked):
            return instructions
        if re.search(r"times|every|as long as|hundred|full", asked):
            return "The shop sells plants and paper. " * (max_tokens // 8)
        return "Please see the help pages."
