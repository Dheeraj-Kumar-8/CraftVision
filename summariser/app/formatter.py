"""Templated bullets: the deterministic fallback, and the word-limit / 'Not specified' rules."""
from dataclasses import dataclass

from .fields import FIELDS, FieldSpec

MAX_WORDS = 12


@dataclass(frozen=True)
class Bullet:
    label: str
    text: str

    def as_dict(self) -> dict:
        return {"label": self.label, "text": self.text}

    def render(self) -> str:
        return f"{self.label}: {self.text}"


def not_specified(spec: FieldSpec) -> Bullet:
    # Rendered as "Not specified: deadline"
    return Bullet("Not specified", spec.label.lower())


def missing_entry(spec: FieldSpec) -> str:
    return f"Not specified: {spec.label.lower()}"


def _display_text(spec: FieldSpec, value: str) -> str:
    if spec.key == "reference_images":
        return "None" if value in ("0", "") else f"{value} image(s)"
    if spec.key == "budget" and value.replace(".", "", 1).isdigit():
        return f"₹{value}"
    return value


def clip_to_words(bullet: Bullet, limit: int = MAX_WORDS) -> Bullet:
    """Trim the text so label + text is at most `limit` words. Never adds text."""
    label_words = len(bullet.label.split())
    room = max(limit - label_words, 1)
    text = " ".join(bullet.text.split()[:room])
    return Bullet(bullet.label, text)


def templated_bullet(spec: FieldSpec, value: str) -> Bullet:
    """Bullet built straight from the form field. Used when the model is down or fails the guardrail."""
    if not value:
        return not_specified(spec)
    return clip_to_words(Bullet(spec.label, _display_text(spec, value)))


def build_title(req: dict[str, str]) -> str:
    parts = [req.get("product", ""), req.get("material", "")]
    title = " · ".join(p for p in parts if p)
    return title or "Custom pottery request"


def missing_fields(req: dict[str, str]) -> list[str]:
    return [missing_entry(f) for f in FIELDS if not req.get(f.key)]


def templated_bullets(req: dict[str, str]) -> list[Bullet]:
    return [templated_bullet(f, req.get(f.key, "")) for f in FIELDS]
