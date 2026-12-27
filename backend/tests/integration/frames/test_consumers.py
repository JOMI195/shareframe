import base64
import json
from datetime import timedelta

import pytest
from channels.db import database_sync_to_async
from channels.layers import get_channel_layer
from channels.testing import WebsocketCommunicator
from django.utils import timezone

from config.asgi import application
from frames.close_codes import WS_CLOSE_AUTH_REJECTED, WS_CLOSE_TOKEN_REVOKED
from frames.models import Frame, FrameCommand, FrameWebsocketConnection
from tests.support.factories import FrameFactory, FrameTokenFactory, UserFactory

# The consumer reaches the ORM from another thread, so its writes must commit.
pytestmark = pytest.mark.django_db(transaction=True)

WS_URL = "/ws/frames/"


@database_sync_to_async
def make_frame():
    return FrameFactory(user=UserFactory())


@database_sync_to_async
def make_token(frame, **kwargs):
    return FrameTokenFactory(frame=frame, **kwargs).access_token


@database_sync_to_async
def reload(frame):
    return Frame.objects.get(pk=frame.pk)


async def connect(token=None):
    # AllowedHostsOriginValidator denies a websocket with no Origin at all.
    headers = [(b"origin", b"http://localhost"), (b"host", b"localhost")]
    if token:
        headers.append((b"authorization", f"Frame-Access-Token {token}".encode()))
    communicator = WebsocketCommunicator(application, WS_URL, headers=headers)
    connected, detail = await communicator.connect()
    return communicator, connected, detail


async def test_a_valid_token_is_accepted():
    communicator, connected, _ = await connect(await make_token(await make_frame()))

    assert connected
    await communicator.disconnect()


async def test_no_token_is_rejected():
    communicator, connected, code = await connect()

    assert not connected
    assert code == WS_CLOSE_AUTH_REJECTED
    await communicator.disconnect()


async def test_an_expired_token_is_rejected():
    communicator, connected, code = await connect(
        await make_token(await make_frame(), expired=True)
    )

    assert not connected
    assert code == WS_CLOSE_AUTH_REJECTED
    await communicator.disconnect()


async def test_connecting_records_the_channel():
    communicator, _, _ = await connect(await make_token(await make_frame()))
    # connect() returns on accept(); the row is written just after it.
    await communicator.receive_nothing(timeout=0.3)

    assert await database_sync_to_async(FrameWebsocketConnection.objects.count)() == 1

    await communicator.disconnect()
    assert await database_sync_to_async(FrameWebsocketConnection.objects.count)() == 0


async def test_connection_log_lines_name_the_frame(caplog):
    frame = await make_frame()
    caplog.set_level("INFO", logger="websockets.frames")

    communicator, _, _ = await connect(await make_token(frame))
    await communicator.receive_nothing(timeout=0.3)
    await communicator.disconnect()

    lines = [m for m in caplog.messages if f"serial={frame.public_serial_number}" in m]
    assert [line.split(" for frame ")[0] for line in lines] == [
        "New connection accepted",
        "Connection disconnected",
    ]


async def test_ping_is_answered_with_pong():
    communicator, _, _ = await connect(await make_token(await make_frame()))

    await communicator.send_to(text_data=json.dumps({"type": "ping", "timestamp": 42}))

    assert json.loads(await communicator.receive_from()) == {
        "type": "pong",
        "timestamp": 42,
    }
    await communicator.disconnect()


async def test_heartbeat_updates_last_seen():
    frame = await make_frame()
    communicator, _, _ = await connect(await make_token(frame))

    await communicator.send_to(text_data=json.dumps({"type": "heartbeat"}))
    await communicator.receive_nothing(timeout=0.3)

    assert (await reload(frame)).last_seen is not None
    await communicator.disconnect()


async def test_last_seen_is_written_at_most_once_a_minute():
    frame = await make_frame()
    communicator, _, _ = await connect(await make_token(frame))
    await communicator.receive_nothing(timeout=0.3)
    long_ago = timezone.now() - timedelta(hours=2)
    await database_sync_to_async(Frame.objects.filter(pk=frame.pk).update)(
        last_seen=long_ago
    )

    await communicator.send_to(text_data=json.dumps({"type": "heartbeat"}))
    await communicator.receive_nothing(timeout=0.3)

    assert (await reload(frame)).last_seen == long_ago
    await communicator.disconnect()


async def test_pushing_to_the_frame_does_not_count_as_seeing_it():
    """A push to a half-open socket would otherwise keep a dead frame online."""
    frame = await make_frame()
    communicator, _, _ = await connect(await make_token(frame))
    await communicator.receive_nothing(timeout=0.3)
    long_ago = timezone.now() - timedelta(hours=2)
    await database_sync_to_async(Frame.objects.filter(pk=frame.pk).update)(
        last_seen=long_ago
    )
    connection = await database_sync_to_async(FrameWebsocketConnection.objects.get)(
        frame=frame
    )

    await get_channel_layer().send(
        connection.channel_name, {"type": "send_command", "data": "{}"}
    )
    await communicator.receive_from()

    assert (await reload(frame)).last_seen == long_ago
    await communicator.disconnect()


async def test_config_updates_the_ip_and_version():
    frame = await make_frame()
    communicator, _, _ = await connect(await make_token(frame))

    await communicator.send_to(
        text_data=json.dumps(
            {"type": "config", "local_ip_address": "192.168.5.5", "version": "9.9.9"}
        )
    )
    await communicator.receive_nothing(timeout=0.3)

    reloaded = await reload(frame)
    assert reloaded.local_ip_address == "192.168.5.5"
    assert reloaded.version == "9.9.9"
    await communicator.disconnect()


async def test_config_ignores_an_invalid_ip_and_version():
    frame = await make_frame()
    before = await reload(frame)
    communicator, _, _ = await connect(await make_token(frame))

    await communicator.send_to(
        text_data=json.dumps(
            {"type": "config", "local_ip_address": "evil.example", "version": "x" * 101}
        )
    )
    await communicator.receive_nothing(timeout=0.3)

    reloaded = await reload(frame)
    assert reloaded.local_ip_address == before.local_ip_address
    assert reloaded.version == before.version
    await communicator.disconnect()


async def test_close_connection_closes_with_the_revoked_code():
    communicator, _, _ = await connect(await make_token(await make_frame()))

    await communicator.send_to(text_data=json.dumps({"type": "close_connection"}))

    assert await communicator.receive_output() == {
        "type": "websocket.close",
        "code": WS_CLOSE_TOKEN_REVOKED,
    }
    await communicator.disconnect()


async def test_invalid_json_does_not_drop_the_connection():
    communicator, _, _ = await connect(await make_token(await make_frame()))

    await communicator.send_to(text_data="not json")

    assert await communicator.receive_nothing(timeout=0.3)
    await communicator.disconnect()


async def test_an_unknown_message_type_is_ignored():
    communicator, _, _ = await connect(await make_token(await make_frame()))

    await communicator.send_to(text_data=json.dumps({"type": "nonsense"}))

    assert await communicator.receive_nothing(timeout=0.3)
    await communicator.disconnect()


@database_sync_to_async
def make_sent_image(frame, **kwargs):
    from tests.support.factories import SentImageFactory

    return SentImageFactory(reciever=frame.user, **kwargs)


async def payloads_of(communicator, kind, limit=5):
    collected = []
    for _ in range(limit):
        if await communicator.receive_nothing(timeout=0.4):
            break
        message = json.loads(await communicator.receive_from())
        if message.get("type") == kind:
            collected.append(message)
    return collected


class TestMissingImages:
    async def test_an_image_the_board_lacks_is_pushed(self):
        frame = await make_frame()
        sent = await make_sent_image(frame)
        communicator, _, _ = await connect(await make_token(frame))

        await communicator.send_to(
            text_data=json.dumps({"type": "check_missing_images", "sent_image_ids": []})
        )

        pictures = await payloads_of(communicator, "picture")
        assert [p["sent_image_id"] for p in pictures] == [sent.id]
        await communicator.disconnect()

    # The board parses exactly these fields.
    async def test_the_pushed_picture_keeps_the_board_format(self):
        frame = await make_frame()
        sent = await make_sent_image(frame)
        communicator, _, _ = await connect(await make_token(frame))

        await communicator.send_to(
            text_data=json.dumps({"type": "check_missing_images", "sent_image_ids": []})
        )

        [picture] = await payloads_of(communicator, "picture")
        assert picture == {
            "type": "picture",
            "sender": sent.sender.username,
            "data": picture["data"],
            "expiry_unix_timestamp": int(sent.expires_at.timestamp()),
            "sent_image_id": sent.id,
        }
        assert base64.b64decode(picture["data"])
        await communicator.disconnect()

    async def test_only_the_asking_frame_gets_the_answer(self):
        frame = await make_frame()
        other = await database_sync_to_async(FrameFactory)(user=frame.user)
        await make_sent_image(frame)
        asking, _, _ = await connect(await make_token(frame))
        silent, _, _ = await connect(await make_token(other))
        await silent.send_to(text_data=json.dumps({"type": "ping"}))
        await silent.receive_from()

        await asking.send_to(
            text_data=json.dumps({"type": "check_missing_images", "sent_image_ids": []})
        )

        assert len(await payloads_of(asking, "picture")) == 1
        assert await silent.receive_nothing(timeout=0.4)
        await asking.disconnect()
        await silent.disconnect()

    async def test_an_image_the_board_already_has_is_not_resent(self):
        frame = await make_frame()
        sent = await make_sent_image(frame)
        communicator, _, _ = await connect(await make_token(frame))

        await communicator.send_to(
            text_data=json.dumps(
                {"type": "check_missing_images", "sent_image_ids": [sent.id]}
            )
        )

        assert await payloads_of(communicator, "picture") == []
        await communicator.disconnect()

    async def test_an_id_the_backend_no_longer_knows_is_cleared(self):
        frame = await make_frame()
        communicator, _, _ = await connect(await make_token(frame))

        await communicator.send_to(
            text_data=json.dumps(
                {"type": "check_missing_images", "sent_image_ids": [999999]}
            )
        )

        clears = await payloads_of(communicator, "clear_specific_sent_images")
        assert clears and clears[0]["sent_image_ids"] == [999999]
        await communicator.disconnect()

    async def test_the_misspelled_message_type_still_works(self):
        """A typo the older boards send; kept until every frame is updated."""
        frame = await make_frame()
        sent = await make_sent_image(frame)
        communicator, _, _ = await connect(await make_token(frame))

        await communicator.send_to(
            text_data=json.dumps({"type": "check_mssing_images", "sent_image_ids": []})
        )

        pictures = await payloads_of(communicator, "picture")
        assert [p["sent_image_id"] for p in pictures] == [sent.id]
        await communicator.disconnect()

    async def test_a_scheduled_image_is_not_pushed_early(self):
        frame = await make_frame()
        await make_sent_image(frame, scheduled=True)
        communicator, _, _ = await connect(await make_token(frame))

        await communicator.send_to(
            text_data=json.dumps({"type": "check_missing_images", "sent_image_ids": []})
        )

        assert await payloads_of(communicator, "picture") == []
        await communicator.disconnect()

    async def test_sending_a_scheduled_image_now_reaches_the_frame(self):
        from sent_images.delivery import deliver_scheduled_sent_image

        frame = await make_frame()
        scheduled = await make_sent_image(frame, scheduled=True, sender=frame.user)
        communicator, _, _ = await connect(await make_token(frame))
        # The connection row is saved after accept; a round trip waits for it.
        await communicator.send_to(text_data=json.dumps({"type": "ping"}))
        await communicator.receive_from()

        await database_sync_to_async(deliver_scheduled_sent_image)(
            scheduled.id, early=True
        )

        pictures = await payloads_of(communicator, "picture")
        assert [p["sent_image_id"] for p in pictures] == [scheduled.id]
        await communicator.disconnect()


class TestExpiryCheck:
    async def test_an_expired_image_is_cleared(self):
        frame = await make_frame()
        sent = await make_sent_image(frame, expired=True)
        communicator, _, _ = await connect(await make_token(frame))

        await communicator.send_to(
            text_data=json.dumps(
                {
                    "type": "check_sent_images_expiry",
                    "user_frame_images": [
                        {
                            "sent_image_id": sent.id,
                            "expires_at": int(sent.expires_at.timestamp()),
                        }
                    ],
                }
            )
        )

        clears = await payloads_of(communicator, "clear_specific_sent_images")
        assert clears and clears[0]["sent_image_ids"] == [sent.id]
        await communicator.disconnect()

    async def test_a_disagreeing_expiry_is_resent(self):
        frame = await make_frame()
        sent = await make_sent_image(frame)
        communicator, _, _ = await connect(await make_token(frame))

        await communicator.send_to(
            text_data=json.dumps(
                {
                    "type": "check_sent_images_expiry",
                    "user_frame_images": [
                        {"sent_image_id": sent.id, "expires_at": 1},
                    ],
                }
            )
        )

        pictures = await payloads_of(communicator, "picture")
        assert [p["sent_image_id"] for p in pictures] == [sent.id]
        await communicator.disconnect()

    async def test_an_agreeing_expiry_changes_nothing(self):
        frame = await make_frame()
        sent = await make_sent_image(frame)
        communicator, _, _ = await connect(await make_token(frame))

        await communicator.send_to(
            text_data=json.dumps(
                {
                    "type": "check_sent_images_expiry",
                    "user_frame_images": [
                        {
                            "sent_image_id": sent.id,
                            "expires_at": int(sent.expires_at.timestamp()),
                        }
                    ],
                }
            )
        )

        assert await communicator.receive_nothing(timeout=0.4)
        await communicator.disconnect()

    async def test_an_unknown_id_is_cleared(self):
        frame = await make_frame()
        communicator, _, _ = await connect(await make_token(frame))

        await communicator.send_to(
            text_data=json.dumps(
                {
                    "type": "check_sent_images_expiry",
                    "user_frame_images": [{"sent_image_id": 999999, "expires_at": 1}],
                }
            )
        )

        clears = await payloads_of(communicator, "clear_specific_sent_images")
        assert clears and clears[0]["sent_image_ids"] == [999999]
        await communicator.disconnect()

    async def test_a_malformed_entry_is_skipped(self):
        frame = await make_frame()
        communicator, _, _ = await connect(await make_token(frame))

        await communicator.send_to(
            text_data=json.dumps(
                {"type": "check_sent_images_expiry", "user_frame_images": [{"nope": 1}]}
            )
        )

        assert await communicator.receive_nothing(timeout=0.4)
        await communicator.disconnect()


@database_sync_to_async
def make_command(frame):
    return FrameCommand.objects.create(
        frame=frame, command="reboot", tier="safe", expires_at=timezone.now()
    )


@database_sync_to_async
def command_status(cmd):
    cmd.refresh_from_db()
    return cmd.status, cmd.reason


async def test_a_command_result_updates_the_command():
    frame = await make_frame()
    cmd = await make_command(frame)
    communicator, connected, _ = await connect(await make_token(frame))
    assert connected

    await communicator.send_to(
        text_data=json.dumps(
            {
                "type": "command_result",
                "id": cmd.pk,
                "status": "rejected",
                "reason": "display refreshing",
            }
        )
    )
    await communicator.receive_nothing(timeout=0.5)

    assert await command_status(cmd) == ("rejected", "display refreshing")
    await communicator.disconnect()
