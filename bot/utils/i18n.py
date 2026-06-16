import json
import os

_cache: dict = {}

SUPPORTED_LANGS = ["en", "ar", "fr"]
DEFAULT_LANG = "en"


def _load(lang: str) -> dict:
    if lang not in _cache:
        path = os.path.join(os.path.dirname(__file__), "..", "locales", f"{lang}.json")
        with open(path, "r", encoding="utf-8") as f:
            _cache[lang] = json.load(f)
    return _cache[lang]


def t(key: str, lang: str = DEFAULT_LANG, **kwargs) -> str:
    strings = _load(lang if lang in SUPPORTED_LANGS else DEFAULT_LANG)
    text = strings.get(key, key)
    if kwargs:
        text = text.format(**kwargs)
    return text
