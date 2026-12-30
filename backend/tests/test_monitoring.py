import json

import pytest
import sentry_sdk
from google.auth.exceptions import TransportError
from sqlalchemy import text

import monitoring
from database import SessionLocal
from main import app
from routers import users

EMAIL = "pessoa.ficticia@example.com"
JWT = "eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJmaWN0aWNpbyJ9.assinatura-ficticia"
SECRET_TEXT = "texto-sigiloso-ficticio"


@pytest.fixture(autouse=True, scope="module")
def failing_routes():
    original = list(app.router.routes)

    @app.post("/teste/erro")
    async def fail(body: dict):
        local_variable = f"{EMAIL} {JWT}"
        raise RuntimeError(f"{local_variable} {body['message']}")

    @app.get("/teste/banco")
    def fail_in_database():
        with SessionLocal() as session:
            session.execute(text("SELECT * FROM tabela_inexistente WHERE email = :email"), {"email": EMAIL})

    app.router.routes[:] = app.router.routes[len(original):] + original
    yield
    app.router.routes[:] = original


def test_nothing_is_sent_without_dsn(client):
    assert not sentry_sdk.get_client().is_active()
    assert client.post("/teste/erro", json={"message": SECRET_TEXT}).status_code == 500


def test_event_of_an_unhandled_error_has_no_personal_data(client, sent_events):
    response = client.post(
        f"/teste/erro?id_token={JWT}",
        json={"message": SECRET_TEXT},
        headers={"Authorization": f"Bearer {JWT}", "Cookie": f"sessao={SECRET_TEXT}", "X-Forwarded-For": "203.0.113.7"},
    )

    assert response.status_code == 500
    [event] = sent_events
    assert event["exception"]["values"][-1]["type"] == "RuntimeError"
    assert event["exception"]["values"][-1]["stacktrace"]["frames"][-1]["function"] == "fail"
    everything = json.dumps(event)
    for private in (EMAIL, JWT, SECRET_TEXT, "203.0.113.7"):
        assert private not in everything


def test_event_of_a_database_error_has_no_query_values(client, sent_events):
    assert client.get("/teste/banco").status_code == 500
    [event] = sent_events
    assert "ProgrammingError" in {exception["type"] for exception in event["exception"]["values"]}
    assert EMAIL not in json.dumps(event)


def test_integration_failure_is_grouped_and_hides_the_original_message(sent_events):
    for attempt in range(2):
        monitoring.report_integration_failure("resend", "envio_falhou", RuntimeError(f"{EMAIL} {attempt}"))

    first, second = sent_events
    assert first["fingerprint"] == second["fingerprint"] == ["integration", "resend", "envio_falhou"]
    assert first["exception"]["values"][-1]["value"] == "resend: envio_falhou"
    assert first["tags"] == {"integration": "resend", "reason": "envio_falhou"}
    assert EMAIL not in json.dumps(first)


def test_a_failure_in_the_monitoring_does_not_change_the_response(client, sent_events, monkeypatch):
    def break_monitoring(*args, **kwargs):
        raise RuntimeError("monitoramento quebrado")

    monkeypatch.setattr(sentry_sdk, "new_scope", break_monitoring)
    monkeypatch.setattr(users.id_token, "verify_oauth2_token", lambda *args: (_ for _ in ()).throw(TransportError("fora")))
    assert client.post("/users/auth/google", json={"token": JWT}).status_code == 503


def test_invalid_dsn_does_not_stop_the_application():
    monitoring.start(dsn="isto-nao-e-um-dsn")
    assert not sentry_sdk.get_client().is_active()


def test_google_unavailable_is_reported(client, sent_events, monkeypatch):
    def unavailable(*args):
        raise TransportError(f"Could not fetch certificates {JWT}")

    monkeypatch.setattr(users.id_token, "verify_oauth2_token", unavailable)
    assert client.post("/users/auth/google", json={"token": JWT}).status_code == 503
    [event] = sent_events
    assert event["tags"]["integration"] == "google_login"
    assert JWT not in json.dumps(event)


def test_invalid_google_token_is_not_reported(client, sent_events, monkeypatch):
    def invalid(*args):
        raise ValueError("Token expired")

    monkeypatch.setattr(users.id_token, "verify_oauth2_token", invalid)
    assert client.post("/users/auth/google", json={"token": JWT}).status_code == 401
    assert sent_events == []


def test_health_check_with_the_database_down_is_not_reported(client, sent_events, monkeypatch):
    from sqlalchemy.exc import OperationalError

    def down(*args, **kwargs):
        raise OperationalError("SELECT 1", {}, Exception("fora"))

    monkeypatch.setattr("sqlalchemy.orm.Session.execute", down)
    assert client.get("/health").status_code == 503
    assert sent_events == []
