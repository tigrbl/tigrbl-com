from uuid import uuid4

import pytest
from fastapi.testclient import TestClient

import contact_api

PATH = "/api/forms/contact"
PAYLOAD = {"submission_id": str(uuid4()), "name": "Fixture", "email": "visitor@example.com", "message": "Example inquiry"}


@pytest.fixture
def messages(monkeypatch):
    sent = []

    class FakeRelay:
        def __init__(self, key, timeout):
            assert timeout == 8
            self.key = key

        def send(self, **message):
            sent.append((self.key, message))

    monkeypatch.setattr(contact_api, "RelayClient", FakeRelay)
    for host in ("COM", "DEV"):
        monkeypatch.setenv(f"TIGRBL_{host}_CONTACT_FROM", f"sender-{host.lower()}@example.com")
        monkeypatch.setenv(f"TIGRBL_{host}_CONTACT_TO", f"recipient-{host.lower()}@example.com")
        monkeypatch.setenv(f"TIGRBL_{host}_CONTACT_RELAY_KEY", f"fixture-{host.lower()}")
    return sent


def submit(host, payload=PAYLOAD, headers=None):
    with TestClient(contact_api.app, base_url=f"https://{host}") as client:
        return client.post(PATH, headers={"Origin": f"https://{host}"} if headers is None else headers, json=payload)


def test_hosts_route_to_independent_accounts_and_retry_keys(messages):
    for host in ("tigrbl.com", "www.tigrbl.com", "tigrbl.dev"):
        response = submit(host)
        assert response.status_code == 202
        assert response.json() == {"ok": True}
        assert response.headers["cache-control"] == "no-store"

    assert messages[0] == messages[1]
    assert messages[0][0] == "fixture-com"
    assert messages[2][0] == "fixture-dev"
    assert messages[0][1]["to"] == ["recipient-com@example.com"]
    assert messages[2][1]["to"] == ["recipient-dev@example.com"]
    assert messages[0][1]["idempotency_key"] != messages[2][1]["idempotency_key"]


def test_unconfigured_invalid_or_cross_origin_requests_are_not_delivered(messages, monkeypatch):
    assert submit("tigrbl.io").status_code == 403
    assert submit("tigrbl.com", headers={"Origin": "https://tigrbl.dev"}).status_code == 403
    assert submit("tigrbl.com", headers={}).status_code == 403
    assert submit("tigrbl.com", {**PAYLOAD, "recipient": "elsewhere@example.com"}).status_code == 400
    assert submit("tigrbl.com", {**PAYLOAD, "company": "filled"}).status_code == 400
    assert submit("tigrbl.com", {**PAYLOAD, "message": "a" * 25000}).status_code == 413
    monkeypatch.delenv("TIGRBL_DEV_CONTACT_TO")
    assert submit("tigrbl.dev").status_code == 503
    assert messages == []


def test_relay_failure_never_reports_acceptance(messages, monkeypatch):
    def fail(*args, **kwargs):
        raise TimeoutError

    monkeypatch.setattr(contact_api, "RelayClient", fail)
    response = submit("tigrbl.com")
    assert response.status_code == 503
    assert response.json() == {"ok": False}
    assert messages == []


def test_single_site_mode_accepts_only_the_configured_domain(messages, monkeypatch):
    monkeypatch.setenv("CONTACT_SITE_DOMAIN", "product.example")
    monkeypatch.setenv("CONTACT_SITE_FROM", "sender@example.com")
    monkeypatch.setenv("CONTACT_SITE_TO", "recipient@example.com")
    monkeypatch.setenv("CONTACT_SITE_RELAY_KEY", "fixture-generic")
    assert submit("tigrbl.com").status_code == 403
    assert submit("www.product.example").status_code == 202
    assert messages[0][0] == "fixture-generic"
    assert messages[0][1]["to"] == ["recipient@example.com"]
