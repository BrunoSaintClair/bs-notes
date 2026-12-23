"""Ajustes no banco de versões anteriores. Roda a cada inicialização e não faz nada
quando já foi aplicado. Tudo acontece em uma transação: se falhar, nada muda."""
import base64
import binascii
import re

from sqlalchemy import inspect, or_, text
from sqlalchemy.orm import Session

import models
from content import unique_slug

DATA_URL = re.compile(r"data:(image/[\w.+-]+);base64,([A-Za-z0-9+/=\s]+)")


def _extract_images(session: Session, value: str) -> str:
    """Troca cada imagem embutida em base64 por uma linha na tabela images."""
    def replace(match: re.Match) -> str:
        try:
            data = base64.b64decode(match.group(2), validate=False)
        except (binascii.Error, ValueError):
            return match.group(0)
        image = models.Image(content_type=match.group(1), data=data)
        session.add(image)
        session.flush()
        return image.url

    return DATA_URL.sub(replace, value)


def run(engine) -> None:
    with engine.begin() as conn:
        if "slug" not in {c["name"] for c in inspect(conn).get_columns("posts")}:
            conn.execute(text("ALTER TABLE posts ADD COLUMN slug VARCHAR"))

        with Session(bind=conn, join_transaction_mode="create_savepoint") as session:
            taken = {slug for (slug,) in session.query(models.Post.slug).filter(models.Post.slug.isnot(None))}
            missing = session.query(models.Post).filter(models.Post.slug.is_(None))
            for post in missing.order_by(models.Post.date, models.Post.id):
                post.slug = unique_slug(post.title, taken)
                taken.add(post.slug)

            embedded = session.query(models.Post).filter(
                or_(models.Post.image.like("data:image/%"), models.Post.content.like("%data:image/%"))
            )
            for post in embedded.all():
                if (post.image or "").startswith("data:image/"):
                    post.image = _extract_images(session, post.image)
                # Só dentro de src="": um artigo pode citar um data URL no texto
                post.content = re.sub(
                    r'(?<=src=")data:image/[^"]+',
                    lambda m: _extract_images(session, m.group(0)),
                    post.content,
                )
            session.commit()

        conn.execute(text("CREATE UNIQUE INDEX IF NOT EXISTS ix_posts_slug ON posts (slug)"))
