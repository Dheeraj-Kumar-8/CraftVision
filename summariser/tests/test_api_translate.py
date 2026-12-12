from fastapi.testclient import TestClient

from app.config import Settings
from app.main import create_app
from app.summarizer import Summariser
from app.translation import NoTranslator, TranslationService
from tests.fakes import FakeModel


def _client(translator):
    settings = Settings(
        summariser_model="fake", summariser_enabled=False, summariser_max_new_tokens=10, summariser_num_beams=1,
        translation_provider="fake", nllb_model="fake", google_project=None,
        tts_provider="none", service_token="",
    )
    app = create_app(summariser=Summariser(FakeModel(available=False)), settings=settings,
                     translation=TranslationService(translator))
    return TestClient(app)


class Echo:
    provider = "echo"

    def translate(self, texts, source, target):
        return [f"[{target}] {t}" for t in texts]

    def status(self):
        return {"provider": self.provider}


def test_translate_endpoint_returns_translations():
    res = _client(Echo()).post("/translate", json={"texts": ["Pot"], "source": "en", "target": "te"})
    assert res.status_code == 200
    assert res.json()["translations"] == ["[te] Pot"]


def test_translate_endpoint_rejects_unknown_language():
    res = _client(Echo()).post("/translate", json={"texts": ["Pot"], "source": "en", "target": "xx"})
    assert res.status_code == 422


def test_provider_outage_is_a_visible_503():
    res = _client(NoTranslator()).post("/translate", json={"texts": ["Pot"], "source": "en", "target": "hi"})
    assert res.status_code == 503
    assert "turned off" in res.json()["detail"]


def test_too_many_texts_is_rejected():
    res = _client(Echo()).post("/translate", json={"texts": ["a"] * 51, "source": "en", "target": "hi"})
    assert res.status_code == 422
