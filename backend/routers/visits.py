"""Contagem de acessos do blog. Não guarda IP, navegador nem qualquer dado pessoal: só um
número aleatório criado no navegador de cada visitante."""
import re

from fastapi import APIRouter, Depends, Header, Query, status
from sqlalchemy import Date, and_, cast, func, true
from sqlalchemy.orm import Session

import models
import schemas
from database import get_db
from dependencies import verify_admin

router = APIRouter()

PAGES = ("", "dicionario", "sobre")
BOTS = re.compile(r"bot|crawl|spider|slurp|headless|lighthouse|facebookexternalhit", re.I)
TIMEZONE = "America/Sao_Paulo"


def local_day(moment):
    return cast(func.timezone(TIMEZONE, moment), Date)


@router.post("/", status_code=status.HTTP_204_NO_CONTENT)
def register(visit: schemas.VisitCreate, user_agent: str = Header(""), db: Session = Depends(get_db)):
    """Responde sempre igual: quem visita não precisa saber se o acesso entrou na conta."""
    if not user_agent or BOTS.search(user_agent):
        return

    path = visit.path.strip("/")
    post_id = None
    if path.startswith("post/"):
        post = models.Post.find(db, path.removeprefix("post/"))
        if not post or not post.is_public:
            return
        post_id = post.id
    elif path not in PAGES:
        return

    db.add(models.Visit(visitor_id=visit.visitor_id, post_id=post_id))
    db.commit()


@router.get("/stats", response_model=schemas.VisitStats)
def stats(
    days: int | None = Query(default=None, ge=1, le=3650),
    db: Session = Depends(get_db),
    admin_email: str = Depends(verify_admin),
):
    """Acessos dos últimos `days` dias, contando hoje, ou de todo o período."""
    in_period = local_day(models.Visit.created_at) > local_day(func.now()) - days if days else true()
    visitors = func.count(models.Visit.visitor_id.distinct())
    views = func.count(models.Visit.id)

    site = db.query(visitors, views).filter(in_period).one()
    posts = (
        db.query(models.Post.id, models.Post.slug, models.Post.title, visitors, views)
        .outerjoin(models.Visit, and_(models.Visit.post_id == models.Post.id, in_period))
        .group_by(models.Post.id)
        # Um post privado só interessa aqui se já foi público e teve leitores
        .having(models.Post.is_public.is_(True) | (views > 0))
        .order_by(visitors.desc(), views.desc(), models.Post.title)
    )
    return schemas.VisitStats(
        since=db.query(local_day(func.min(models.Visit.created_at))).scalar(),
        visitors=site[0],
        views=site[1],
        posts=[
            schemas.PostVisits(id=id, slug=slug, title=title, visitors=people, views=opens)
            for id, slug, title, people, opens in posts
        ],
    )
