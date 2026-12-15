import pytest

from user_core.forms import UserCreationForm

pytestmark = pytest.mark.django_db


def creation_form(password):
    return UserCreationForm(
        data={
            "email": "new.member@example.com",
            "username": "new_member",
            "is_active": True,
            "password1": password,
            "password2": password,
        }
    )


@pytest.mark.parametrize(
    "password",
    ["short1", "12345678901234", "password123", "new.member@example.com"],
    ids=["too_short", "numeric", "common", "similar_to_email"],
)
def test_creation_rejects_a_weak_password(password):
    form = creation_form(password)

    assert not form.is_valid()
    assert "password2" in form.errors


def test_creation_accepts_a_strong_password():
    form = creation_form("calm-river-lantern-42")

    assert form.is_valid(), form.errors
    user = form.save()
    assert user.check_password("calm-river-lantern-42")
