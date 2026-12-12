import pytest

from app.privacy import redact_sensitive
from app.translation import (
    GoogleTranslator,
    NoTranslator,
    TranslationService,
    TranslationUnavailable,
    build_translator,
)


class RecordingTranslator:
    provider = "fake"

    def __init__(self):
        self.calls = []

    def translate(self, texts, source, target):
        self.calls.append((list(texts), source, target))
        return [f"{target}:{t}" for t in texts]

    def status(self):
        return {"provider": self.provider}


def test_same_source_and_target_returns_input_untouched():
    rec = RecordingTranslator()
    assert TranslationService(rec).translate(["hi"], "en", "en") == ["hi"]
    assert rec.calls == []


def test_empty_strings_are_not_sent_to_provider():
    rec = RecordingTranslator()
    out = TranslationService(rec).translate(["", "  ", "Pot"], "en", "hi")
    assert out == ["", "  ", "hi:Pot"]
    assert rec.calls == [(["Pot"], "en", "hi")]


def test_repeat_translation_is_served_from_cache():
    rec = RecordingTranslator()
    svc = TranslationService(rec)
    svc.translate(["Pot"], "en", "te")
    assert svc.translate(["Pot"], "en", "te") == ["te:Pot"]
    assert len(rec.calls) == 1


def test_unsupported_language_is_rejected():
    with pytest.raises(ValueError):
        TranslationService(RecordingTranslator()).translate(["x"], "en", "fr")


def test_provider_segment_count_mismatch_is_an_error():
    class Short(RecordingTranslator):
        def translate(self, texts, source, target):
            return []
    with pytest.raises(TranslationUnavailable):
        TranslationService(Short()).translate(["a", "b"], "en", "hi")


def test_no_translator_raises_visible_error():
    with pytest.raises(TranslationUnavailable, match="turned off"):
        TranslationService(NoTranslator()).translate(["a"], "en", "hi")


def test_google_without_project_is_unavailable():
    with pytest.raises(TranslationUnavailable, match="GOOGLE_CLOUD_PROJECT"):
        GoogleTranslator(None).translate(["a"], "en", "hi")


class FakeGoogleClient:
    def __init__(self):
        self.request = None

    def translate_text(self, request):
        self.request = request

        class T:
            def __init__(self, s):
                self.translated_text = s
        class R:
            translations = [T("ok")]
        return R()


def test_google_request_is_redacted_before_leaving_the_process():
    client = FakeGoogleClient()
    g = GoogleTranslator("proj-1")
    g._client = client
    out = g.translate(["Call 98765 43210 or visit Flat 4B, MG Road"], "en", "hi")
    assert out == ["ok"]
    sent = client.request["contents"][0]
    assert "98765" not in sent and "MG Road" not in sent
    assert client.request["target_language_code"] == "hi"
    assert client.request["parent"] == "projects/proj-1/locations/global"


def test_build_translator_selects_provider():
    assert build_translator("none", "m", None).provider == "none"
    assert build_translator("google", "m", "p").provider == "google"
    assert build_translator("nllb", "m", None).provider == "nllb"
    with pytest.raises(ValueError):
        build_translator("deepl", "m", None)


@pytest.mark.parametrize("text, must_not_contain", [
    ("Call me on 98765 43210 tomorrow", "98765"),
    ("WhatsApp +91-98765-43210", "98765"),
    ("Ship to Flat 4B, MG Road, Jaipur 302001", "302001"),
    ("Deliver to 12 Park Street", "Park Street"),
])
def test_phone_and_address_are_redacted(text, must_not_contain):
    assert must_not_contain not in redact_sensitive(text)


@pytest.mark.parametrize("text", [
    "Block print with three colours",
    "Door handle on the lid",
    "Budget 1500 and deadline in March",
    "Gift for my mother, wrap nicely",
])
def test_ordinary_pottery_text_is_not_redacted(text):
    assert redact_sensitive(text) == text
