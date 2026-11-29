import pytest

from images.models import OverlayPreset
from images.serializers import MAX_OVERLAY_PRESETS, MAX_STROKE_POINTS
from tests.support import seed
from tests.support.factories import OverlayPresetFactory
from user_core.models import User

pytestmark = pytest.mark.django_db

URL = "/api/overlay-presets/"

COMMON = {"x": 0.25, "y": 0.75, "rotation": -15, "color": "white"}

TEXT = {
    **COMMON,
    "kind": "text",
    "data": {
        "text": "Beispieltext",
        "font_size": 0.1,
        "background": True,
        "font": "serif",
        "bold": True,
        "width": 0.5,
    },
}

SHAPE = {
    **COMMON,
    "kind": "shape",
    "data": {"shape": "arrow", "width": 0.4, "height": 0, "stroke_width": 0.012},
}

STROKE = {
    **COMMON,
    "kind": "stroke",
    "data": {"points": [-0.2, -0.1, 0, 0.1, 0.2, -0.1], "stroke_width": 0.01},
}


def owner(username):
    return User.objects.get(username=username)


def with_data(payload, **changes):
    return {**payload, "data": {**payload["data"], **changes}}


def test_requires_authentication(client):
    assert client.get(URL).status_code == 401


class TestList:
    def test_lists_only_the_users_own_presets_oldest_first(self, alice):
        first = OverlayPresetFactory(user=owner(seed.ALICE))
        second = OverlayPresetFactory(user=owner(seed.ALICE))
        OverlayPresetFactory(user=owner(seed.BOB))

        response = alice.get(URL)

        assert response.status_code == 200
        assert [preset["id"] for preset in response.data] == [first.id, second.id]


class TestCreate:
    @pytest.mark.parametrize(
        "payload", [TEXT, SHAPE, STROKE], ids=["text", "shape", "stroke"]
    )
    def test_saves_every_kind_for_the_caller(self, alice, payload):
        response = alice.post(URL, payload, format="json")

        assert response.status_code == 201
        assert {key: response.data[key] for key in payload} == payload
        assert OverlayPreset.objects.get(pk=response.data["id"]).user == owner(
            seed.ALICE
        )

    def test_wraps_text_only_at_the_passepartout_without_a_width(self, alice):
        payload = {
            **TEXT,
            "data": {
                key: value for key, value in TEXT["data"].items() if key != "width"
            },
        }

        response = alice.post(URL, payload, format="json")

        assert response.status_code == 201
        assert response.data["data"]["width"] is None

    @pytest.mark.parametrize(
        "field, value",
        [
            ("x", 1.5),
            ("y", -0.1),
            ("rotation", 400),
            ("color", "red"),
            ("kind", "image"),
        ],
    )
    def test_rejects_invalid_common_values(self, alice, field, value):
        response = alice.post(URL, {**TEXT, field: value}, format="json")

        assert response.status_code == 400
        assert field in response.data

    @pytest.mark.parametrize(
        "payload, changes",
        [
            (TEXT, {"font_size": 0}),
            (TEXT, {"font_size": 2}),
            (TEXT, {"text": "  "}),
            (TEXT, {"font": "comic"}),
            (TEXT, {"width": 0}),
            (TEXT, {"width": 1.5}),
            (SHAPE, {"shape": "star"}),
            (SHAPE, {"width": 0}),
            (SHAPE, {"height": 2}),
            (SHAPE, {"stroke_width": 0}),
            (STROKE, {"points": [0, 0]}),
            (STROKE, {"points": [0, 0, 0.1]}),
            (STROKE, {"points": [0, 0, 1.5, 0]}),
            (STROKE, {"points": [0.1] * (2 * MAX_STROKE_POINTS + 2)}),
            (STROKE, {"points": "0,0,1,1"}),
            (TEXT, {"onload": "alert(1)"}),
        ],
    )
    def test_rejects_invalid_data(self, alice, payload, changes):
        response = alice.post(URL, with_data(payload, **changes), format="json")

        assert response.status_code == 400
        assert "data" in response.data

    def test_rejects_data_of_another_kind(self, alice):
        response = alice.post(URL, {**SHAPE, "data": STROKE["data"]}, format="json")

        assert response.status_code == 400
        assert "data" in response.data

    def test_rejects_data_that_is_not_an_object(self, alice):
        assert (
            alice.post(URL, {**TEXT, "data": ["Text"]}, format="json").status_code
            == 400
        )

    def test_rejects_more_than_the_cap(self, alice):
        OverlayPresetFactory.create_batch(MAX_OVERLAY_PRESETS, user=owner(seed.ALICE))

        response = alice.post(URL, SHAPE, format="json")

        assert response.status_code == 400

    def test_requires_the_csrf_token(self, alice):
        alice.cookies.pop("csrftoken")

        assert alice.post(URL, TEXT, format="json").status_code == 403


class TestDestroy:
    def test_deletes_an_own_preset(self, alice):
        preset = OverlayPresetFactory(user=owner(seed.ALICE))

        response = alice.delete(f"{URL}{preset.id}/")

        assert response.status_code == 204
        assert not OverlayPreset.objects.filter(pk=preset.id).exists()

    def test_another_users_preset_is_not_found(self, alice):
        preset = OverlayPresetFactory(user=owner(seed.BOB))

        assert alice.delete(f"{URL}{preset.id}/").status_code == 404
        assert OverlayPreset.objects.filter(pk=preset.id).exists()
