import secrets

from django.conf import settings

# No look-alikes (0/O, 1/l/I), so the password can be typed from a note.
PASSWORD_ALPHABET = "abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789"
PASSWORD_LENGTH = 14


def is_enabled():
    return bool(settings.PLACEHOLDER_EMAIL_DOMAIN)


def is_placeholder_email(address):
    if not is_enabled() or not address:
        return False
    return address.lower().endswith(f"@{settings.PLACEHOLDER_EMAIL_DOMAIN}")


def make_placeholder_email():
    return f"{secrets.randbelow(900000) + 100000}@{settings.PLACEHOLDER_EMAIL_DOMAIN}"


def make_password():
    while True:
        password = "".join(
            secrets.choice(PASSWORD_ALPHABET) for _ in range(PASSWORD_LENGTH)
        )
        if any(c.isdigit() for c in password):
            return password
