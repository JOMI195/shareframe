import pytest
from django.contrib.auth.signals import user_logged_in, user_login_failed
from django.core import mail
from django.test import RequestFactory
from freezegun import freeze_time

from tests.support import seed
from tests.support.factories import UserFactory
from user_core.models import User

pytestmark = pytest.mark.django_db


@pytest.fixture
def alice_user():
    return User.objects.get(username=seed.ALICE)


def login(user, request=None):
    user_logged_in.send(
        sender=None, request=request or RequestFactory().get("/"), user=user
    )
    return mail.outbox[-1]


def failed(email, path="/api/auth/jwt/create/", **headers):
    user_login_failed.send(
        sender=None,
        credentials={"email": email},
        request=RequestFactory().post(path, REMOTE_ADDR="203.0.113.5", **headers),
    )


class TestLogin:
    def test_notifies_the_user(self, alice_user):
        message = login(alice_user)

        assert message.to == [alice_user.email]
        assert message.subject == "ShareFrame - Login"

    def test_an_admin_login_goes_to_the_admin_address(self, settings):
        admin = UserFactory(is_admin=True)

        message = login(admin)

        assert message.to == [settings.ADMIN_NOTIFICATION_EMAIL]
        assert message.subject == "ShareFrame - Admin-Login"

    def test_the_client_ip_is_reported(self, alice_user):
        request = RequestFactory().get(
            "/", HTTP_X_FORWARDED_FOR="198.51.100.7, 10.0.0.1"
        )

        message = login(alice_user, request)

        assert "198.51.100.7" in message.body

    def test_the_city_is_reported(self, alice_user):
        request = RequestFactory().get(
            "/", HTTP_X_GEOIP_CITY="Musterstadt", HTTP_X_GEOIP_COUNTRY="Musterland"
        )

        message = login(alice_user, request)

        assert "Musterstadt" in message.body
        assert "Musterland" not in message.body

    def test_the_country_stands_in_for_an_unknown_city(self, alice_user):
        request = RequestFactory().get(
            "/", HTTP_X_GEOIP_CITY="unknown", HTTP_X_GEOIP_COUNTRY="Musterland"
        )

        message = login(alice_user, request)

        assert "Musterland" in message.body

    def test_no_location_row_without_a_location(self, alice_user):
        message = login(alice_user)

        assert "Ort (ungefähr)" not in message.body

    def test_a_placeholder_address_gets_no_mail(self):
        user_logged_in.send(
            sender=None,
            request=RequestFactory().get("/"),
            user=User.objects.get(username=seed.NOMAIL),
        )

        assert mail.outbox == []


class TestFailedLogin:
    def test_warns_the_owner_of_a_real_account(self, alice_user):
        failed(alice_user.email)

        assert mail.outbox[-1].to == [alice_user.email]
        assert "Fehlgeschlagener Login-Versuch" in mail.outbox[-1].subject

    def test_an_unknown_address_is_not_mailed(self):
        before = len(mail.outbox)

        failed("nobody@shareframe.local")

        assert len(mail.outbox) == before

    def test_a_deleted_account_is_not_mailed(self):
        user = UserFactory()
        email = user.email
        user.delete()
        before = len(mail.outbox)

        failed(email)

        assert len(mail.outbox) == before

    def test_an_admin_attempt_goes_to_the_admin_address(self, settings):
        failed("whoever@shareframe.local", path="/api/admin/login/")

        assert mail.outbox[-1].to == [settings.ADMIN_NOTIFICATION_EMAIL]
        assert "Admin" in mail.outbox[-1].subject

    def test_the_attempted_address_is_reported(self, alice_user):
        failed(alice_user.email)

        assert alice_user.email in mail.outbox[-1].body

    def test_the_location_is_reported(self, alice_user):
        failed(alice_user.email, HTTP_X_GEOIP_CITY="Musterstadt")

        assert "Musterstadt" in mail.outbox[-1].body

    def test_repeated_attempts_mail_the_owner_once(self, alice_user):
        before = len(mail.outbox)

        for _ in range(5):
            failed(alice_user.email)

        assert len(mail.outbox) == before + 1

    def test_the_owner_is_mailed_again_after_the_cooldown(self, alice_user, settings):
        with freeze_time("2026-01-01 12:00:00"):
            failed(alice_user.email)
        before = len(mail.outbox)

        later = 60 + settings.FAILED_LOGIN_MAIL_COOLDOWN
        with freeze_time(f"2026-01-01 12:{later // 60:02d}:00"):
            failed(alice_user.email)

        assert len(mail.outbox) == before + 1

    def test_each_owner_has_their_own_cooldown(self, alice_user):
        other = UserFactory(is_active=True)
        failed(alice_user.email)
        before = len(mail.outbox)

        failed(other.email)

        assert mail.outbox[before:][0].to == [other.email]

    def test_repeated_admin_attempts_mail_once(self):
        before = len(mail.outbox)

        for _ in range(3):
            failed("whoever@shareframe.local", path="/api/admin/login/")

        assert len(mail.outbox) == before + 1


def test_an_admin_action_is_logged(caplog, alice_user):
    from django.contrib.admin.models import ADDITION, LogEntry
    from django.contrib.contenttypes.models import ContentType

    with caplog.at_level("INFO", logger="admin.audit"):
        LogEntry.objects.create(
            user=alice_user,
            content_type=ContentType.objects.get_for_model(User),
            object_id=alice_user.pk,
            object_repr=str(alice_user),
            action_flag=ADDITION,
        )

    assert "Admin CREATE" in caplog.text


def test_editing_a_log_entry_is_not_logged_again(caplog, alice_user):
    from django.contrib.admin.models import ADDITION, LogEntry
    from django.contrib.contenttypes.models import ContentType

    entry = LogEntry.objects.create(
        user=alice_user,
        content_type=ContentType.objects.get_for_model(User),
        object_id=alice_user.pk,
        object_repr=str(alice_user),
        action_flag=ADDITION,
    )

    with caplog.at_level("INFO", logger="admin.audit"):
        entry.object_repr = "changed"
        entry.save()

    assert "Admin CREATE" not in caplog.text


def test_a_failed_login_on_a_placeholder_address_mails_nobody():
    failed(seed.user(seed.NOMAIL)["email"])

    assert mail.outbox == []
