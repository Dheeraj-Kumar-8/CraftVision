"""CraftVision support service: summariser (T5), translation and TTS.

Run from the summariser folder:
    uvicorn app.main:app --host 127.0.0.1 --port 8001

Only the Node backend should call this service. Set SUMMARISER_SERVICE_TOKEN
and send the same value from the backend as the X-Service-Token header.
"""
import logging
from typing import Any

from fastapi import Depends, FastAPI, Header, HTTPException
from fastapi.responses import Response
from pydantic import BaseModel, Field

from .config import Settings, get_settings
from .fields import MAX_FIELD_CHARS
from .languages import LANGUAGES
from .summarizer import Summariser
from .t5 import T5BulletModel
from .translation import TranslationService, TranslationUnavailable, build_translator
from .tts import TTSUnavailable, build_tts

logging.basicConfig(level=logging.INFO)


class SummarizeIn(BaseModel):
    fields: dict[str, Any] = Field(default_factory=dict)
    free_text: str = Field(default="", max_length=MAX_FIELD_CHARS)


class TTSIn(BaseModel):
    text: str = Field(min_length=1, max_length=1000)
    language: str


class TranslateIn(BaseModel):
    texts: list[str] = Field(min_length=1, max_length=50)
    source: str
    target: str


MAX_TRANSLATE_CHARS = 2000


def create_app(
    summariser: Summariser | None = None,
    settings: Settings | None = None,
    translation: TranslationService | None = None,
    tts=None,
) -> FastAPI:
    settings = settings or get_settings()
    if summariser is None:
        summariser = Summariser(
            T5BulletModel(
                settings.summariser_model,
                max_new_tokens=settings.summariser_max_new_tokens,
                enabled=settings.summariser_enabled,
                num_beams=settings.summariser_num_beams,
            )
        )
    if translation is None:
        translation = TranslationService(
            build_translator(settings.translation_provider, settings.nllb_model, settings.google_project)
        )

    if tts is None:
        tts = build_tts(settings.tts_provider)

    app = FastAPI(title="CraftVision Summariser", version="1.0.0")
    app.state.summariser = summariser
    app.state.translation = translation

    def require_token(x_service_token: str | None = Header(default=None)) -> None:
        if settings.service_token and x_service_token != settings.service_token:
            raise HTTPException(status_code=401, detail="bad service token")

    @app.get("/health")
    def health() -> dict:
        return {
            "status": "ok",
            "summariser": summariser.model.status() if hasattr(summariser.model, "status") else {},
            "translation": translation.translator.status(),
            "tts": tts.status(),
        }

    @app.post("/summarize", dependencies=[Depends(require_token)])
    def summarize(body: SummarizeIn) -> dict:
        payload = {**body.fields, "free_text": body.free_text}
        return summariser.summarise(payload)

    @app.post("/translate", dependencies=[Depends(require_token)])
    def translate(body: TranslateIn) -> dict:
        if body.source not in LANGUAGES or body.target not in LANGUAGES:
            raise HTTPException(status_code=422, detail="unsupported language code")
        if any(len(t) > MAX_TRANSLATE_CHARS for t in body.texts):
            raise HTTPException(status_code=422, detail="text too long")
        try:
            out = translation.translate(body.texts, body.source, body.target)
        except TranslationUnavailable as exc:
            # 503 so the backend can show the original text with a visible notice
            raise HTTPException(status_code=503, detail=str(exc))
        return {"translations": out, "source": body.source, "target": body.target,
                "provider": translation.translator.provider}

    @app.post("/tts", dependencies=[Depends(require_token)])
    def speak(body: TTSIn) -> Response:
        if body.language not in LANGUAGES:
            raise HTTPException(status_code=422, detail="unsupported language code")
        try:
            audio = tts.synthesize(body.text, body.language)
        except TTSUnavailable as exc:
            raise HTTPException(status_code=503, detail=str(exc))
        return Response(content=audio, media_type="audio/mpeg")

    return app


app = create_app()
