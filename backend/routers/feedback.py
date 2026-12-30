import logging
import time
from collections import deque
from html import escape
from math import ceil
from threading import Lock
from uuid import UUID

import resend
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

import models
import schemas
from config import ADMIN_EMAIL, RESEND_API_KEY
from database import get_db
from dependencies import verify_admin
from monitoring import report_integration_failure

logger = logging.getLogger(__name__)

resend.api_key = RESEND_API_KEY

router = APIRouter()

# Somados os envios de todos os visitantes: assim não é preciso guardar o IP de ninguém
LIMITS = ((60, 5), (24 * 60 * 60, 100))
recent_submissions: deque[float] = deque()
submissions_lock = Lock()


def limit_submissions() -> None:
    now = time.monotonic()
    with submissions_lock:
        while recent_submissions and now - recent_submissions[0] >= LIMITS[-1][0]:
            recent_submissions.popleft()
        for seconds, maximum in LIMITS:
            if sum(now - moment < seconds for moment in recent_submissions) >= maximum:
                raise HTTPException(
                    status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                    detail="Muitas mensagens foram enviadas agora há pouco. Tente de novo mais tarde."
                )
        recent_submissions.append(now)


def send_email(feedback: schemas.FeedbackCreate) -> str:
    """Devolve a situação do envio, no formato de `Feedback.email_status`."""
    if not resend.api_key:
        return "pending"

    # O conteúdo vem de visitantes: escapa para que não seja interpretado como HTML no e-mail
    name, email, message = escape(feedback.name), escape(feedback.email), escape(feedback.message)

    html_body = f"""
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #0ea5e9; border-bottom: 2px solid #0ea5e9; padding-bottom: 8px;">
            Novo Feedback — BS Notes
        </h2>
        <table style="width: 100%; border-collapse: collapse; margin-top: 16px;">
            <tr>
                <td style="padding: 8px 12px; font-weight: bold; color: #374151; width: 80px;">Nome:</td>
                <td style="padding: 8px 12px; color: #1f2937;">{name}</td>
            </tr>
            <tr>
                <td style="padding: 8px 12px; font-weight: bold; color: #374151;">E-mail:</td>
                <td style="padding: 8px 12px; color: #1f2937;">{email or "Não informado"}</td>
            </tr>
        </table>
        <div style="margin-top: 20px; padding: 16px; background-color: #f9fafb; border-radius: 8px; border: 1px solid #e5e7eb;">
            <p style="margin: 0 0 8px 0; font-weight: bold; color: #374151;">Mensagem:</p>
            <p style="margin: 0; color: #1f2937; white-space: pre-wrap; line-height: 1.6;">{message}</p>
        </div>
    </div>
    """

    params = {
        "from": "BS Notes <onboarding@resend.dev>",
        "to": [ADMIN_EMAIL or ""],
        "subject": f"BS Notes — Novo feedback de {feedback.name}",
        "html": html_body,
    }

    if feedback.email:
        params["reply_to"] = feedback.email

    try:
        resend.Emails.send(params)
    except Exception as error:
        report_integration_failure("resend", "envio_falhou", error)
        return "failed"
    return "sent"


def save(feedback: schemas.FeedbackCreate, db: Session) -> models.Feedback | None:
    saved = models.Feedback(**feedback.model_dump())
    try:
        db.add(saved)
        # Termina a transação antes do envio, que pode demorar, para não prender uma conexão
        db.commit()
        return saved
    except SQLAlchemyError as error:
        db.rollback()
        report_integration_failure("banco", "feedback_nao_salvo", error)
        return None


@router.post("/", status_code=status.HTTP_200_OK)
def send_feedback(feedback: schemas.FeedbackCreate, db: Session = Depends(get_db)):
    """Salva antes de enviar o e-mail: se o envio falhar, a mensagem continua no painel."""
    limit_submissions()
    saved = save(feedback, db)
    email_status = send_email(feedback)

    if saved:
        try:
            saved.email_status = email_status
            db.commit()
        except SQLAlchemyError:
            # A mensagem já está salva e continua como "pending"
            db.rollback()
            logger.exception("Não foi possível registrar o envio do e-mail de um feedback")
    elif email_status != "sent":
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Erro ao enviar mensagem. Tente novamente mais tarde."
        )

    return {"status": "ok"}


@router.get("/", response_model=schemas.FeedbackPaginatedResponse)
def list_feedbacks(
    only_unread: bool = False,
    page: int = Query(default=1, ge=1),
    size: int = Query(default=20, ge=1, le=100),
    db: Session = Depends(get_db),
    admin_email: str = Depends(verify_admin),
):
    unread = db.query(func.count(models.Feedback.id)).filter(models.Feedback.read_at.is_(None)).scalar()
    query = db.query(models.Feedback)
    if only_unread:
        query = query.filter(models.Feedback.read_at.is_(None))
    total = query.count()
    items = (
        query.order_by(models.Feedback.created_at.desc(), models.Feedback.id)
        .offset((page - 1) * size)
        .limit(size)
        .all()
    )
    return {"items": items, "total": total, "unread": unread, "page": page, "size": size, "pages": ceil(total / size)}


def find_feedback(feedback_id: UUID, db: Session) -> models.Feedback:
    feedback = db.get(models.Feedback, feedback_id)
    if not feedback:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Feedback não encontrado.")
    return feedback


@router.patch("/{feedback_id}", response_model=schemas.FeedbackResponse)
def update_feedback(
    feedback_id: UUID,
    update: schemas.FeedbackUpdate,
    db: Session = Depends(get_db),
    admin_email: str = Depends(verify_admin),
):
    feedback = find_feedback(feedback_id, db)
    if update.is_read != (feedback.read_at is not None):
        feedback.read_at = func.now() if update.is_read else None
        db.commit()
        db.refresh(feedback)
    return feedback


@router.delete("/{feedback_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_feedback(feedback_id: UUID, db: Session = Depends(get_db), admin_email: str = Depends(verify_admin)):
    db.delete(find_feedback(feedback_id, db))
    db.commit()
