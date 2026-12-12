"""Prompt building and output parsing for the T5 summariser."""
import re

from .fields import FIELDS

PREFIX = "summarize into short bullet points:"

# Two short examples so flan-t5-base copies the format. Kept small to save input tokens.
FEW_SHOT = (
    "Example 1\n"
    "Product: Diya set\n"
    "Size: 10 cm\n"
    "Budget: ₹600\n"
    "Bullets:\n"
    "- Product: Diya set\n"
    "- Size: 10 cm\n"
    "- Budget: ₹600\n\n"
    "Example 2\n"
    "Product: Wall plate\n"
    "Material: Stoneware\n"
    "Deadline: 20 December 2026\n"
    "Bullets:\n"
    "- Product: Wall plate\n"
    "- Material: Stoneware\n"
    "- Deadline: 20 December 2026\n\n"
)

_BULLET_RE = re.compile(r"^\s*(?:[-*•]|\d+[.)])?\s*([A-Za-z][A-Za-z ]{0,30}?)\s*:\s*(.+?)\s*$")


def build_prompt(req: dict[str, str], only_key: str | None = None) -> str:
    """'field: value' lines for non-empty fields. Pass `only_key` to build a single-field prompt."""
    lines = []
    for f in FIELDS:
        if only_key is not None and f.key != only_key:
            continue
        value = req.get(f.key, "")
        if value:
            lines.append(f"{f.label}: {value}")
    body = "\n".join(lines)
    if only_key is None:
        return f"{PREFIX}\n{FEW_SHOT}Request:\n{body}\nBullets:"
    return f"{PREFIX}\n{body}\nBullets:"


def parse_bullets(raw: str) -> dict[str, str]:
    """Map lower-cased label -> text. The first occurrence of each label wins."""
    found: dict[str, str] = {}
    for line in (raw or "").splitlines():
        m = _BULLET_RE.match(line)
        if not m:
            continue
        label, text = m.group(1).strip().lower(), m.group(2).strip()
        if text and label not in found:
            found[label] = text
    return found
