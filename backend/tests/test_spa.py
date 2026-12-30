import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

import models
from spa import mount_spa

INDEX = """<head>
<!-- meta:inicio -->
<title>genérico</title>
<!-- meta:fim -->
</head><script src="/assets/index-abc.js"></script>"""


def add_post(db, **fields):
    author = models.User(username="Autora", email="autora@example.com", google_id="1")
    db.add(models.Post(description="Resumo", content="x", date="2026-01-01", user=author, **fields))
    db.commit()


@pytest.fixture
def pages(tmp_path):
    index_file = tmp_path / "index.html"
    index_file.write_text(INDEX, encoding="utf-8")
    app = FastAPI()
    mount_spa(app, str(index_file))
    return TestClient(app)


def test_public_post_has_its_own_preview(pages, db):
    add_post(db, title="Título & prévia", slug="meu-post", is_public=True)
    response = pages.get("/post/meu-post")
    assert response.status_code == 200
    assert response.headers["cache-control"] == "no-cache"
    assert '<meta property="og:title" content="Título &amp; prévia | BS Notes" />' in response.text
    assert "genérico" not in response.text
    assert "/assets/index-abc.js" in response.text


def test_private_or_missing_post_is_404_without_revealing_it(pages, db):
    add_post(db, title="Segredo", slug="rascunho", is_public=False)
    for path in ("/post/rascunho", "/post/nao-existe", "/index.html"):
        response = pages.get(path)
        assert response.status_code == 404
        assert "text/html" in response.headers["content-type"]
        assert "Segredo" not in response.text


def test_unknown_api_route_does_not_return_the_page(pages):
    response = pages.get("/posts/a/b")
    assert response.status_code == 404
    assert response.json() == {"detail": "Endpoint não encontrado"}
