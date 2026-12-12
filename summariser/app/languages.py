"""Supported languages. Keep in sync with backend/chatbot/languages.js."""

LANGUAGES: dict[str, dict[str, str]] = {
    "en": {"name": "English", "nllb": "eng_Latn", "bcp47": "en-IN", "gtts": "en"},
    "hi": {"name": "Hindi", "nllb": "hin_Deva", "bcp47": "hi-IN", "gtts": "hi"},
    "te": {"name": "Telugu", "nllb": "tel_Telu", "bcp47": "te-IN", "gtts": "te"},
    "ta": {"name": "Tamil", "nllb": "tam_Taml", "bcp47": "ta-IN", "gtts": "ta"},
    "kn": {"name": "Kannada", "nllb": "kan_Knda", "bcp47": "kn-IN", "gtts": "kn"},
    "ml": {"name": "Malayalam", "nllb": "mal_Mlym", "bcp47": "ml-IN", "gtts": "ml"},
    "mr": {"name": "Marathi", "nllb": "mar_Deva", "bcp47": "mr-IN", "gtts": "mr"},
    "bn": {"name": "Bengali", "nllb": "ben_Beng", "bcp47": "bn-IN", "gtts": "bn"},
    "gu": {"name": "Gujarati", "nllb": "guj_Gujr", "bcp47": "gu-IN", "gtts": "gu"},
}


def require_language(code: str) -> dict[str, str]:
    if code not in LANGUAGES:
        raise ValueError(f"unsupported language: {code}")
    return LANGUAGES[code]
