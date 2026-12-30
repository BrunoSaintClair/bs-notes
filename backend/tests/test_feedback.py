import json

import pytest
from sqlalchemy.exc import OperationalError

import models
from routers import feedback as feedback_router

MESSAGE = {"name": "Visitante", "email": "visitante@example.com", "message": "Gostei do artigo"}


@pytest.fixture(autouse=True)
def no_previous_submissions():
    feedback_router.recent_submissions.clear()


@pytest.fixture
def emails(monkeypatch):
    sent = []
    monkeypatch.setattr(feedback_router.resend, "api_key", "chave-de-teste")
    monkeypatch.setattr(feedback_router.resend.Emails, "send", sent.append)
    return sent


@pytest.fixture
def broken_email(monkeypatch):
    def fail(params):
        raise RuntimeError(f"Resend recusou {params['reply_to']}")

    monkeypatch.setattr(feedback_router.resend, "api_key", "chave-de-teste")
    monkeypatch.setattr(feedback_router.resend.Emails, "send", fail)


@pytest.fixture
def broken_database(monkeypatch):
    def fail(self):
        raise OperationalError("INSERT", MESSAGE, Exception("fora"))

    monkeypatch.setattr("sqlalchemy.orm.Session.commit", fail)


def test_message_is_saved_and_emailed(client, db, emails):
    assert client.post("/feedback/", json=MESSAGE).status_code == 200
    saved = db.query(models.Feedback).one()
    assert (saved.name, saved.email, saved.message) == tuple(MESSAGE.values())
    assert saved.email_status == "sent"
    assert saved.read_at is None
    [email] = emails
    assert email["to"] == ["admin@example.com"]
    assert email["reply_to"] == MESSAGE["email"]
    assert MESSAGE["message"] in email["html"]


def test_email_failure_keeps_the_message_and_alerts(client, db, broken_email, sent_events):
    assert client.post("/feedback/", json=MESSAGE).status_code == 200
    assert db.query(models.Feedback).one().email_status == "failed"
    [event] = sent_events
    assert event["tags"] == {"integration": "resend", "reason": "envio_falhou"}
    everything = json.dumps(event)
    for private in MESSAGE.values():
        assert private not in everything


def test_without_resend_the_message_is_only_saved(client, db, sent_events):
    assert client.post("/feedback/", json=MESSAGE).status_code == 200
    assert db.query(models.Feedback).one().email_status == "pending"
    assert sent_events == []


def test_without_database_the_email_is_still_sent(client, emails, broken_database, sent_events):
    assert client.post("/feedback/", json=MESSAGE).status_code == 200
    assert len(emails) == 1
    assert [event["tags"]["reason"] for event in sent_events] == ["feedback_nao_salvo"]
    assert MESSAGE["message"] not in json.dumps(sent_events)


def test_without_database_and_email_the_visitor_sees_an_error(client, broken_email, broken_database):
    assert client.post("/feedback/", json=MESSAGE).status_code == 500


def test_null_character_does_not_break(client, db):
    assert client.post("/feedback/", json={**MESSAGE, "message": "a\0b"}).status_code == 200
    assert db.query(models.Feedback).one().message == "ab"


def test_too_many_submissions_are_refused(client, db, monkeypatch):
    now = 1000.0
    monkeypatch.setattr(feedback_router.time, "monotonic", lambda: now)
    answers = [client.post("/feedback/", json=MESSAGE).status_code for _ in range(6)]
    assert answers == [200] * 5 + [429]
    assert db.query(models.Feedback).count() == 5
    now += 61
    assert client.post("/feedback/", json=MESSAGE).status_code == 200


@pytest.mark.parametrize(
    ("method", "path"),
    [("GET", "/feedback/"), ("PATCH", "/feedback/{id}"), ("DELETE", "/feedback/{id}")],
)
def test_only_the_admin_has_access(client, db, visitor_headers, method, path):
    client.post("/feedback/", json=MESSAGE)
    url = path.format(id=db.query(models.Feedback.id).scalar())
    body = {"is_read": True} if method == "PATCH" else None
    assert client.request(method, url, json=body).status_code == 401
    assert client.request(method, url, json=body, headers=visitor_headers).status_code == 403
    assert db.query(models.Feedback).one().read_at is None


def test_admin_reads_filters_and_deletes(client, db, admin_headers):
    for number in range(3):
        db.add(models.Feedback(name=f"Pessoa {number}", message="<script>alert(1)</script>"))
        db.commit()

    page = client.get("/feedback/?size=2", headers=admin_headers).json()
    assert [item["name"] for item in page["items"]] == ["Pessoa 2", "Pessoa 1"]
    assert (page["total"], page["unread"], page["pages"]) == (3, 3, 2)
    assert page["items"][0]["message"] == "<script>alert(1)</script>"

    url = f"/feedback/{page['items'][0]['id']}"
    read_at = client.patch(url, json={"is_read": True}, headers=admin_headers).json()["read_at"]
    assert read_at
    # Repetir não muda a data da leitura
    assert client.patch(url, json={"is_read": True}, headers=admin_headers).json()["read_at"] == read_at

    page = client.get("/feedback/?only_unread=true", headers=admin_headers).json()
    assert [item["name"] for item in page["items"]] == ["Pessoa 1", "Pessoa 0"]
    assert (page["total"], page["unread"]) == (2, 2)

    assert client.patch(url, json={"is_read": False}, headers=admin_headers).json()["read_at"] is None
    assert client.delete(url, headers=admin_headers).status_code == 204
    assert client.delete(url, headers=admin_headers).status_code == 404
    assert client.get("/feedback/", headers=admin_headers).json()["total"] == 2
