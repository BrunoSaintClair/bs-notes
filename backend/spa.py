"""Serve o build do frontend, com título e prévia de compartilhamento de cada página.

Robôs como o do WhatsApp não executam JavaScript: as meta tags precisam vir prontas no HTML."""
import os
import re
from html import escape

from fastapi import Depends, FastAPI, HTTPException
from fastapi.responses import FileResponse, HTMLResponse
from sqlalchemy.orm import Session

import models
from config import SITE_URL
from database import get_db

# Rotas da API: um 404 nelas não deve cair no index.html do SPA
API_PREFIXES = ("users", "posts", "tags", "dictionary", "feedback", "upload", "images", "visits", "health", "docs", "openapi.json", "redoc")

SITE_NAME = "BS Notes"
DEFAULT_DESCRIPTION = "Anotações, artigos e dicionário técnico sobre temas diversos."
PAGE_TITLES = {"": SITE_NAME, "dicionario": f"Dicionário | {SITE_NAME}", "sobre": f"Sobre | {SITE_NAME}", "admin": SITE_NAME}

META_BLOCK = re.compile(r"<!-- meta:inicio.*?<!-- meta:fim -->", re.S)


def render_meta(path: str, title: str, description: str, image: str = "/logo.png", og_type: str = "website") -> str:
    url = escape(f"{SITE_URL}/{path}")
    title, description = escape(title), escape(description)
    image = escape(image if image.startswith("http") else SITE_URL + image)
    return f"""<title>{title}</title>
    <meta name="description" content="{description}" />
    <link rel="canonical" href="{url}" />
    <meta property="og:site_name" content="{SITE_NAME}" />
    <meta property="og:type" content="{og_type}" />
    <meta property="og:url" content="{url}" />
    <meta property="og:title" content="{title}" />
    <meta property="og:description" content="{description}" />
    <meta property="og:image" content="{image}" />
    <meta name="twitter:card" content="summary_large_image" />"""


def page_meta(path: str, db: Session) -> tuple[str, int]:
    """Meta tags e status HTTP de uma página do SPA."""
    if path in PAGE_TITLES:
        return render_meta(path, PAGE_TITLES[path], DEFAULT_DESCRIPTION), 200

    if path.startswith("post/"):
        post = models.Post.find(db, path.removeprefix("post/"))
        if post and post.is_public:
            return render_meta(
                f"post/{post.slug}", f"{post.title} | {SITE_NAME}", post.description, post.image or "/logo.png", "article"
            ), 200

    # A página abre do mesmo jeito (o React mostra o aviso), mas buscadores não a indexam
    return render_meta("", SITE_NAME, DEFAULT_DESCRIPTION), 404


def mount_spa(app: FastAPI, static_dir: str) -> None:
    assets_dir = os.path.join(static_dir, "assets")
    index_file = os.path.join(static_dir, "index.html")

    @app.get("/{full_path:path}", include_in_schema=False)
    def serve_spa(full_path: str, db: Session = Depends(get_db)):
        if full_path.split("/", 1)[0] in API_PREFIXES:
            raise HTTPException(status_code=404, detail="Endpoint não encontrado")

        safe_path = os.path.abspath(os.path.join(static_dir, full_path))
        if os.path.commonpath([static_dir, safe_path]) == static_dir and os.path.isfile(safe_path):
            # O Vite põe um hash no nome dos arquivos de assets/, então nunca mudam de conteúdo
            if os.path.dirname(safe_path) == assets_dir:
                return FileResponse(safe_path, headers={"Cache-Control": "public, max-age=31536000, immutable"})
            if safe_path != index_file:
                return FileResponse(safe_path)

        # Um arquivo de um deploy antigo precisa falhar, e não receber HTML no lugar
        if full_path.startswith("assets/") or not os.path.exists(index_file):
            raise HTTPException(status_code=404, detail="Arquivo não encontrado")

        meta, status_code = page_meta(full_path.strip("/"), db)
        with open(index_file, encoding="utf-8") as f:
            html = META_BLOCK.sub(lambda _: meta, f.read(), count=1)
        # Sempre revalidado, para que um deploy novo não fique preso no cache do navegador
        return HTMLResponse(html, status_code=status_code, headers={"Cache-Control": "no-cache"})
