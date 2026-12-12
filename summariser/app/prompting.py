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

_LABELS = sorted({f.label for f in FIELDS}, key=len, reverse=True)
_LABEL_RE = re.compile(r"(?<![A-Za-z])(" + "|".join(re.escape(lab) for lab in _LABELS) + r")\s*:\s*", re.IGNORECASE)
# Echoed prompt markers. Everything from the first one on is dropped from a value.
_ECHO_RE = re.compile(r"\s*\b(?:Bullets|Request|Example\s*\d*|Input|Output)\s*:.*$", re.IGNORECASE)


def _clean_value(raw_value: str) -> str:
    first_line = raw_value.strip().split("\n", 1)[0]    # one bullet per line
    value = _ECHO_RE.sub("", first_line)
    value = re.sub(r"[\s\-•*]+$", "", value)              # trailing list markers
    return " ".join(value.split())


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
    """Map lower-cased label -> text. Handles one bullet per line and several bullets on one line.

    The first occurrence of each label wins. Labels the model invents are ignored.
    """
    found: dict[str, str] = {}
    text = raw or ""
    matches = list(_LABEL_RE.finditer(text))
    for i, m in enumerate(matches):
        end = matches[i + 1].start() if i + 1 < len(matches) else len(text)
        value = _clean_value(text[m.end():end])
        label = m.group(1).strip().lower()
        if value and label not in found:
            found[label] = value
    return found
