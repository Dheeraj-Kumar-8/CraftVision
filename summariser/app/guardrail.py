"""Number guardrail: every number in a generated bullet must appear in the source.

Numbers cover amounts, dimensions and dates (12/03/2026 -> 12, 3, 2026).
Known limit: number words ("twelve") and non-ASCII digits are not checked.
"""
import re

_NUM_RE = re.compile(r"\d+(?:[.,]\d+)*")
_THOUSANDS_RE = re.compile(r"\d{1,3}(?:,\d{2,3})*,\d{3}")  # 1,500 / 1,50,000


def _normalise_token(tok: str) -> list[str]:
    if _THOUSANDS_RE.fullmatch(tok):           # "1,500" -> "1500" (thousands separators)
        return [str(int(tok.replace(",", "")))]
    out = []
    for part in tok.split(","):                # "10,20" is a list of two numbers
        if part.isdigit():
            out.append(str(int(part)))         # "03" -> "3", so 12/03/2026 matches "12 March 2026"
        elif part:
            out.append(part)                   # decimals such as "1.5" are kept as written
    return out


def extract_numbers(text: str) -> set[str]:
    found: set[str] = set()
    for tok in _NUM_RE.findall(text or ""):
        found.update(_normalise_token(tok))
    return found


def numbers_match(bullet_text: str, source_text: str) -> bool:
    """True if every number in `bullet_text` also appears in `source_text`."""
    return extract_numbers(bullet_text) <= extract_numbers(source_text)
