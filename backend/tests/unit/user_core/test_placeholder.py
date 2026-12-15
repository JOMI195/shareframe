import re

import pytest

from user_core.placeholder import (
    PASSWORD_LENGTH,
    is_placeholder_email,
    make_password,
    make_placeholder_email,
)

DOMAIN = "temp.example.com"


@pytest.fixture(autouse=True)
def domain(settings):
    settings.PLACEHOLDER_EMAIL_DOMAIN = DOMAIN


def test_an_address_on_the_domain_is_a_placeholder():
    assert is_placeholder_email(f"123456@{DOMAIN}")


def test_the_check_ignores_case():
    assert is_placeholder_email(f"123456@{DOMAIN.upper()}")


@pytest.mark.parametrize(
    "address",
    [f"x@evil{DOMAIN}", f"x@{DOMAIN}.evil.com", "x@example.com", "", None],
)
def test_other_addresses_are_not(address):
    assert not is_placeholder_email(address)


def test_nothing_is_a_placeholder_without_a_domain(settings):
    settings.PLACEHOLDER_EMAIL_DOMAIN = ""

    assert not is_placeholder_email(f"123456@{DOMAIN}")


def test_the_generated_address_has_six_digits_on_the_domain():
    assert re.fullmatch(rf"[1-9]\d{{5}}@{re.escape(DOMAIN)}", make_placeholder_email())


def test_the_generated_password_has_a_digit_and_no_look_alikes():
    for _ in range(50):
        password = make_password()

        assert len(password) == PASSWORD_LENGTH
        assert any(c.isdigit() for c in password)
        assert not set(password) & set("0O1lI")
