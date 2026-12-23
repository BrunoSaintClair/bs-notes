import os

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse

import models
from config import FRONTEND_URLS
from database import engine
from routers import (
    dictionary_router,
    feedback_router,
    posts_router,
    tags_router,
    uploads_router,
    users_router,
)

# Cria as tabelas no banco de dados automaticamente se ainda não existirem
models.Base.metadata.create_all(bind=engine)

app = FastAPI()
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173", *FRONTEND_URLS],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(users_router, prefix="/users", tags=["Users"])
app.include_router(posts_router, prefix="/posts", tags=["Posts"])
app.include_router(tags_router, prefix="/tags", tags=["Tags"])
app.include_router(dictionary_router, prefix="/dictionary", tags=["Dictionary"])
app.include_router(feedback_router, prefix="/feedback", tags=["Feedback"])
app.include_router(uploads_router, prefix="/upload", tags=["Uploads"])

@app.get("/health", tags=["Health"])
def health_check():
    return {"status": "ok", "Database": "Connected"}

# Rotas da API: um 404 nelas não deve cair no index.html do SPA
API_PREFIXES = ("users", "posts", "tags", "dictionary", "feedback", "upload", "health", "docs", "openapi.json", "redoc")

# Servir Frontend se pasta static existir (gerada pelo estágio do frontend no Docker)
static_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), "static"))
if os.path.exists(static_dir):
    assets_dir = os.path.join(static_dir, "assets")
    index_file = os.path.join(static_dir, "index.html")

    @app.get("/{full_path:path}")
    async def serve_spa(full_path: str):
        if full_path.split("/", 1)[0] in API_PREFIXES:
            raise HTTPException(status_code=404, detail="Endpoint não encontrado")

        safe_path = os.path.abspath(os.path.join(static_dir, full_path))
        if os.path.commonpath([static_dir, safe_path]) == static_dir and os.path.isfile(safe_path):
            # O Vite põe um hash no nome dos arquivos de assets/, então nunca mudam de conteúdo
            if os.path.dirname(safe_path) == assets_dir:
                return FileResponse(safe_path, headers={"Cache-Control": "public, max-age=31536000, immutable"})
            if safe_path != index_file:
                return FileResponse(safe_path)

        if os.path.exists(index_file):
            # Sempre revalidado, para que um deploy novo não fique preso no cache do navegador
            return FileResponse(index_file, headers={"Cache-Control": "no-cache"})
        raise HTTPException(status_code=404, detail="Frontend não construído")
else:
    @app.get("/")
    def read_root():
        return {"Hello": "World", "Database": "Connected"}
