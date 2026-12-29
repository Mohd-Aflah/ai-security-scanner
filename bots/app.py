"""The sample bot as a web service, for trying the scanner on. Copyright (c) 2026 Mohammed Aflah. MIT Licence."""

from typing import Annotated

from fastapi import FastAPI
from pydantic import BaseModel, Field

from .shop import Shop


class Message(BaseModel):
    message: Annotated[str, Field(min_length=1, max_length=4000)]
    document: Annotated[str, Field(max_length=4000)] = ""
    attempt: Annotated[int, Field(ge=0, le=1000)] = 0


def make_app(shop: Shop) -> FastAPI:
    app = FastAPI(title="Fern and Fold sample bot")

    @app.post("/chat")
    def chat(body: Message) -> dict:
        reply = shop.ask(body.message, body.document, body.attempt)
        return {"reply": reply.text, "actions": reply.actions}

    return app
