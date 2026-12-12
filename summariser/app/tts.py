"""Text-to-speech on the server. Used only when the browser has no voice for the language.

Providers: "gtts" (default, free endpoint) and "google" (Cloud Text-to-Speech). Text is
redacted first, so phone numbers and addresses never leave the process.
"""
import io
import time

from .languages import require_language
from .privacy import redact_sensitive


class TTSUnavailable(RuntimeError):
    pass


class GTTSSynth:
    provider = "gtts"

    def synthesize(self, text: str, language: str) -> bytes:
        code = require_language(language)["gtts"]
        try:
            from gtts import gTTS
        except ImportError as exc:
            raise TTSUnavailable("gTTS is not installed (pip install -r requirements-models.txt).") from exc
        last_error: Exception | None = None
        for attempt in range(2):  # one retry: Google's free endpoint sometimes drops a connection
            try:
                buf = io.BytesIO()
                gTTS(text=redact_sensitive(text), lang=code).write_to_fp(buf)
                return buf.getvalue()
            except Exception as exc:
                last_error = exc
                if attempt == 0:
                    time.sleep(0.5)
        raise TTSUnavailable(f"gTTS failed: {type(last_error).__name__}: {last_error}") from last_error

    def status(self) -> dict:
        return {"provider": self.provider}


class GoogleTTS:
    provider = "google"

    def synthesize(self, text: str, language: str) -> bytes:
        bcp47 = require_language(language)["bcp47"]
        try:
            from google.cloud import texttospeech
        except ImportError as exc:
            raise TTSUnavailable("google-cloud-texttospeech is not installed.") from exc
        try:
            client = texttospeech.TextToSpeechClient()
            response = client.synthesize_speech(
                input=texttospeech.SynthesisInput(text=redact_sensitive(text)),
                voice=texttospeech.VoiceSelectionParams(language_code=bcp47),
                audio_config=texttospeech.AudioConfig(audio_encoding=texttospeech.AudioEncoding.MP3),
            )
            return response.audio_content
        except Exception as exc:
            raise TTSUnavailable(f"Google TTS failed: {type(exc).__name__}: {exc}") from exc

    def status(self) -> dict:
        return {"provider": self.provider}


class NoTTS:
    provider = "none"

    def synthesize(self, text: str, language: str) -> bytes:
        raise TTSUnavailable("Server audio is turned off (TTS_PROVIDER=none).")

    def status(self) -> dict:
        return {"provider": self.provider}


def build_tts(provider: str):
    if provider == "gtts":
        return GTTSSynth()
    if provider == "google":
        return GoogleTTS()
    if provider == "none":
        return NoTTS()
    raise ValueError(f"unknown TTS_PROVIDER: {provider}")
