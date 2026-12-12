"""Lazy-loaded Hugging Face seq2seq model (T5 / flan-t5 / a fine-tuned T5).

The model is loaded on first use, in whichever thread calls it. If loading or
generation fails, the error is kept and the caller gets ModelUnavailable, so the
summariser falls back to templated bullets. A failed load is retried after
RETRY_SECONDS, so a model that is still downloading can come up later.
"""
import logging
import threading
import time

log = logging.getLogger("summariser.t5")

RETRY_SECONDS = 300


class ModelUnavailable(RuntimeError):
    pass


class T5BulletModel:
    def __init__(self, model_name: str, max_new_tokens: int = 160, enabled: bool = True, num_beams: int = 1):
        self.model_name = model_name
        self.max_new_tokens = max_new_tokens
        self.num_beams = num_beams
        self.enabled = enabled
        self._tokenizer = None
        self._model = None
        self._device = "cpu"
        self._error: str | None = None
        self._failed_at = 0.0
        self._lock = threading.Lock()

    def available(self) -> bool:
        if not self.enabled:
            return False
        if self._model is not None:
            return True
        if self._error and time.monotonic() - self._failed_at < RETRY_SECONDS:
            return False
        return self._load()

    def _load(self) -> bool:
        with self._lock:
            if self._model is not None:
                return True
            try:
                import torch
                from transformers import AutoModelForSeq2SeqLM, AutoTokenizer

                self._tokenizer = AutoTokenizer.from_pretrained(self.model_name)
                model = AutoModelForSeq2SeqLM.from_pretrained(self.model_name)
                model.eval()
                self._device = "cuda" if torch.cuda.is_available() else "cpu"
                self._model = model.to(self._device)
                self._error = None
                log.info("Loaded summariser model %s on %s", self.model_name, self._device)
                return True
            except Exception as exc:  # ImportError, OSError (no network / bad name), etc.
                self._error = f"{type(exc).__name__}: {exc}"
                self._failed_at = time.monotonic()
                log.warning("Summariser model %s unavailable: %s", self.model_name, self._error)
                return False

    def generate(self, prompt: str) -> str:
        if not self.available():
            raise ModelUnavailable(self._error or "summariser disabled")
        try:
            import torch

            inputs = self._tokenizer(prompt, return_tensors="pt", truncation=True, max_length=512)
            inputs = {k: v.to(self._device) for k, v in inputs.items()}
            with torch.no_grad():
                out = self._model.generate(
                    **inputs,
                    max_new_tokens=self.max_new_tokens,
                    num_beams=self.num_beams,
                    do_sample=False,
                )
            return self._tokenizer.decode(out[0], skip_special_tokens=True)
        except Exception as exc:
            self._error = f"{type(exc).__name__}: {exc}"
            self._failed_at = time.monotonic()
            raise ModelUnavailable(self._error) from exc

    def status(self) -> dict:
        return {
            "model": self.model_name,
            "enabled": self.enabled,
            "loaded": self._model is not None,
            "error": self._error,
        }
