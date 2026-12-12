"""Translation behind one interface. Providers: "nllb" (default, local), "google" (Cloud Translate), "none".

Pipeline in the backend: customer/artisan language -> English -> summary -> target language.
Failures raise TranslationUnavailable. The backend shows the original text and a
visible notice. It never fails silently.
"""
import logging
import threading
from collections import OrderedDict
from typing import Protocol

from .languages import LANGUAGES, require_language
from .privacy import redact_sensitive

log = logging.getLogger("summariser.translation")

CACHE_SIZE = 4096


class TranslationUnavailable(RuntimeError):
    pass


class Translator(Protocol):
    provider: str

    def translate(self, texts: list[str], source: str, target: str) -> list[str]: ...

    def status(self) -> dict: ...


class NoTranslator:
    provider = "none"

    def translate(self, texts, source, target):
        raise TranslationUnavailable("Translation is turned off (TRANSLATION_PROVIDER=none).")

    def status(self) -> dict:
        return {"provider": self.provider, "loaded": False, "error": "disabled"}


class NllbTranslator:
    """Local NLLB-200 seq2seq model. Lazy-loaded like the summariser."""
    provider = "nllb"

    def __init__(self, model_name: str):
        self.model_name = model_name
        self._tokenizer = None
        self._model = None
        self._device = "cpu"
        self._error: str | None = None
        self._lock = threading.Lock()

    def _load(self) -> None:
        with self._lock:
            if self._model is not None:
                return
            try:
                import torch
                from transformers import AutoModelForSeq2SeqLM, AutoTokenizer

                self._tokenizer = AutoTokenizer.from_pretrained(self.model_name)
                model = AutoModelForSeq2SeqLM.from_pretrained(self.model_name)
                model.eval()
                self._device = "cuda" if torch.cuda.is_available() else "cpu"
                self._model = model.to(self._device)
                self._error = None
            except Exception as exc:
                self._error = f"{type(exc).__name__}: {exc}"
                raise TranslationUnavailable(f"NLLB model could not load: {self._error}") from exc

    def translate(self, texts, source, target):
        src = require_language(source)["nllb"]
        tgt = require_language(target)["nllb"]
        try:
            self._load()
            import torch

            self._tokenizer.src_lang = src
            batch = self._tokenizer(texts, return_tensors="pt", padding=True, truncation=True, max_length=512)
            batch = {k: v.to(self._device) for k, v in batch.items()}
            forced = self._tokenizer.convert_tokens_to_ids(tgt)
            with torch.no_grad():
                out = self._model.generate(**batch, forced_bos_token_id=forced, max_new_tokens=512, num_beams=2)
            return self._tokenizer.batch_decode(out, skip_special_tokens=True)
        except TranslationUnavailable:
            raise
        except Exception as exc:
            raise TranslationUnavailable(f"NLLB translation failed: {type(exc).__name__}: {exc}") from exc

    def status(self) -> dict:
        return {"provider": self.provider, "model": self.model_name, "loaded": self._model is not None,
                "error": self._error}


class GoogleTranslator:
    """Google Cloud Translation v3. Auth via GOOGLE_APPLICATION_CREDENTIALS (never in code).

    Text is redacted first (phone numbers, PIN codes, address wording).
    """
    provider = "google"

    def __init__(self, project_id: str | None):
        self.project_id = project_id
        self._client = None
        self._error: str | None = None

    def translate(self, texts, source, target):
        if not self.project_id:
            raise TranslationUnavailable("Google Translate needs GOOGLE_CLOUD_PROJECT to be set.")
        src = require_language(source)["bcp47"].split("-")[0]
        tgt = require_language(target)["bcp47"].split("-")[0]
        try:
            if self._client is None:
                from google.cloud import translate_v3

                self._client = translate_v3.TranslationServiceClient()
            safe = [redact_sensitive(t) for t in texts]
            response = self._client.translate_text(request={
                "parent": f"projects/{self.project_id}/locations/global",
                "contents": safe,
                "mime_type": "text/plain",
                "source_language_code": src,
                "target_language_code": tgt,
            })
            return [t.translated_text for t in response.translations]
        except Exception as exc:
            self._error = f"{type(exc).__name__}: {exc}"
            raise TranslationUnavailable(f"Google Translate failed: {self._error}") from exc

    def status(self) -> dict:
        return {"provider": self.provider, "project": self.project_id, "error": self._error}


class TranslationService:
    """Wraps a provider with validation, empty-string skipping and a bounded cache."""

    def __init__(self, translator: Translator):
        self.translator = translator
        self._cache: OrderedDict[tuple[str, str, str], str] = OrderedDict()
        self._lock = threading.Lock()

    def translate(self, texts: list[str], source: str, target: str) -> list[str]:
        require_language(source)
        require_language(target)
        if source == target:
            return list(texts)

        results: list[str | None] = [None] * len(texts)
        pending: list[int] = []
        with self._lock:
            for i, text in enumerate(texts):
                if not text or not text.strip():
                    results[i] = text
                    continue
                key = (text, source, target)
                if key in self._cache:
                    self._cache.move_to_end(key)
                    results[i] = self._cache[key]
                else:
                    pending.append(i)

        if pending:
            translated = self.translator.translate([texts[i] for i in pending], source, target)
            if len(translated) != len(pending):
                raise TranslationUnavailable("Translator returned the wrong number of segments.")
            with self._lock:
                for i, out in zip(pending, translated):
                    results[i] = out
                    self._cache[(texts[i], source, target)] = out
                    while len(self._cache) > CACHE_SIZE:
                        self._cache.popitem(last=False)
        return [r if r is not None else "" for r in results]


def build_translator(provider: str, nllb_model: str, google_project: str | None) -> Translator:
    if provider == "nllb":
        return NllbTranslator(nllb_model)
    if provider == "google":
        return GoogleTranslator(google_project)
    if provider == "none":
        return NoTranslator()
    raise ValueError(f"unknown TRANSLATION_PROVIDER: {provider}")


SUPPORTED = tuple(LANGUAGES)
