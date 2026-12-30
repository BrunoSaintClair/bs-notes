"""Os testes usam um PostgreSQL de verdade e apagam os dados dele: por isso o endereço vem de
TEST_DATABASE_URL, e nunca do .env."""
import os
import sys
from pathlib import Path

import pytest

TEST_DATABASE_URL = os.environ.get("TEST_DATABASE_URL")
if not TEST_DATABASE_URL:
    pytest.exit("Defina TEST_DATABASE_URL com um banco só para testes (os dados dele são apagados).", returncode=1)

os.environ.update(
    DATABASE_URL=TEST_DATABASE_URL,
    JWT_SECRET="segredo-usado-somente-nos-testes-automatizados",
    GOOGLE_CLIENT_ID="cliente-de-teste",
    ADMIN_EMAIL="admin@example.com",
    RESEND_API_KEY="",
    SENTRY_DSN="",
)
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import sentry_sdk  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402
from sentry_sdk.transport import Transport  # noqa: E402

import monitoring  # noqa: E402
from database import Base, SessionLocal  # noqa: E402
from main import app  # noqa: E402
from routers.users import create_access_token  # noqa: E402


@pytest.fixture(autouse=True)
def empty_database():
    with SessionLocal() as session:
        for table in reversed(Base.metadata.sorted_tables):
            session.execute(table.delete())
        session.commit()


@pytest.fixture
def db():
    with SessionLocal() as session:
        yield session


@pytest.fixture
def client():
    # Um erro não tratado vira 500, como em produção, em vez de interromper o teste
    return TestClient(app, raise_server_exceptions=False)


@pytest.fixture
def admin_headers():
    return {"Authorization": f"Bearer {create_access_token('admin@example.com')}"}


@pytest.fixture
def visitor_headers():
    return {"Authorization": f"Bearer {create_access_token('visitante@example.com')}"}


@pytest.fixture
def sent_events():
    """Liga o monitoramento com um envio falso e devolve os eventos que sairiam do servidor."""
    events = []

    class FakeTransport(Transport):
        def capture_envelope(self, envelope):
            events.extend(item.payload.json for item in envelope.items)

    monitoring.start(dsn="https://chave@erros.example.com/1", transport=FakeTransport)
    yield events
    sentry_sdk.get_global_scope().set_client(None)
