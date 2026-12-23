"""RSS e sitemap, gerados a partir dos posts públicos."""
from datetime import datetime, timedelta, timezone
from email.utils import format_datetime
from xml.sax.saxutils import escape

from fastapi import APIRouter, Depends, Response
from sqlalchemy.orm import Session

import models
from config import SITE_URL
from database import get_db

router = APIRouter()

BRASILIA = timezone(timedelta(hours=-3))


def _public_posts(db: Session):
    return db.query(models.Post).filter(models.Post.is_public.is_(True)).order_by(models.Post.date.desc()).all()


def _rfc822(date: str) -> str:
    try:
        return format_datetime(datetime.strptime(date, "%Y-%m-%d").replace(tzinfo=BRASILIA))
    except ValueError:
        return ""


@router.get("/rss.xml")
def rss(db: Session = Depends(get_db)):
    items = "".join(
        f"<item><title>{escape(p.title)}</title><link>{SITE_URL}/post/{p.slug}</link>"
        f'<guid isPermaLink="false">{p.id}</guid><pubDate>{_rfc822(p.date)}</pubDate>'
        f"<description>{escape(p.description)}</description>"
        + "".join(f"<category>{escape(t.name)}</category>" for t in p.tags)
        + "</item>"
        for p in _public_posts(db)[:50]
    )
    xml = (
        '<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel>'
        f"<title>BS Notes</title><link>{SITE_URL}</link><language>pt-br</language>"
        f"<description>Anotações, artigos e dicionário técnico sobre temas diversos.</description>{items}</channel></rss>"
    )
    return Response(xml, media_type="application/rss+xml")


@router.get("/sitemap.xml")
def sitemap(db: Session = Depends(get_db)):
    paths = ["/", "/dicionario", "/sobre", *(f"/post/{p.slug}" for p in _public_posts(db))]
    urls = "".join(f"<url><loc>{SITE_URL}{path}</loc></url>" for path in paths)
    xml = f'<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">{urls}</urlset>'
    return Response(xml, media_type="application/xml")
