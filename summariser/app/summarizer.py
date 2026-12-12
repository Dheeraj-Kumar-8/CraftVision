"""Turns a request into bullets: T5 -> number guardrail -> single-field retry -> template.

Order for each field:
  1. Bullet from the full-request T5 call, if it passes the number guardrail.
  2. Otherwise regenerate that bullet from its field alone, and check again.
  3. Otherwise a templated bullet from the form field.
Empty fields become "Not specified: <field>" and are added to missing_info.
"""
import hashlib
import json
import threading
from collections import OrderedDict

from .fields import FIELDS, normalise_request
from .formatter import (
    Bullet,
    clip_to_words,
    build_title,
    missing_entry,
    not_specified,
    templated_bullet,
)
from .guardrail import numbers_match
from .prompting import build_prompt, parse_bullets
from .t5 import ModelUnavailable

CACHE_VERSION = "v1"


class Summariser:
    def __init__(self, model, cache_size: int = 512):
        self.model = model
        self._cache: OrderedDict[str, dict] = OrderedDict()
        self._cache_size = cache_size
        self._lock = threading.Lock()
        self.last_error: str | None = None

    # ── helpers ────────────────────────────────────────────────────────────
    def _cache_key(self, req: dict[str, str]) -> str:
        blob = json.dumps({"req": req, "model": self.model.model_name, "v": CACHE_VERSION}, sort_keys=True)
        return hashlib.sha256(blob.encode("utf-8")).hexdigest()

    def _cache_get(self, key: str) -> dict | None:
        with self._lock:
            if key in self._cache:
                self._cache.move_to_end(key)
                return self._cache[key]
        return None

    def _cache_put(self, key: str, value: dict) -> None:
        with self._lock:
            self._cache[key] = value
            self._cache.move_to_end(key)
            while len(self._cache) > self._cache_size:
                self._cache.popitem(last=False)

    def _model_text(self, prompt: str) -> str | None:
        """Run the model. Returns None on failure, so the caller can use the template."""
        try:
            return self.model.generate(prompt)
        except ModelUnavailable as exc:
            self.last_error = str(exc)
            return None

    @staticmethod
    def _passes(bullet: Bullet | None, field_value: str) -> bool:
        if bullet is None or not bullet.text.strip():
            return False
        # Check numbers in the bullet against the field's own value (stricter than the whole request).
        return numbers_match(bullet.render(), field_value)

    # ── public ─────────────────────────────────────────────────────────────
    def summarise(self, payload: dict) -> dict:
        req = normalise_request(payload)
        key = self._cache_key(req)
        cached = self._cache_get(key)
        if cached is not None:
            return {**cached, "cached": True}

        model_ready = self.model.available()
        source = "t5" if model_ready else "template"
        model_bullets: dict[str, str] = {}
        if model_ready:
            text = self._model_text(build_prompt(req))
            if text is None:
                source = "template"
            else:
                model_bullets = parse_bullets(text)

        bullets: list[dict] = []
        missing: list[str] = []
        for spec in FIELDS:
            value = req.get(spec.key, "")
            if not value:
                missing.append(missing_entry(spec))
                bullets.append(not_specified(spec).as_dict())
                continue

            chosen: Bullet | None = None
            candidate = model_bullets.get(spec.label.lower())
            if candidate:
                chosen = Bullet(spec.label, candidate)
                if not self._passes(chosen, value):
                    # Guardrail failed: regenerate this bullet from its field alone, once.
                    chosen = None
                    if source == "t5":
                        retry_text = self._model_text(build_prompt(req, only_key=spec.key))
                        retry = parse_bullets(retry_text).get(spec.label.lower()) if retry_text else None
                        if retry and self._passes(Bullet(spec.label, retry), value):
                            chosen = Bullet(spec.label, retry)
            if chosen is None:
                chosen = templated_bullet(spec, value)
                if source == "t5":
                    source = "t5+template"
            chosen = clip_to_words(chosen)
            bullets.append(chosen.as_dict())

        result = {
            "title": build_title(req),
            "bullets": bullets,
            "missing_info": missing,
            "language": "en",
            "source": source,
        }
        if source.startswith("t5"):
            self._cache_put(key, result)  # pure-template results are not cached, so a later model load is used
        return {**result, "cached": False}
