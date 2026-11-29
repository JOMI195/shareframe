import factory

from images.models import Image, ImageSize, OverlayPreset
from tests.support.factories.users import UserFactory
from tests.support.helpers.images import upload_file


class ImageSizeFactory(factory.django.DjangoModelFactory):
    class Meta:
        model = ImageSize

    name = factory.Sequence(lambda n: f"factory-size-{n}")
    width = 100
    height = None
    quality = 85


class ImageFactory(factory.django.DjangoModelFactory):
    class Meta:
        model = Image

    user = factory.SubFactory(UserFactory)
    # Image.save() reads the file, so it has to be a real one.
    image = factory.LazyFunction(upload_file)
    display_name = factory.Sequence(lambda n: f"factory image {n}")
    size = 0


class OverlayPresetFactory(factory.django.DjangoModelFactory):
    class Meta:
        model = OverlayPreset

    user = factory.SubFactory(UserFactory)
    kind = OverlayPreset.Kind.TEXT
    x = 0.5
    y = 0.5
    color = OverlayPreset.Color.BLACK
    data = factory.Sequence(
        lambda n: {
            "text": f"Vorlage {n}",
            "font_size": 0.125,
            "background": False,
            "font": "sans",
            "bold": False,
            "width": None,
        }
    )
