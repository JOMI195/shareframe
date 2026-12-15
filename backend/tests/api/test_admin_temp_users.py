import re

import pytest
from django.contrib.admin.models import ADDITION, LogEntry
from django.contrib.auth.password_validation import validate_password
from django.test import Client

from tests.support import seed
from tests.support.factories import UserFactory
from user_core import placeholder
from user_core.blacklist import USERNAME_BLACKLIST
from user_core.models import User

pytestmark = pytest.mark.django_db

URL = "/api/admin/user_core/user/temp-user/add/"
LIST_URL = "/api/admin/user_core/user/"


@pytest.fixture
def admin_client():
    client = Client()
    client.force_login(
        UserFactory(is_active=True, is_staff=True, is_admin=True, is_superuser=True)
    )
    return client


def create(client, username="temp_check"):
    return client.post(URL, {"username": username})


def created_of(response):
    return response.context["created"]


def test_creates_an_active_user_on_a_placeholder_address(admin_client, settings):
    response = create(admin_client)

    assert response.status_code == 200
    created = created_of(response)
    user = User.objects.get(username="temp_check")
    assert user.is_active
    assert user.email == created["email"]
    assert re.fullmatch(
        rf"[1-9]\d{{5}}@{re.escape(settings.PLACEHOLDER_EMAIL_DOMAIN)}", user.email
    )
    assert hasattr(user, "account")


def test_the_generated_password_signs_in(admin_client, client):
    created = created_of(create(admin_client))
    user = User.objects.get(pk=created["pk"])

    validate_password(created["password"], user)
    assert user.check_password(created["password"])


def test_the_password_is_shown_once_and_never_cached(admin_client):
    response = create(admin_client)

    assert created_of(response)["password"] in response.content.decode()
    assert "no-store" in response["Cache-Control"]


def test_a_resubmit_does_not_show_a_password_again(admin_client):
    first = created_of(create(admin_client))

    again = create(admin_client)

    assert again.context["created"] is None
    assert first["password"] not in again.content.decode()
    assert User.objects.filter(username="temp_check").count() == 1


def test_the_password_stays_out_of_the_log_entry_and_cookies(admin_client):
    response = create(admin_client)
    password = created_of(response)["password"]

    entry = LogEntry.objects.get(object_id=str(created_of(response)["pk"]))
    assert entry.action_flag == ADDITION
    assert password not in entry.change_message
    assert all(password not in morsel.value for morsel in response.cookies.values())


@pytest.mark.parametrize("username", [USERNAME_BLACKLIST[0], seed.ALICE])
def test_a_refused_username_creates_nothing(admin_client, username):
    before = User.objects.count()

    response = create(admin_client, username)

    assert response.context["form"].errors
    assert User.objects.count() == before


def test_a_taken_address_is_skipped(admin_client, monkeypatch, settings):
    taken = UserFactory(email=f"123456@{settings.PLACEHOLDER_EMAIL_DOMAIN}")
    numbers = iter([23456, 654321 - 100000])
    monkeypatch.setattr(placeholder.secrets, "randbelow", lambda _: next(numbers))

    created = created_of(create(admin_client))

    assert created["email"] != taken.email
    assert created["email"].startswith("654321@")


def test_a_non_staff_user_is_sent_to_the_login(client_for):
    response = client_for(seed.ALICE).get(URL)

    assert response.status_code == 302
    assert "/login/" in response["Location"]


def test_staff_without_the_add_permission_is_refused():
    client = Client()
    client.force_login(UserFactory(is_active=True, is_staff=True))

    assert client.get(URL).status_code == 403


def test_it_is_off_without_a_domain(admin_client, settings):
    settings.PLACEHOLDER_EMAIL_DOMAIN = ""

    assert admin_client.get(URL).status_code == 404
    assert "Add temp user" not in admin_client.get(LIST_URL).content.decode()


def test_the_user_list_links_to_it_and_marks_placeholders(admin_client):
    page = admin_client.get(LIST_URL).content.decode()

    assert "Add temp user" in page
    assert "Own email" in page


def test_the_list_filters_placeholder_addresses(admin_client):
    response = admin_client.get(LIST_URL, {"own_email": "no"})

    shown = {user.username for user in response.context["cl"].result_list}
    assert shown == {seed.NOMAIL}
