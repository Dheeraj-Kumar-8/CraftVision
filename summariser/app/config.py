"""Runtime settings, read from environment variables (see ../.env.example)."""
import os
from dataclasses import dataclass


def _bool(name: str, default: bool) -> bool:
    return os.getenv(name, "true" if default else "false").strip().lower() in ("1", "true", "yes", "on")


@dataclass(frozen=True)
class Settings:
    # Summariser (T5)
    summariser_model: str
    summariser_enabled: bool
    summariser_max_new_tokens: int
    summariser_num_beams: int
    # Translation: "nllb" | "google" | "none"
    translation_provider: str
    nllb_model: str
    google_project: str | None
    # Text-to-speech: "gtts" | "google" | "none"
    tts_provider: str
    # Shared secret that the Node backend sends in the X-Service-Token header.
    # Empty = no check (only acceptable while bound to 127.0.0.1).
    service_token: str


def get_settings() -> Settings:
    return Settings(
        summariser_model=os.getenv("SUMMARISER_MODEL", "google/flan-t5-base"),
        summariser_enabled=_bool("SUMMARISER_ENABLED", True),
        summariser_max_new_tokens=int(os.getenv("SUMMARISER_MAX_NEW_TOKENS", "160")),
        summariser_num_beams=int(os.getenv("SUMMARISER_NUM_BEAMS", "1")),
        translation_provider=os.getenv("TRANSLATION_PROVIDER", "nllb").strip().lower(),
        nllb_model=os.getenv("NLLB_MODEL", "facebook/nllb-200-distilled-600M"),
        google_project=os.getenv("GOOGLE_CLOUD_PROJECT") or None,
        tts_provider=os.getenv("TTS_PROVIDER", "gtts").strip().lower(),
        service_token=os.getenv("SUMMARISER_SERVICE_TOKEN", ""),
    )
