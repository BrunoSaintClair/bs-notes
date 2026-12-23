"""Funções puras sobre o texto dos posts: slug, busca, tempo de leitura."""
import re
import unicodedata
from html import unescape

WORDS_PER_MINUTE = 200

# Caminhos já usados pela API em /posts/...
RESERVED_SLUGS = {"admin", "search"}


def strip_accents(text: str) -> str:
    return "".join(c for c in unicodedata.normalize("NFD", text) if not unicodedata.combining(c))


def normalize(text: str) -> str:
    return strip_accents(text).lower()


def slugify(text: str) -> str:
    # Mesma regra que o frontend usava para montar os links: assim os que já foram
    # compartilhados continuam funcionando
    kept = "".join(c for c in unicodedata.normalize("NFD", text.lower()) if c in "abcdefghijklmnopqrstuvwxyz0123456789 ")
    return "-".join(kept.split())


def unique_slug(title: str, taken: set[str]) -> str:
    base = slugify(title) or "post"
    slug, n = base, 2
    while slug in taken or slug in RESERVED_SLUGS:
        slug, n = f"{base}-{n}", n + 1
    return slug


def html_to_text(html: str) -> str:
    return " ".join(unescape(re.sub(r"<[^>]+>", " ", html or "")).split())


def is_empty_content(html: str) -> bool:
    return not html_to_text(html) and "<img" not in (html or "")


def reading_minutes(html: str) -> int:
    return max(1, round(len(html_to_text(html).split()) / WORDS_PER_MINUTE))
