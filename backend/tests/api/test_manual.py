import pytest

pytestmark = pytest.mark.django_db

MANUAL = "/api/manual/"


def test_requires_authentication(client):
    assert client.get(MANUAL).status_code == 401


def test_signed_in_user_gets_the_pdf_inline(alice):
    response = alice.get(MANUAL)

    assert response.status_code == 200
    assert response["Content-Type"] == "application/pdf"
    assert response["Content-Disposition"].startswith("inline")
    assert "ShareFrame-Anleitung.pdf" in response["Content-Disposition"]
    assert b"".join(response.streaming_content).startswith(b"%PDF")
