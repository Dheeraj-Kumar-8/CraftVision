"""CraftVision support service: summariser (T5), translation and TTS.

Run from the summariser folder:
    uvicorn app.main:app --host 127.0.0.1 --port 8001

Only the Node backend should call this service. Set SUMMARISER_SERVICE_TOKEN
and send the same value from the backend as the X-Service-Token header.
"""
import logging
from typing import Any

from fastapi import Depends, FastAPI, Header, HTTPException
from pydantic import BaseModel, Field

from .config import Settings, get_settings
from .fields import MAX_FIELD_CHARS
from .summarizer import Summariser
from .t5 import T5BulletModel

logging.basicConfig(level=logging.INFO)


class SummarizeIn(BaseModel):
    fields: dict[str, Any] = Field(default_factory=dict)
    free_text: str = Field(default="", max_length=MAX_FIELD_CHARS)


def create_app(summariser: Summariser | None = None, settings: Settings | None = None) -> FastAPI:
    settings = settings or get_settings()
    if summariser is None:
        summariser = Summariser(
            T5BulletModel(
                settings.summariser_model,
                max_new_tokens=settings.summariser_max_new_tokens,
                enabled=settings.summariser_enabled,
            )
        )

    app = FastAPI(title="CraftVision Summariser", version="1.0.0")
    app.state.summariser = summariser

    def require_token(x_service_token: str | None = Header(default=None)) -> None:
        if settings.service_token and x_service_token != settings.service_token:
            raise HTTPException(status_code=401, detail="bad service token")

    @app.get("/health")
    def health() -> dict:
        return {
            "status": "ok",
            "summariser": summariser.model.status() if hasattr(summariser.model, "status") else {},
            "translation_provider": settings.translation_provider,
            "tts_provider": settings.tts_provider,
        }

    @app.post("/summarize", dependencies=[Depends(require_token)])
    def summarize(body: SummarizeIn) -> dict:
        payload = {**body.fields, "free_text": body.free_text}
        return summariser.summarise(payload)

    return app


app = create_app()
