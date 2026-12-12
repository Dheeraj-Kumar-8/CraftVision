"""Test doubles for the summariser model."""
from app.t5 import ModelUnavailable


class FakeModel:
    model_name = "fake-t5"

    def __init__(self, respond=None, available=True, raise_error=False):
        # respond: callable(prompt) -> str, or a fixed string
        self._respond = respond if callable(respond) else (lambda _p, s=respond or "": s)
        self._available = available
        self._raise = raise_error
        self.calls: list[str] = []

    def available(self) -> bool:
        return self._available

    def generate(self, prompt: str) -> str:
        self.calls.append(prompt)
        if self._raise:
            raise ModelUnavailable("fake failure")
        return self._respond(prompt)

    def status(self) -> dict:
        return {"model": self.model_name, "enabled": True, "loaded": self._available, "error": None}


GOOD_REQUEST = {
    "product": "Terracotta planter",
    "size": "18 inch tall",
    "material": "Terracotta",
    "colours": "Burnt orange, cream",
    "style": "Rustic, carved floral",
    "special_instructions": "Add a small drainage hole",
    "reference_images": "2",
    "budget": "1500",
    "deadline": "12 March 2026",
    "customer_language": "Hindi",
    "delivery_city": "Jaipur",
    "delivery_state": "Rajasthan",
}
