import logging
import os

from fastapi import Depends, FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

import migrations
import models
import monitoring
from compression import AssetsGZipMiddleware
from config import FRONTEND_URLS
from database import engine, get_db
from routers import (
    dictionary_router,
    feedback_router,
    feeds_router,
    images_router,
    posts_router,
    tags_router,
    uploads_router,
    users_router,
    visits_router,
)
from spa import mount_spa

logger = logging.getLogger(__name__)

monitoring.start()

# Cria as tabelas no banco de dados automaticamente se ainda não existirem
models.Base.metadata.create_all(bind=engine)
migrations.run(engine)

app = FastAPI()
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173", *FRONTEND_URLS],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.add_middleware(AssetsGZipMiddleware)

app.include_router(users_router, prefix="/users", tags=["Users"])
app.include_router(posts_router, prefix="/posts", tags=["Posts"])
app.include_router(tags_router, prefix="/tags", tags=["Tags"])
app.include_router(dictionary_router, prefix="/dictionary", tags=["Dictionary"])
app.include_router(feedback_router, prefix="/feedback", tags=["Feedback"])
app.include_router(uploads_router, prefix="/upload", tags=["Uploads"])
app.include_router(images_router, prefix="/images", tags=["Images"])
app.include_router(visits_router, prefix="/visits", tags=["Visits"])
app.include_router(feeds_router, tags=["Feeds"])

@app.get("/health", tags=["Health"])
def health_check(db: Session = Depends(get_db)):
    try:
        db.execute(text("SELECT 1"))
    except SQLAlchemyError:
        logger.exception("Health check: banco de dados indisponível")
        return JSONResponse(status_code=503, content={"status": "error", "Database": "Unavailable"})
    return {"status": "ok", "Database": "Connected"}

# Servir Frontend se pasta static existir (gerada pelo estágio do frontend no Docker)
static_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), "static"))
if os.path.exists(static_dir):
    mount_spa(app, static_dir)
else:
    @app.get("/")
    def read_root():
        return {"Hello": "World", "Database": "Connected"}
