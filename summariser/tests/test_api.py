from fastapi.testclient import TestClient

from app.config import Settings
from app.main import create_app
from app.summarizer import Summariser
from tests.fakes import FakeModel, GOOD_REQUEST


def settings(token=""):
    return Settings(
        summariser_model="fake", summariser_enabled=True, summariser_max_new_tokens=10, summariser_num_beams=1,
        translation_provider="none", nllb_model="fake", google_project=None,
        tts_provider="none", service_token=token,
    )


def client(token=""):
    app = create_app(summariser=Summariser(FakeModel(available=False)), settings=settings(token))
    return TestClient(app)


def test_health_reports_providers():
    body = client().get("/health").json()
    assert body["status"] == "ok"
    assert body["translation"]["provider"] == "none"


def test_summarize_returns_contract_shape():
    res = client().post("/summarize", json={"fields": GOOD_REQUEST, "free_text": ""})
    assert res.status_code == 200
    body = res.json()
    assert set(body) >= {"title", "bullets", "missing_info", "language", "source", "cached"}
    assert body["language"] == "en"
    assert all(set(b) == {"label", "text"} for b in body["bullets"])


def test_service_token_is_enforced_when_configured():
    c = client(token="s3cret")
    assert c.post("/summarize", json={"fields": GOOD_REQUEST}).status_code == 401
    assert c.post("/summarize", json={"fields": GOOD_REQUEST}, headers={"X-Service-Token": "wrong"}).status_code == 401
    assert c.post("/summarize", json={"fields": GOOD_REQUEST}, headers={"X-Service-Token": "s3cret"}).status_code == 200


def test_free_text_longer_than_limit_is_rejected():
    res = client().post("/summarize", json={"fields": {}, "free_text": "x" * 5000})
    assert res.status_code == 422
