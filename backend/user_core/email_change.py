from django.conf import settings
from django.core import signing
from django.utils.crypto import constant_time_compare, salted_hmac

SALT = "user_core.email_change"


# Bound to the password hash too, so a password change voids pending links.
def _fingerprint(user):
    return salted_hmac(SALT, f"{user.email}{user.password}").hexdigest()[:16]


def make_token(user, new_email):
    return signing.dumps([user.pk, new_email, _fingerprint(user)], salt=SALT)


def read_token(token):
    """Return (user_id, new_email, fingerprint), raise signing.BadSignature when tampered or expired."""
    user_id, new_email, fingerprint = signing.loads(
        token, salt=SALT, max_age=settings.EMAIL_CHANGE_TIMEOUT
    )
    return user_id, new_email, fingerprint


def matches(user, fingerprint):
    """The token was issued for the address and password the user still has."""
    return constant_time_compare(_fingerprint(user), fingerprint)
