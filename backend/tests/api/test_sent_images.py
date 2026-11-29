import uuid
from types import SimpleNamespace

import pytest
from django.db import connection
from django.db.models import Q
from django.test.utils import CaptureQueriesContext
from django.utils import timezone

from sent_images.models import SentImage, SentImageStatus
from tests.support import seed
from tests.support.factories import (
    FriendshipFactory,
    ImageFactory,
    SentImageFactory,
    UserFactory,
)
from user_core.models import User

pytestmark = pytest.mark.django_db

URL = "/api/sent-images/"


@pytest.fixture
def alice_user():
    return User.objects.get(username=seed.ALICE)


def test_requires_authentication(client):
    assert client.get(URL).status_code == 401


def test_the_query_count_does_not_grow_with_the_page(alice, alice_user):
    SentImageFactory.create_batch(5, reciever=alice_user)

    with CaptureQueriesContext(connection) as one:
        alice.get(URL, {"page_size": 1})
    with CaptureQueriesContext(connection) as full:
        alice.get(URL, {"page_size": 5})

    assert len(full) == len(one)


def test_lists_the_users_own_traffic(alice, alice_user):
    response = alice.get(URL, {"page_size": 30})

    assert response.status_code == 200
    own = SentImage.objects.filter(Q(sender=alice_user) | Q(reciever=alice_user))
    assert {entry["id"] for entry in response.data["results"]} == set(
        own.values_list("id", flat=True)
    )


def test_the_page_size_can_be_changed(alice):
    response = alice.get(URL, {"page_size": 2})

    assert len(response.data["results"]) == 2


def test_an_entry_stays_after_its_image_is_deleted_from_the_gallery(alice, alice_user):
    entry = SentImageFactory(sender=alice_user)

    assert alice.delete(f"/api/images/{entry.image_id}/").status_code == 200

    assert alice.get(f"{URL}{entry.pk}/").status_code == 200


def test_filters_to_what_was_sent_to_you(alice, alice_user):
    response = alice.get(URL, {"shipping": "sentToYou"})

    assert all(entry["reciever"] == seed.ALICE for entry in response.data["results"])


def test_filters_to_what_you_sent(alice):
    response = alice.get(URL, {"shipping": "sentByYou"})

    assert all(entry["sender"] == seed.ALICE for entry in response.data["results"])


def test_filters_to_active_entries(alice):
    response = alice.get(URL, {"status": "active"})

    now = timezone.now()
    assert all(
        entry["expires_at"] > now.isoformat() for entry in response.data["results"]
    )


def test_filters_by_sender_name(alice):
    response = alice.get(URL, {"sender": seed.BOB})

    assert all(entry["sender"] == seed.BOB for entry in response.data["results"])


def test_the_payload_carries_the_image_and_its_variants(alice):
    entry = alice.get(URL).data["results"][0]

    assert entry["image"]["url"]
    assert entry["image"]["variants"]


class TestGrouping:
    @pytest.fixture
    def world(self, client_as):
        me = UserFactory(is_active=True)
        friends = UserFactory.create_batch(3, is_active=True)
        return SimpleNamespace(client=client_as(me), user=me, friends=friends)

    def _send(self, world, batch, receivers=None, **kwargs):
        image = ImageFactory(user=world.user)
        return [
            SentImageFactory(
                sender=world.user,
                reciever=friend,
                image=image,
                send_batch=batch,
                **kwargs,
            )
            for friend in receivers or world.friends
        ]

    def test_one_send_to_several_receivers_counts_once(self, world):
        sent = self._send(world, uuid.uuid4())
        SentImageFactory(sender=world.user)

        response = world.client.get(URL)

        assert response.data["count"] == 2
        groups = {entry["group"] for entry in response.data["results"]}
        assert len(groups) == 2
        batched = [
            e for e in response.data["results"] if e["id"] in {s.id for s in sent}
        ]
        assert {e["group"] for e in batched} == {min(s.id for s in sent)}

    def test_a_send_is_never_split_across_pages(self, world):
        first = self._send(world, uuid.uuid4())
        second = self._send(world, uuid.uuid4())

        page_one = world.client.get(URL, {"page_size": 1}).data
        page_two = world.client.get(URL, {"page": 2, "page_size": 1}).data

        assert page_one["count"] == 2
        assert {e["id"] for e in page_one["results"]} == {s.id for s in second}
        assert {e["id"] for e in page_two["results"]} == {s.id for s in first}

    def test_rows_without_a_batch_stay_single(self, world):
        image = ImageFactory(user=world.user)
        for friend in world.friends:
            SentImageFactory(sender=world.user, reciever=friend, image=image)

        response = world.client.get(URL)

        assert response.data["count"] == 3
        assert len({e["group"] for e in response.data["results"]}) == 3

    def test_the_same_batch_from_another_sender_does_not_merge(self, world):
        batch = uuid.uuid4()
        self._send(world, batch, receivers=world.friends[:1])
        SentImageFactory(sender=world.friends[1], reciever=world.user, send_batch=batch)

        assert world.client.get(URL).data["count"] == 2

    def test_a_receiver_only_sees_their_own_row(self, world, client_as):
        self._send(world, uuid.uuid4())

        response = client_as(world.friends[0]).get(URL)

        assert response.data["count"] == 1
        assert [e["reciever"] for e in response.data["results"]] == [
            world.friends[0].username
        ]

    def test_filters_narrow_a_send_to_the_matching_receivers(self, world):
        sent = self._send(world, uuid.uuid4())
        SentImage.objects.filter(pk=sent[0].pk).update(
            expires_at=timezone.now() - timezone.timedelta(minutes=1)
        )

        response = world.client.get(URL, {"status": "active"})

        assert response.data["count"] == 1
        assert {e["id"] for e in response.data["results"]} == {s.id for s in sent[1:]}

    def test_the_batch_id_is_not_exposed(self, world):
        self._send(world, uuid.uuid4())

        entry = world.client.get(URL).data["results"][0]

        assert "send_batch" not in entry


def test_creating_through_post_is_not_allowed(alice):
    assert alice.post(URL, {}, format="json").status_code == 405


class TestRetrieve:
    def test_returns_an_entry_the_user_is_part_of(self, alice, alice_user):
        sent = SentImage.objects.filter(sender=alice_user).first()

        response = alice.get(f"{URL}{sent.pk}/")

        assert response.status_code == 200
        assert response.data["id"] == sent.pk

    def test_someone_elses_entry_is_not_visible(self, alice):
        theirs = SentImageFactory()

        assert alice.get(f"{URL}{theirs.pk}/").status_code == 400


# async_to_sync reaches the ORM on its own connection, so the data must be committed.
@pytest.mark.django_db(transaction=True)
class TestDeactivate:
    @pytest.fixture
    def world(self, client_as):
        me = UserFactory(is_active=True)
        return SimpleNamespace(client=client_as(me), user=me)

    def test_expires_the_entry_immediately(self, world):
        sent = SentImageFactory(sender=world.user)

        response = world.client.post(
            f"{URL}{sent.pk}/deactivate-sent-image/", {}, format="json"
        )

        assert response.status_code == 200
        sent.refresh_from_db()
        assert sent.expires_at < timezone.now()

    def test_a_scheduled_entry_cannot_be_deactivated(self, world):
        scheduled = SentImageFactory(sender=world.user, scheduled=True)

        response = world.client.post(
            f"{URL}{scheduled.pk}/deactivate-sent-image/", {}, format="json"
        )

        assert response.status_code == 404

    def test_someone_elses_entry_cannot_be_deactivated(self, world):
        theirs = SentImageFactory()

        response = world.client.post(
            f"{URL}{theirs.pk}/deactivate-sent-image/", {}, format="json"
        )

        assert response.status_code == 404

    def test_the_receiver_may_also_deactivate(self, world):
        sent = SentImageFactory(reciever=world.user)

        response = world.client.post(
            f"{URL}{sent.pk}/deactivate-sent-image/", {}, format="json"
        )

        assert response.status_code == 200


class TestCancelScheduled:
    @pytest.fixture
    def world(self, client_as):
        me = UserFactory(is_active=True)
        return SimpleNamespace(client=client_as(me), user=me)

    def cancel(self, world, sent):
        return world.client.post(f"{URL}{sent.pk}/cancel-scheduled/", {}, format="json")

    def test_the_sender_cancels_it(self, world):
        scheduled = SentImageFactory(sender=world.user, scheduled=True)

        assert self.cancel(world, scheduled).status_code == 204
        assert not SentImage.objects.filter(pk=scheduled.pk).exists()

    def test_the_receiver_cannot_cancel_it(self, world):
        scheduled = SentImageFactory(reciever=world.user, scheduled=True)

        assert self.cancel(world, scheduled).status_code == 404
        assert SentImage.objects.filter(pk=scheduled.pk).exists()

    def test_a_delivered_entry_cannot_be_cancelled(self, world):
        sent = SentImageFactory(sender=world.user)

        assert self.cancel(world, sent).status_code == 404


# async_to_sync reaches the ORM on its own connection, so the data must be committed.
@pytest.mark.django_db(transaction=True)
class TestSendNow:
    @pytest.fixture
    def world(self, client_as):
        me = UserFactory(is_active=True)
        friend = UserFactory(is_active=True)
        FriendshipFactory(sender=me, reciever=friend, status="accepted")
        return SimpleNamespace(client=client_as(me), user=me, friend=friend)

    def send_now(self, world, sent):
        return world.client.post(f"{URL}{sent.pk}/send-now/", {}, format="json")

    def test_the_sender_sends_it_now(self, world):
        scheduled = SentImageFactory(
            sender=world.user, reciever=world.friend, scheduled=True
        )

        response = self.send_now(world, scheduled)

        assert response.status_code == 200
        assert response.data["status"] == SentImageStatus.SENT
        scheduled.refresh_from_db()
        assert scheduled.status == SentImageStatus.SENT

    def test_the_receiver_cannot_send_it(self, world):
        scheduled = SentImageFactory(
            sender=world.friend, reciever=world.user, scheduled=True
        )

        assert self.send_now(world, scheduled).status_code == 404

    def test_a_delivered_entry_is_not_sent_again(self, world):
        sent = SentImageFactory(sender=world.user, reciever=world.friend)

        assert self.send_now(world, sent).status_code == 404
