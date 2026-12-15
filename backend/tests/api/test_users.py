import pytest
from django.conf import settings
from django.contrib.auth.tokens import default_token_generator
from django.core import mail
from djoser.utils import encode_uid
from freezegun import freeze_time

from tests.support import seed
from tests.support.factories import UserFactory
from tests.support.helpers.mail import break_delivery
from user_core import email_change
from user_core.blacklist import USERNAME_BLACKLIST
from user_core.models import User

pytestmark = pytest.mark.django_db

ME_URL = "/api/auth/users/me/"
USERS_URL = "/api/auth/users/"
SET_PASSWORD_URL = "/api/auth/users/set_password/"
REQUEST_EMAIL_CHANGE_URL = "/api/auth/users/request_email_change/"
CONFIRM_EMAIL_CHANGE_URL = "/api/auth/users/confirm_email_change/"
RESET_PASSWORD_CONFIRM_URL = "/api/auth/users/reset_password_confirm/"
REFRESH_URL = "/api/auth/jwt/refresh/"
NEW_PASSWORD = {
    "current_password": "factory-pass1",
    "new_password": "brand-new-pass1",
    "re_new_password": "brand-new-pass1",
}


def test_me_requires_authentication(client):
    assert client.get(ME_URL).status_code == 401


def test_me_returns_the_profile_with_its_account(alice):
    response = alice.get(ME_URL)

    assert response.status_code == 200
    assert response.data["username"] == seed.ALICE
    assert (
        response.data["account"]["friendship_user_search_code"]
        == seed.user(seed.ALICE)["friendship_code"]
    )


def test_me_reports_a_real_address(alice):
    assert alice.get(ME_URL).data["has_email"] is True


def test_me_reports_a_placeholder_address(client_for):
    assert client_for(seed.NOMAIL).get(ME_URL).data["has_email"] is False


def test_a_password_reset_for_a_placeholder_sends_nothing(client):
    response = client.post(
        f"{USERS_URL}reset_password/",
        {"email": seed.user(seed.NOMAIL)["email"]},
        format="json",
    )

    assert response.status_code == 204
    assert mail.outbox == []


class TestUpdateProfile:
    def test_the_username_can_be_changed(self, client_as):
        user = UserFactory(is_active=True)

        response = client_as(user).patch(
            ME_URL, {"username": "renamed_user"}, format="json"
        )

        assert response.status_code == 200
        user.refresh_from_db()
        assert user.username == "renamed_user"

    def test_the_search_flag_travels_with_the_profile(self, client_as):
        user = UserFactory(is_active=True)

        response = client_as(user).patch(
            ME_URL, {"account": {"friendship_user_searchable": False}}, format="json"
        )

        assert response.status_code == 200
        assert not User.objects.get(pk=user.pk).account.friendship_user_searchable

    def test_the_email_is_read_only(self, client_as):
        user = UserFactory(is_active=True)
        original = user.email

        client_as(user).patch(ME_URL, {"email": "new@shareframe.local"}, format="json")

        user.refresh_from_db()
        assert user.email == original

    # The app compares it with changelog dates, so it must not be editable.
    def test_the_join_date_is_returned_and_read_only(self, client_as):
        user = UserFactory(is_active=True)
        original = user.date_joined

        response = client_as(user).patch(
            ME_URL, {"date_joined": "2000-01-01T00:00:00Z"}, format="json"
        )

        user.refresh_from_db()
        assert user.date_joined == original
        assert response.data["date_joined"]

    def test_a_blacklisted_username_is_refused(self, client_as):
        user = UserFactory(is_active=True)
        original = user.username

        response = client_as(user).patch(
            ME_URL, {"username": USERNAME_BLACKLIST[0]}, format="json"
        )

        assert response.status_code == 400
        user.refresh_from_db()
        assert user.username == original

    def test_the_csrf_header_is_required(self, client_as):
        user = UserFactory(is_active=True)
        client = client_as(user)
        client.cookies.pop("csrftoken")

        assert (
            client.patch(ME_URL, {"username": "nope"}, format="json").status_code == 403
        )


class TestDeleteAccount:
    def test_the_correct_password_deletes_the_account(self, client_as):
        user = UserFactory(is_active=True)

        response = client_as(user).delete(
            ME_URL, {"password": "factory-pass1"}, format="json"
        )

        assert response.status_code == 204
        assert not User.objects.filter(pk=user.pk).exists()

    def test_the_auth_cookies_are_cleared(self, client_as):
        user = UserFactory(is_active=True)

        response = client_as(user).delete(
            ME_URL, {"password": "factory-pass1"}, format="json"
        )

        for name in (
            settings.AUTH_COOKIE_ACCESS_NAME,
            settings.AUTH_COOKIE_REFRESH_NAME,
        ):
            assert response.cookies[name].value == ""

    def test_a_failed_farewell_mail_still_signs_out(self, client_as, monkeypatch):
        user = UserFactory(is_active=True)
        client = client_as(user)
        break_delivery(monkeypatch)

        response = client.delete(ME_URL, {"password": "factory-pass1"}, format="json")

        assert response.status_code == 204
        assert not User.objects.filter(pk=user.pk).exists()
        assert response.cookies[settings.AUTH_COOKIE_ACCESS_NAME].value == ""

    def test_a_wrong_password_answers_400(self, client_as):
        user = UserFactory(is_active=True)

        response = client_as(user).delete(
            ME_URL, {"password": "not-the-password1"}, format="json"
        )

        assert response.status_code == 400
        assert response.data["code"] == "wrong_password"
        assert User.objects.filter(pk=user.pk).exists()

    def test_a_wrong_password_is_audited(self, client_as, caplog):
        with caplog.at_level("INFO", logger="admin.audit"):
            client_as(UserFactory(is_active=True)).delete(
                ME_URL, {"password": "not-the-password1"}, format="json"
            )

        assert "Password rejected (wrong_password)" in caplog.text

    def test_a_wrong_password_sends_no_mail(self, client_as):
        """A re-check of the current user is not a login, so nothing is notified."""
        client = client_as(UserFactory(is_active=True))
        before = len(mail.outbox)

        client.delete(ME_URL, {"password": "not-the-password1"}, format="json")

        assert len(mail.outbox) == before

    def test_the_password_is_required(self, client_as):
        user = UserFactory(is_active=True)

        assert client_as(user).delete(ME_URL, {}, format="json").status_code == 400

    def test_the_user_is_told_by_mail(self, client_as):
        user = UserFactory(is_active=True)
        before = len(mail.outbox)

        client_as(user).delete(ME_URL, {"password": "factory-pass1"}, format="json")

        assert len(mail.outbox) > before

    def test_the_deletion_is_audited(self, client_as, caplog):
        user = UserFactory(is_active=True)

        with caplog.at_level("INFO", logger="admin.audit"):
            client_as(user).delete(ME_URL, {"password": "factory-pass1"}, format="json")

        assert f"Account deleted: {user.email}" in caplog.text


class TestSetPassword:
    def test_changes_the_password(self, client_as):
        user = UserFactory(is_active=True)

        response = client_as(user).post(
            SET_PASSWORD_URL,
            {
                "current_password": "factory-pass1",
                "new_password": "brand-new-pass1",
                "re_new_password": "brand-new-pass1",
            },
            format="json",
        )

        assert response.status_code == 204
        assert User.objects.get(pk=user.pk).check_password("brand-new-pass1")

    def test_other_sessions_end(self, client_as):
        user = UserFactory(is_active=True)
        changer, other = client_as(user), client_as(user)

        changer.post(SET_PASSWORD_URL, NEW_PASSWORD, format="json")

        assert other.get(ME_URL).status_code == 401
        assert other.post(REFRESH_URL, {}, format="json").status_code == 401

    def test_the_changing_session_stays_signed_in(self, client_as):
        user = UserFactory(is_active=True)
        changer = client_as(user)

        changer.post(SET_PASSWORD_URL, NEW_PASSWORD, format="json")

        assert changer.get(ME_URL).status_code == 200
        assert changer.post(REFRESH_URL, {}, format="json").status_code == 200

    def test_a_rejected_change_keeps_every_session(self, client_as):
        user = UserFactory(is_active=True)
        changer, other = client_as(user), client_as(user)

        changer.post(
            SET_PASSWORD_URL,
            {**NEW_PASSWORD, "current_password": "wrong-pass1"},
            format="json",
        )

        assert other.get(ME_URL).status_code == 200

    def test_the_change_is_audited(self, client_as, caplog):
        user = UserFactory(is_active=True)

        with caplog.at_level("INFO", logger="admin.audit"):
            client_as(user).post(
                SET_PASSWORD_URL,
                {
                    "current_password": "factory-pass1",
                    "new_password": "brand-new-pass1",
                    "re_new_password": "brand-new-pass1",
                },
                format="json",
            )

        assert f"Password changed: {user.email}" in caplog.text

    def test_a_refused_change_is_not_audited(self, client_as, caplog):
        user = UserFactory(is_active=True)

        with caplog.at_level("INFO", logger="admin.audit"):
            client_as(user).post(
                SET_PASSWORD_URL,
                {
                    "current_password": "wrong-pass1",
                    "new_password": "brand-new-pass1",
                    "re_new_password": "brand-new-pass1",
                },
                format="json",
            )

        assert "Password changed" not in caplog.text

    def test_a_refusal_is_audited_with_the_failed_rules(self, client_as, caplog):
        with caplog.at_level("INFO", logger="admin.audit"):
            response = client_as(UserFactory(is_active=True)).post(
                SET_PASSWORD_URL,
                {
                    "current_password": "factory-pass1",
                    "new_password": "1234567",
                    "re_new_password": "1234567",
                },
                format="json",
            )

        assert response.data["code"] == "password_invalid"
        assert (
            "Password rejected (password_invalid: password_entirely_numeric,"
            "password_too_common,password_too_short)" in caplog.text
        )
        assert "1234567" not in caplog.text

    def test_eleven_characters_are_too_short(self, client_as, caplog):
        with caplog.at_level("INFO", logger="admin.audit"):
            response = client_as(UserFactory(is_active=True)).post(
                SET_PASSWORD_URL,
                {
                    "current_password": "factory-pass1",
                    "new_password": "lantern-42x",
                    "re_new_password": "lantern-42x",
                },
                format="json",
            )

        assert response.status_code == 400
        assert "Password rejected (password_invalid: password_too_short)" in caplog.text

    def test_a_wrong_current_password_is_audited(self, client_as, caplog):
        with caplog.at_level("INFO", logger="admin.audit"):
            client_as(UserFactory(is_active=True)).post(
                SET_PASSWORD_URL,
                {
                    "current_password": "wrong-pass1",
                    "new_password": "brand-new-pass1",
                    "re_new_password": "brand-new-pass1",
                },
                format="json",
            )

        assert "Password rejected (wrong_password)" in caplog.text

    def test_the_current_password_must_match(self, client_as):
        user = UserFactory(is_active=True)

        response = client_as(user).post(
            SET_PASSWORD_URL,
            {
                "current_password": "wrong-pass1",
                "new_password": "brand-new-pass1",
                "re_new_password": "brand-new-pass1",
            },
            format="json",
        )

        assert response.status_code == 400
        assert response.data["code"] == "wrong_password"

    def test_the_two_new_passwords_must_agree(self, client_as):
        user = UserFactory(is_active=True)

        response = client_as(user).post(
            SET_PASSWORD_URL,
            {
                "current_password": "factory-pass1",
                "new_password": "brand-new-pass1",
                "re_new_password": "something-else1",
            },
            format="json",
        )

        assert response.status_code == 400
        assert response.data["code"] == "password_mismatch"


class TestResetPasswordConfirm:
    def confirm(self, client, user):
        return client.post(
            RESET_PASSWORD_CONFIRM_URL,
            {
                "uid": encode_uid(user.pk),
                "token": default_token_generator.make_token(user),
                "new_password": "brand-new-pass1",
                "re_new_password": "brand-new-pass1",
            },
            format="json",
        )

    def test_sets_the_new_password(self, client):
        user = UserFactory(is_active=True)

        assert self.confirm(client, user).status_code == 204
        assert User.objects.get(pk=user.pk).check_password("brand-new-pass1")

    def test_every_session_ends(self, client, client_as):
        user = UserFactory(is_active=True)
        session = client_as(user)
        # Signing in moved last_login, which the reset token is derived from.
        user.refresh_from_db()

        self.confirm(client, user)

        assert session.get(ME_URL).status_code == 401
        assert session.post(REFRESH_URL, {}, format="json").status_code == 401

    def test_a_spent_token_is_coded(self, client):
        user = UserFactory(is_active=True)
        self.confirm(client, user)

        response = self.confirm(client, user)

        assert response.status_code == 400
        assert response.data["code"] == "reset_link_invalid"

    def test_the_reset_is_audited(self, client, caplog):
        user = UserFactory(is_active=True)

        with caplog.at_level("INFO", logger="admin.audit"):
            self.confirm(client, user)

        assert f"Password reset: {user.email}" in caplog.text


@pytest.mark.parametrize(
    "method,path",
    [
        ("post", ""),
        ("delete", "1/"),
        ("post", "set_email/"),
        ("post", "reset_email/"),
        ("post", "reset_email_confirm/"),
    ],
)
def test_the_disabled_verbs_answer_405(alice, method, path):
    response = getattr(alice, method)(f"{USERS_URL}{path}", {}, format="json")

    assert response.status_code == 405


class TestEmailChange:
    @pytest.fixture
    def user(self):
        return UserFactory(is_active=True, email="before@example.com")

    def request_change(self, client, new_email, password="factory-pass1"):
        return client.post(
            REQUEST_EMAIL_CHANGE_URL,
            {"current_password": password, "new_email": new_email},
            format="json",
        )

    def token_for(self, user, new_email):
        return email_change.make_token(user, new_email)

    def test_requesting_needs_a_signed_in_user(self, client):
        assert self.request_change(client, "after@example.com").status_code == 401

    def test_requesting_mails_the_new_address_and_keeps_the_old_one(
        self, client_as, user
    ):
        response = self.request_change(client_as(user), "after@example.com")

        assert response.status_code == 204
        [confirm] = [m for m in mail.outbox if m.to == ["after@example.com"]]
        assert "auth/users/email-change/" in confirm.body
        user.refresh_from_db()
        assert user.email == "before@example.com"

    def test_requesting_warns_the_old_address_without_the_link(self, client_as, user):
        self.request_change(client_as(user), "after@example.com")

        [notice] = [m for m in mail.outbox if "angefragt" in m.subject]
        assert notice.to == ["before@example.com"]
        assert "auth/users/email-change/" not in notice.body
        assert "after@example.com" not in notice.body

    def test_a_wrong_password_is_rejected(self, client_as, user):
        response = self.request_change(
            client_as(user), "after@example.com", password="wrong-pass1"
        )

        assert response.status_code == 400
        assert all(m.to == ["before@example.com"] for m in mail.outbox)

    @pytest.mark.parametrize("taken", ["taken@example.com", "TAKEN@example.com"])
    def test_an_address_already_in_use_is_rejected(self, client_as, user, taken):
        UserFactory(email="taken@example.com")

        response = self.request_change(client_as(user), taken)

        assert response.status_code == 400
        assert all(m.to == ["before@example.com"] for m in mail.outbox)

    def test_a_placeholder_address_is_rejected(self, client_as, user, settings):
        response = self.request_change(
            client_as(user), f"654321@{settings.PLACEHOLDER_EMAIL_DOMAIN}"
        )

        assert response.status_code == 400
        assert "new_email" in response.data
        assert all(m.to == ["before@example.com"] for m in mail.outbox)

    def test_the_own_address_is_rejected(self, client_as, user):
        response = self.request_change(client_as(user), "Before@example.com")

        assert response.status_code == 400

    def test_confirming_switches_the_address_and_notifies_the_old_one(
        self, client, user
    ):
        response = client.post(
            CONFIRM_EMAIL_CHANGE_URL,
            {"token": self.token_for(user, "after@example.com")},
            format="json",
        )

        assert response.status_code == 204
        user.refresh_from_db()
        assert user.email == "after@example.com"
        assert mail.outbox[-1].to == ["before@example.com"]

    def test_a_link_works_only_once(self, client, user):
        token = self.token_for(user, "after@example.com")
        client.post(CONFIRM_EMAIL_CHANGE_URL, {"token": token}, format="json")

        response = client.post(
            CONFIRM_EMAIL_CHANGE_URL, {"token": token}, format="json"
        )

        assert response.status_code == 400

    def test_a_tampered_link_is_rejected(self, client, user):
        token = self.token_for(user, "after@example.com")

        response = client.post(
            CONFIRM_EMAIL_CHANGE_URL, {"token": token + "x"}, format="json"
        )

        assert response.status_code == 400
        user.refresh_from_db()
        assert user.email == "before@example.com"

    def test_an_expired_link_is_rejected(self, client, user):
        with freeze_time("2026-01-01 12:00:00"):
            token = self.token_for(user, "after@example.com")

        with freeze_time("2026-01-02 12:00:01"):
            response = client.post(
                CONFIRM_EMAIL_CHANGE_URL, {"token": token}, format="json"
            )

        assert response.status_code == 400

    def test_a_password_change_voids_a_pending_link(self, client, user):
        token = self.token_for(user, "after@example.com")
        user.set_password("brand-new-pass1")
        user.save()

        response = client.post(
            CONFIRM_EMAIL_CHANGE_URL, {"token": token}, format="json"
        )

        assert response.status_code == 400
        user.refresh_from_db()
        assert user.email == "before@example.com"

    def test_an_address_taken_in_the_meantime_is_rejected(self, client, user):
        token = self.token_for(user, "after@example.com")
        UserFactory(email="after@example.com")

        response = client.post(
            CONFIRM_EMAIL_CHANGE_URL, {"token": token}, format="json"
        )

        assert response.status_code == 400
        user.refresh_from_db()
        assert user.email == "before@example.com"

    def test_the_new_address_signs_in(self, client, user):
        client.post(
            CONFIRM_EMAIL_CHANGE_URL,
            {"token": self.token_for(user, "after@example.com")},
            format="json",
        )

        response = client.post(
            "/api/auth/jwt/create/",
            {"email": "after@example.com", "password": "factory-pass1"},
            format="json",
        )

        assert response.status_code == 200

    def test_requesting_is_audited(self, client_as, user, caplog):
        with caplog.at_level("INFO", logger="admin.audit"):
            self.request_change(client_as(user), "after@example.com")

        assert (
            "Email change requested: before@example.com to after@example.com"
            in caplog.text
        )

    def test_confirming_is_audited(self, client, user, caplog):
        with caplog.at_level("INFO", logger="admin.audit"):
            client.post(
                CONFIRM_EMAIL_CHANGE_URL,
                {"token": self.token_for(user, "after@example.com")},
                format="json",
            )

        assert "Email changed: before@example.com to after@example.com" in caplog.text

    def test_a_rejected_link_is_audited(self, client, user, caplog):
        token = self.token_for(user, "after@example.com")

        with caplog.at_level("INFO", logger="admin.audit"):
            client.post(CONFIRM_EMAIL_CHANGE_URL, {"token": token + "x"}, format="json")

        assert "Email change rejected (bad link)" in caplog.text
