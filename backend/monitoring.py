"""Envio de erros ao Better Stack, pelo SDK do Sentry. Sem SENTRY_DSN, nada é enviado.

Os eventos levam só o que ajuda a achar o defeito: tipo do erro e linhas do código. O texto do
erro fica de fora, porque pode conter o que alguém digitou, um e-mail ou um token. Ele continua
no log do servidor."""
import logging
import sys

import sentry_sdk
from sentry_sdk.integrations.fastapi import FastApiIntegration
from sentry_sdk.integrations.starlette import StarletteIntegration

from config import SENTRY_DSN

logger = logging.getLogger(__name__)

EVENT_FIELDS = ("event_id", "timestamp", "level", "platform", "environment", "transaction", "tags", "fingerprint", "sdk")
FRAME_FIELDS = ("filename", "abs_path", "function", "module", "lineno", "pre_context", "context_line", "post_context", "in_app")
MESSAGE_REMOVED = "Mensagem disponível só no log do servidor"


class IntegrationFailure(Exception):
    """Falha de um serviço externo. A mensagem é montada aqui, com textos fixos do código."""

    def __init__(self, integration: str, reason: str):
        super().__init__(f"{integration}: {reason}")


def _clean_exception(exception: dict) -> dict:
    is_ours = exception.get("type") == IntegrationFailure.__name__
    cleaned = {
        "type": exception.get("type"),
        "module": exception.get("module"),
        "value": exception.get("value") if is_ours else MESSAGE_REMOVED,
    }
    frames = (exception.get("stacktrace") or {}).get("frames")
    if frames:
        cleaned["stacktrace"] = {
            "frames": [{key: frame[key] for key in FRAME_FIELDS if key in frame} for frame in frames]
        }
    return cleaned


def clean_event(event: dict, hint: dict) -> dict:
    """Monta um evento novo só com os campos permitidos: um campo que o SDK passe a enviar
    no futuro fica de fora até ser incluído aqui."""
    cleaned = {key: event[key] for key in EVENT_FIELDS if key in event}
    exceptions = (event.get("exception") or {}).get("values") or []
    cleaned["exception"] = {"values": [_clean_exception(exception) for exception in exceptions]}
    return cleaned


def start(dsn: str = SENTRY_DSN, **options) -> None:
    if not dsn:
        return
    # As respostas 5xx intencionais (HTTPException) ficam de fora: quem as cria decide se avisa
    web = {"failed_request_status_codes": set()}
    try:
        sentry_sdk.init(
            dsn=dsn,
            # As integrações padrão registram logs e endereços das chamadas HTTP, que podem ter tokens
            default_integrations=False,
            auto_enabling_integrations=False,
            integrations=[StarletteIntegration(**web), FastApiIntegration(**web)],
            max_breadcrumbs=0,
            max_request_body_size="never",
            data_collection={"user_info": False, "http_bodies": [], "stack_frame_variables": False},
            auto_session_tracking=False,
            send_client_reports=False,
            before_send=clean_event,
            **options,
        )
    except Exception:
        logger.exception("Monitoramento de erros desligado: a configuração falhou")


def report_integration_failure(integration: str, reason: str, cause: Exception | None = None) -> None:
    """Avisa que um serviço externo falhou. `integration` e `reason` são textos fixos do código:
    nunca passe aqui algo digitado por um visitante ou devolvido pelo serviço."""
    logger.error("Falha de integração: %s (%s)", integration, reason, exc_info=cause)
    try:
        with sentry_sdk.new_scope() as scope:
            scope.set_tag("integration", integration)
            scope.set_tag("reason", reason)
            scope.fingerprint = ["integration", integration, reason]
            try:
                raise IntegrationFailure(integration, reason) from cause
            except IntegrationFailure as failure:
                scope.capture_exception(failure)
    except Exception:
        logger.exception("Não foi possível avisar o monitoramento")


if __name__ == "__main__":
    # Teste de envio: docker exec bsnotes-back python monitoring.py
    if not SENTRY_DSN:
        sys.exit("SENTRY_DSN não está definido: nada foi enviado.")
    logging.basicConfig()
    start()
    report_integration_failure("teste", "envio_manual")
    sentry_sdk.flush(timeout=10)
    print("Evento de teste enviado. Confira se ele chegou ao Better Stack.")
