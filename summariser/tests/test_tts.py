import pytest
from fastapi.testclient import TestClient

from app.config import Settings
from app.main import create_app
from app.summarizer import Summariser
from app.translation import NoTranslator, TranslationService
from app.tts import GTTSSynth, NoTTS, TTSUnavailable, build_tts
from tests.fakes import FakeModel


class FakeTTS:
    provider = "fake"

    def __init__(self):
        self.seen = []

    def synthesize(self, text, language):
        self.seen.append((text, language))
        return b"ID3-fake-mp3"

    def status(self):
        return {"provider": self.provider}


def _client(tts):
    settings = Settings(
        summariser_model="fake", summariser_enabled=False, summariser_max_new_tokens=10, summariser_num_beams=1,
        translation_provider="none", nllb_model="fake", google_project=None,
        tts_provider="fake", service_token="",
    )
    app = create_app(summariser=Summariser(FakeModel(available=False)), settings=settings,
                     translation=TranslationService(NoTranslator()), tts=tts)
    return TestClient(app)


def test_tts_returns_mp3_bytes_for_supported_language():
    fake = FakeTTS()
    res = _client(fake).post("/tts", json={"text": "Size: 18 inch tall", "language": "te"})
    assert res.status_code == 200
    assert res.headers["content-type"] == "audio/mpeg"
    assert res.content == b"ID3-fake-mp3"
    assert fake.seen == [("Size: 18 inch tall", "te")]


def test_tts_unsupported_language_is_422():
    assert _client(FakeTTS()).post("/tts", json={"text": "x", "language": "fr"}).status_code == 422


def test_tts_disabled_is_visible_503():
    res = _client(NoTTS()).post("/tts", json={"text": "x", "language": "hi"})
    assert res.status_code == 503
    assert "turned off" in res.json()["detail"]


def test_gtts_missing_package_is_reported_not_silent(monkeypatch):
    import builtins
    real_import = builtins.__import__

    def no_gtts(name, *a, **k):
        if name == "gtts":
            raise ImportError("no gtts")
        return real_import(name, *a, **k)
    monkeypatch.setattr(builtins, "__import__", no_gtts)
    with pytest.raises(TTSUnavailable, match="gTTS is not installed"):
        GTTSSynth().synthesize("hello", "hi")


def test_build_tts_selects_provider_and_rejects_unknown():
    assert build_tts("gtts").provider == "gtts"
    assert build_tts("none").provider == "none"
    with pytest.raises(ValueError):
        build_tts("polly")
