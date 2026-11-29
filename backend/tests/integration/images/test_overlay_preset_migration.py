from datetime import timedelta

import pytest
from django.db import connection
from django.db.migrations.executor import MigrationExecutor
from django.utils import timezone

from tests.support.factories import UserFactory

BEFORE = [("images", "0009_image_gallery_index")]
AFTER = [("images", "0010_overlaypreset_delete_textpreset")]


def migrate(targets):
    executor = MigrationExecutor(connection)
    executor.loader.build_graph()
    executor.migrate(targets)
    return executor.loader.project_state(targets).apps


def latest():
    return MigrationExecutor(connection).loader.graph.leaf_nodes()


# Runs the copy step against real tables, so saved text presets survive the switch.
@pytest.mark.django_db(transaction=True)
def test_text_presets_move_into_overlay_presets_in_their_order():
    user = UserFactory()
    old_apps = migrate(BEFORE)
    TextPreset = old_apps.get_model("images", "TextPreset")
    style = {"x": 0.25, "y": 0.75, "rotation": 10, "font_size": 0.1, "color": "white"}
    older = TextPreset.objects.create(
        user_id=user.id,
        text="Gruß",
        background=True,
        font="serif",
        bold=True,
        width=None,
        **style,
    )
    newer = TextPreset.objects.create(
        user_id=user.id,
        text="Datum",
        background=False,
        font="sans",
        bold=False,
        width=0.5,
        **style,
    )
    created = timezone.now() - timedelta(days=3)
    TextPreset.objects.filter(pk=older.pk).update(created_at=created)
    TextPreset.objects.filter(pk=newer.pk).update(
        created_at=created + timedelta(days=1)
    )
    try:
        new_apps = migrate(AFTER)
        presets = list(
            new_apps.get_model("images", "OverlayPreset").objects.filter(
                user_id=user.id
            )
        )
    finally:
        migrate(latest())

    assert [preset.data["text"] for preset in presets] == ["Gruß", "Datum"]
    assert presets[0].created_at == created
    assert (
        presets[0].kind,
        presets[0].x,
        presets[0].y,
        presets[0].rotation,
        presets[0].color,
    ) == (
        "text",
        0.25,
        0.75,
        10,
        "white",
    )
    assert presets[0].data == {
        "text": "Gruß",
        "font_size": 0.1,
        "background": True,
        "font": "serif",
        "bold": True,
        "width": None,
    }
    assert presets[1].data["width"] == 0.5


@pytest.mark.django_db(transaction=True)
def test_rolling_back_keeps_the_text_presets():
    user = UserFactory()
    new_apps = migrate(AFTER)
    OverlayPreset = new_apps.get_model("images", "OverlayPreset")
    OverlayPreset.objects.create(
        user_id=user.id,
        kind="text",
        x=0.5,
        y=0.5,
        rotation=0,
        color="black",
        data={
            "text": "Bleibt",
            "font_size": 0.1,
            "background": False,
            "font": "sans",
            "bold": False,
            "width": None,
        },
    )
    OverlayPreset.objects.create(
        user_id=user.id,
        kind="shape",
        x=0.5,
        y=0.5,
        rotation=0,
        color="black",
        data={"shape": "arrow", "width": 0.4, "height": 0, "stroke_width": 0.01},
    )
    try:
        old_apps = migrate(BEFORE)
        texts = list(
            old_apps.get_model("images", "TextPreset")
            .objects.filter(user_id=user.id)
            .values_list("text", flat=True)
        )
    finally:
        migrate(latest())

    assert texts == ["Bleibt"]
