import pytest
from django.conf import settings
from rest_framework_simplejwt.tokens import RefreshToken

from tests.support import seed
from tests.support.helpers.auth import CookieClient, sign_in
from user_core.models import User

pytestmark = pytest.mark.django_db

CSRF_URL = "/api/auth/csrf/"
CREATE_URL = "/api/auth/jwt/create/"
REFRESH_URL = "/api/auth/jwt/refresh/"
VERIFY_URL = "/api/auth/jwt/verify/"
LOGOUT_URL = "/api/auth/jwt/logout/"
CLEAR_CACHE_URL = "/api/auth/clear-cache/"
ME_URL = "/api/auth/users/me/"


def test_csrf_endpoint_sets_the_cookie(client):
    response = client.get(CSRF_URL)

    assert response.status_code == 204
    assert client.cookies["csrftoken"].value


def test_sign_in_sets_both_auth_cookies_and_hides_the_tokens(client):
    client.get(CSRF_URL)
    email, password = seed.credentials(seed.ALICE)

    response = client.post(
        CREATE_URL, {"email": email, "password": password}, format="json"
    )

    assert response.status_code == 200
    assert response.data == {"detail": "Authenticated."}
    access = client.cookies[settings.AUTH_COOKIE_ACCESS_NAME]
    refresh = client.cookies[settings.AUTH_COOKIE_REFRESH_NAME]
    assert access["httponly"] and refresh["httponly"]
    assert access["path"] == settings.AUTH_COOKIE_ACCESS_PATH
    assert refresh["path"] == settings.AUTH_COOKIE_REFRESH_PATH
    assert access["samesite"] == settings.AUTH_COOKIE_SAMESITE


def test_sign_in_rejects_a_wrong_password(client):
    client.get(CSRF_URL)
    email, _ = seed.credentials(seed.ALICE)

    response = client.post(
        CREATE_URL, {"email": email, "password": "wrong-pass1"}, format="json"
    )

    assert response.status_code == 401
    assert settings.AUTH_COOKIE_ACCESS_NAME not in client.cookies


def test_the_access_cookie_authenticates(alice):
    response = alice.get(ME_URL)

    assert response.status_code == 200
    assert response.data["username"] == seed.ALICE


def test_an_authorization_header_is_ignored(client):
    """CookieJWTAuthentication reads the cookie only; Bearer is no longer accepted."""
    token = RefreshToken.for_user(User.objects.get(username=seed.ALICE))

    response = client.get(
        ME_URL, headers={"Authorization": f"Bearer {token.access_token}"}
    )

    assert response.status_code == 401


def test_unsafe_requests_need_the_csrf_header(alice):
    alice.cookies.pop("csrftoken")

    response = alice.patch(ME_URL, {"username": "nope"}, format="json")

    assert response.status_code == 403
    assert response.json() == {
        "detail": "CSRF Failed: Request rejected.",
        "code": "permission_denied",
    }


def test_a_csrf_rejection_does_not_echo_the_origin(alice):
    response = alice.patch(
        ME_URL,
        {"username": "nope"},
        format="json",
        headers={"origin": "https://evil.example"},
    )

    assert response.status_code == 403
    assert "evil.example" not in response.content.decode()


def test_refresh_rotates_and_blacklists_the_old_token(alice):
    original = alice.refresh_token

    response = alice.post(REFRESH_URL, {}, format="json")

    assert response.status_code == 200
    assert alice.refresh_token != original

    stale = CookieClient()
    stale.get(CSRF_URL)
    stale.cookies[settings.AUTH_COOKIE_REFRESH_NAME] = original
    assert stale.post(REFRESH_URL, {}, format="json").status_code == 401


def test_a_token_from_before_a_password_change_is_refused(alice, caplog):
    user = User.objects.get(username=seed.ALICE)
    user.set_password("changed-elsewhere1")
    user.save()

    with caplog.at_level("INFO", logger="admin.audit"):
        response = alice.post(REFRESH_URL, {}, format="json")

    assert response.status_code == 401
    assert "Token refresh rejected (revoked)" in caplog.text
    assert alice.get(ME_URL).status_code == 401


def test_a_token_without_the_password_claim_is_refused(client):
    """Sessions from before revocation was switched on end once."""
    legacy = RefreshToken.for_user(User.objects.get(username=seed.ALICE))
    del legacy["hash_password"]
    client.get(CSRF_URL)
    client.cookies[settings.AUTH_COOKIE_REFRESH_NAME] = str(legacy)

    assert client.post(REFRESH_URL, {}, format="json").status_code == 401


def test_the_access_cookie_lives_as_long_as_the_token(client):
    sign_in(client)

    cookie = client.cookies[settings.AUTH_COOKIE_ACCESS_NAME]
    assert int(cookie["max-age"]) == int(
        settings.SIMPLE_JWT["ACCESS_TOKEN_LIFETIME"].total_seconds()
    )


def test_refresh_without_the_cookie_is_unauthorized(client):
    client.get(CSRF_URL)

    response = client.post(REFRESH_URL, {}, format="json")

    assert response.status_code == 401


def test_verify_accepts_the_access_token(alice):
    response = alice.post(VERIFY_URL, {"token": alice.access_token}, format="json")

    assert response.status_code == 200


def test_logout_clears_the_cookies_and_kills_the_session(alice):
    response = alice.post(LOGOUT_URL, {}, format="json")

    assert response.status_code == 204
    assert alice.cookies[settings.AUTH_COOKIE_ACCESS_NAME].value == ""
    assert alice.get(ME_URL).status_code == 401


def test_logout_does_not_wait_for_the_cache_to_clear(alice):
    response = alice.post(LOGOUT_URL, {}, format="json")

    assert "Clear-Site-Data" not in response


def test_clear_cache_clears_the_http_cache_without_a_session(alice):
    alice.post(LOGOUT_URL, {}, format="json")

    response = alice.post(CLEAR_CACHE_URL, {}, format="json")

    assert response.status_code == 204
    assert response["Clear-Site-Data"] == '"cache"'


def test_clear_cache_requires_the_csrf_token(alice):
    alice.cookies.pop("csrftoken")

    response = alice.post(CLEAR_CACHE_URL, {}, format="json")

    assert response.status_code == 403
    assert "Clear-Site-Data" not in response


class TestAudit:
    def test_a_sign_in_names_its_channel(self, client, caplog):
        with caplog.at_level("INFO", logger="admin.audit"):
            sign_in(client)

        assert "Login: " in caplog.text
        assert "via app" in caplog.text

    def test_a_refresh_names_the_user(self, alice, caplog):
        user = User.objects.get(username=seed.ALICE)

        with caplog.at_level("INFO", logger="admin.audit"):
            alice.post(REFRESH_URL, {}, format="json")

        assert f"Token refreshed: user {user.pk} from" in caplog.text

    def test_a_refresh_without_the_cookie_is_audited(self, client, caplog):
        client.get(CSRF_URL)

        with caplog.at_level("INFO", logger="admin.audit"):
            client.post(REFRESH_URL, {}, format="json")

        assert "Token refresh rejected (missing)" in caplog.text

    def test_a_forged_refresh_cookie_is_audited(self, client, caplog):
        client.get(CSRF_URL)
        client.cookies[settings.AUTH_COOKIE_REFRESH_NAME] = "forged.token.value"

        with caplog.at_level("INFO", logger="admin.audit"):
            client.post(REFRESH_URL, {}, format="json")

        assert "Token refresh rejected (invalid)" in caplog.text

    def test_a_logout_names_the_user(self, alice, caplog):
        user = User.objects.get(username=seed.ALICE)

        with caplog.at_level("INFO", logger="admin.audit"):
            alice.post(LOGOUT_URL, {}, format="json")

        assert f"Logout: user {user.pk} from" in caplog.text

    def test_a_logout_with_a_forged_cookie_names_no_user(self, client, caplog):
        client.get(CSRF_URL)
        client.cookies[settings.AUTH_COOKIE_REFRESH_NAME] = "forged.token.value"

        with caplog.at_level("INFO", logger="admin.audit"):
            client.post(LOGOUT_URL, {}, format="json")

        assert "Logout: user unknown from" in caplog.text

    def test_a_forged_access_cookie_is_audited(self, client, caplog):
        client.cookies[settings.AUTH_COOKIE_ACCESS_NAME] = "forged.token.value"

        with caplog.at_level("INFO", logger="admin.audit"):
            response = client.get(ME_URL)

        assert response.status_code == 401
        assert "Access token rejected from" in caplog.text

    def test_no_token_reaches_the_log(self, alice, caplog):
        with caplog.at_level("INFO", logger="admin.audit"):
            alice.post(REFRESH_URL, {}, format="json")
            tokens = (alice.access_token, alice.refresh_token)
            alice.post(LOGOUT_URL, {}, format="json")

        assert all(tokens)
        assert not any(token in caplog.text for token in tokens)
