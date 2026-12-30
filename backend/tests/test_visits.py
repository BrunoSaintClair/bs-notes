from datetime import datetime, timedelta, timezone
from uuid import uuid4
from zoneinfo import ZoneInfo

import models

BRASILIA = ZoneInfo("America/Sao_Paulo")


def add_visit(db, moment, visitor=None):
    db.add(models.Visit(visitor_id=visitor or uuid4(), created_at=moment))
    db.commit()


def test_days_follow_the_brasilia_time_zone_and_include_empty_ones(client, db, admin_headers):
    today = datetime.now(BRASILIA).replace(hour=0, minute=0, second=0, microsecond=0)
    visitor = uuid4()
    # 23h59 e 0h00 em Brasília caem no mesmo dia em UTC
    add_visit(db, (today - timedelta(days=2, minutes=1)).astimezone(timezone.utc))
    add_visit(db, (today - timedelta(days=2)).astimezone(timezone.utc), visitor)
    add_visit(db, (today - timedelta(days=2) + timedelta(hours=1)).astimezone(timezone.utc), visitor)

    stats = client.get("/visits/stats", headers=admin_headers).json()

    assert [(day["visitors"], day["views"]) for day in stats["days"]] == [(1, 1), (1, 2), (0, 0), (0, 0)]
    assert stats["days"][-1]["day"] == today.date().isoformat()
    assert stats["days"][0]["day"] == stats["since"]


def test_days_respect_the_period_and_the_chart_limit(client, db, admin_headers):
    now = datetime.now(timezone.utc)
    add_visit(db, now - timedelta(days=200))
    add_visit(db, now)

    def days(query):
        return client.get(f"/visits/stats{query}", headers=admin_headers).json()["days"]

    assert len(days("?days=7")) == 7
    assert len(days("")) == 90
    assert sum(day["views"] for day in days("")) == 1


def test_no_visits(client, admin_headers):
    stats = client.get("/visits/stats?days=7", headers=admin_headers).json()
    assert stats["since"] is None
    assert stats["days"] == []
