from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Response
from sqlalchemy.orm import Session

import models
from database import get_db

router = APIRouter()


@router.get("/{image_id}")
def get_image(image_id: UUID, db: Session = Depends(get_db)):
    image = db.get(models.Image, image_id)
    if image is None:
        raise HTTPException(status_code=404, detail="Imagem não encontrada.")

    return Response(
        content=image.data,
        media_type=image.content_type,
        headers={
            # Cada upload gera um id novo, então o conteúdo de uma URL nunca muda
            "Cache-Control": "public, max-age=31536000, immutable",
            # Impede que um SVG aberto diretamente execute scripts no domínio do blog
            "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox",
            "X-Content-Type-Options": "nosniff",
        },
    )
