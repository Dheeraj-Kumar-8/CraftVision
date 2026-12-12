"""The request fields that get summarised, in bullet order, and input normalisation."""
from dataclasses import dataclass

MAX_FIELD_CHARS = 2000


@dataclass(frozen=True)
class FieldSpec:
    key: str    # key in the normalised request
    label: str  # bullet label shown to the artisan (English)


# Order here is the order of bullets in the summary.
FIELDS: tuple[FieldSpec, ...] = (
    FieldSpec("product", "Product"),
    FieldSpec("size", "Size"),
    FieldSpec("material", "Material"),
    FieldSpec("colours", "Colours"),
    FieldSpec("style", "Style"),
    FieldSpec("special_instructions", "Instructions"),
    FieldSpec("reference_images", "Reference images"),
    FieldSpec("budget", "Budget"),
    FieldSpec("deadline", "Deadline"),
    FieldSpec("customer_language", "Customer language"),
    FieldSpec("location", "Location"),
)

FIELD_KEYS = tuple(f.key for f in FIELDS)


def _to_text(value) -> str:
    if value is None:
        return ""
    if isinstance(value, (list, tuple)):
        value = ", ".join(str(v) for v in value if v is not None)
    elif isinstance(value, bool):
        value = "yes" if value else "no"
    text = " ".join(str(value).split())  # collapse whitespace / newlines
    return text[:MAX_FIELD_CHARS]


def normalise_request(payload: dict) -> dict[str, str]:
    """Return every known field as a stripped string ('' when empty).

    Accepts `location`, or `delivery_city` + `delivery_state`, and folds
    `free_text` into `special_instructions` when that field is empty.
    Unknown keys are ignored, so the caller can pass the whole request.
    """
    out = {f.key: _to_text(payload.get(f.key)) for f in FIELDS}
    if not out["location"]:
        city = _to_text(payload.get("delivery_city"))
        state = _to_text(payload.get("delivery_state"))
        out["location"] = ", ".join(p for p in (city, state) if p)
    if not out["special_instructions"]:
        out["special_instructions"] = _to_text(payload.get("free_text"))
    return out
