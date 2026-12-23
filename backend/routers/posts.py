from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from typing import List
from uuid import UUID

from database import get_db
import models
import schemas
from content import html_to_text, is_empty_content, normalize, unique_slug
from dependencies import verify_admin

router = APIRouter()

def newest_first(query):
    return query.order_by(models.Post.date.desc(), models.Post.title)

def validate(post: schemas.PostCreate):
    if not post.title.strip():
        raise HTTPException(status_code=400, detail="O título é obrigatório.")
    if is_empty_content(post.content):
        raise HTTPException(status_code=400, detail="O conteúdo do artigo está vazio.")
    if not post.tag_ids:
        raise HTTPException(status_code=400, detail="Pelo menos uma tag é obrigatória.")

@router.get("/", response_model=List[schemas.PostSummary])
def get_all(skip: int = 0, limit: int = 1000, db: Session = Depends(get_db)):
    return newest_first(db.query(models.Post).filter(models.Post.is_public.is_(True))).offset(skip).limit(limit).all()

@router.get("/search", response_model=List[UUID])
def search(q: str = Query(min_length=2, max_length=100), db: Session = Depends(get_db)):
    """Ids dos posts públicos que contêm todas as palavras, sem diferenciar acentos."""
    words = normalize(q).split()
    posts = newest_first(db.query(models.Post).filter(models.Post.is_public.is_(True)))
    matches = []
    for post in posts:
        text = normalize(f"{post.title} {post.description} {html_to_text(post.content)}")
        if all(word in text for word in words):
            matches.append(post.id)
    return matches

@router.get("/admin", response_model=List[schemas.PostSummary])
def get_all_admin(skip: int = 0, limit: int = 1000, db: Session = Depends(get_db), admin_email: str = Depends(verify_admin)):
    return newest_first(db.query(models.Post)).offset(skip).limit(limit).all()

@router.get("/admin/{post_ref}", response_model=schemas.PostResponse)
def get_post_admin(post_ref: str, db: Session = Depends(get_db), admin_email: str = Depends(verify_admin)):
    post = models.Post.find(db, post_ref)
    if not post:
        raise HTTPException(status_code=404, detail="Post não encontrado.")
    return post

@router.get("/{post_ref}", response_model=schemas.PostResponse)
def get_post(post_ref: str, db: Session = Depends(get_db)):
    # Rota pública: um post privado responde 404, como se não existisse
    post = models.Post.find(db, post_ref)
    if not post or not post.is_public:
        raise HTTPException(status_code=404, detail="Post não encontrado.")
    return post

@router.post("/", response_model=schemas.PostResponse, status_code=status.HTTP_201_CREATED)
def create(
    post: schemas.PostCreate, 
    db: Session = Depends(get_db),
    admin_email: str = Depends(verify_admin) 
):
    user = db.query(models.User).filter(models.User.email == admin_email).first()
    if not user:
        raise HTTPException(status_code=400, detail="Admin não encontrado. Faça login antes.")

    validate(post)

    taken = {slug for (slug,) in db.query(models.Post.slug)}
    new_post = models.Post(
        slug=unique_slug(post.title, taken),
        title=post.title,
        description=post.description,
        content=post.content,
        image=post.image,
        date=post.date,
        is_public=post.is_public,
        user_id=user.id
    )
    new_post.tags = db.query(models.Tag).filter(models.Tag.id.in_(post.tag_ids)).all()

    db.add(new_post)
    db.commit()
    db.refresh(new_post)
    return new_post

@router.put("/{post_id}", response_model=schemas.PostResponse)
def update(
    post_id: UUID, 
    post_update: schemas.PostCreate, 
    db: Session = Depends(get_db),
    admin_email: str = Depends(verify_admin) 
):
    post = db.query(models.Post).filter(models.Post.id == post_id).first()
    if not post:
        raise HTTPException(status_code=404, detail="Post não encontrado.")
    
    validate(post_update)
    
    post.title = post_update.title
    post.description = post_update.description
    post.content = post_update.content
    post.image = post_update.image
    post.date = post_update.date
    post.is_public = post_update.is_public
    post.tags = db.query(models.Tag).filter(models.Tag.id.in_(post_update.tag_ids)).all()

    db.commit()
    db.refresh(post)
    return post

@router.delete("/{post_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete(
    post_id: UUID, 
    db: Session = Depends(get_db),
    admin_email: str = Depends(verify_admin)
):
    post = db.query(models.Post).filter(models.Post.id == post_id).first()
    if not post:
        raise HTTPException(status_code=404, detail="Post não encontrado.")
    
    db.delete(post)
    db.commit()
