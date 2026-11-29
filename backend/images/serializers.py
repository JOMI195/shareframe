import logging
import os

from django.conf import settings
from PIL import Image as PILImage
from rest_framework import serializers
from rest_framework.exceptions import ValidationError

from .checksum import get_sha256_sum_from_file
from .models import Image, ImageSize, ImageVariant, OverlayPreset

MAX_OVERLAY_PRESETS = 30
# Matches the pen's point cap in the upload editor.
MAX_STROKE_POINTS = 2000

logger = logging.getLogger("images")


class ImagesValidationMixin:
    def validate_file(self, file, expected_hash):
        logger.debug(f"Validating file: {file.name if file else 'No file provided'}")
        if not file.name or file.name.strip() == "":
            logger.warning("File validation failed: empty filename")
            raise ValidationError("Filename cannot be empty")
        if not self.is_supported_file(file.name):
            logger.warning(
                f"File validation failed: unsupported format for {file.name}"
            )
            raise ValidationError("The file format is invalid")
        if not self.respects_filesize_limit(file.size):
            logger.warning(
                f"File validation failed: file size exceeds limit for {file.name}"
            )
            raise ValidationError("The file size is too large")
        if not self.respects_pixel_limit(file):
            logger.warning(
                f"File validation failed: too many pixels or unreadable for {file.name}"
            )
            raise ValidationError("The image dimensions are too large")
        if not self.verify_checksum(file, expected_hash):
            logger.warning(
                f"File validation failed: checksum verification failed for {file.name}"
            )
            raise ValidationError(
                "Checksum verification failed. The file may be corrupted on upload."
            )
        logger.debug(f"File validation successful: {file.name}")
        return file

    def is_supported_file(self, file_name):
        name, extension = os.path.splitext(file_name)
        extension = extension[1:].lower()
        allowed_formats = settings.IMAGES_ALLOWED_FORMATS
        if not bool(allowed_formats):
            return True
        return extension in allowed_formats

    def respects_filesize_limit(self, size):
        max_file_size = settings.IMAGES_MAX_FILE_SIZE
        if not max_file_size:
            return True
        return size <= max_file_size

    def respects_pixel_limit(self, file):
        try:
            file.seek(0)
            with PILImage.open(file) as img:
                width, height = img.size
        except (OSError, PILImage.DecompressionBombError):
            return False
        finally:
            file.seek(0)
        return width * height <= settings.IMAGES_MAX_PIXELS

    def verify_checksum(self, file, expected_hash):
        computed_hash = get_sha256_sum_from_file(file)
        return computed_hash == expected_hash

    def validate_user_image_count_limit(self, user):
        """Validate that the user hasn't exceeded the maximum number of images"""
        max_images = getattr(settings, "IMAGES_MAX_IMAGES_NUMBER", None)
        if max_images is None:
            return True

        current_image_count = Image.objects.filter(
            user=user, markedAsDeleted=False
        ).count()

        if current_image_count >= max_images:
            logger.warning(
                f"Image count limit exceeded for user {user.id}: "
                f"{current_image_count}/{max_images}"
            )
            raise ValidationError(
                f"Maximum number of images exceeded. You can have at most {max_images} images."
            )
        return True


class ImageCreateSerializer(ImagesValidationMixin, serializers.ModelSerializer):
    image = serializers.ImageField()
    upload_image_sha256_hex_hash = serializers.CharField()
    auto_delete_after_period = serializers.BooleanField(default=False)

    class Meta:
        model = Image
        fields = ("image", "upload_image_sha256_hex_hash", "auto_delete_after_period")
        read_only_fields = ("name", "size", "created_at", "width", "height", "format")

    def validate(self, data):
        image_file = data.get("image")
        upload_image_hash = data.get("upload_image_sha256_hex_hash")

        # Validate file format, size, and checksum
        self.validate_file(image_file, upload_image_hash)

        # Validate image count limit for the user
        user = self.context["request"].user
        self.validate_user_image_count_limit(user)

        return data

    def create(self, validated_data):
        validated_data.pop("upload_image_sha256_hex_hash", None)
        validated_data["user"] = self.context["request"].user
        return super().create(validated_data)


class ImageVariantSerializer(serializers.ModelSerializer):
    url = serializers.SerializerMethodField()
    size_name = serializers.CharField(source="image_size.name", read_only=True)
    width = serializers.IntegerField(source="image_size.width", read_only=True)
    height = serializers.IntegerField(source="image_size.height", read_only=True)

    class Meta:
        model = ImageVariant
        fields = ("url", "size_name", "width", "height")

    def get_url(self, obj):
        return obj.file.url if obj.file else None


class ImageRetrieveSerializer(serializers.ModelSerializer):
    url = serializers.SerializerMethodField()
    variants = ImageVariantSerializer(many=True, read_only=True)

    def get_url(self, obj):
        return obj.image.url

    class Meta:
        model = Image
        fields = (
            "id",
            "name",
            "display_name",
            "size",
            "width",
            "height",
            "format",
            "created_at",
            "url",
            "variants",
            "auto_delete_after_period",
        )
        read_only_fields = fields


class ImageDestroySerializer(serializers.ModelSerializer):
    class Meta:
        model = Image
        fields = ()


class ImageSizeSerializer(serializers.ModelSerializer):
    class Meta:
        model = ImageSize
        fields = ("id", "name", "width", "height", "quality")
        read_only_fields = fields


def _positive(value):
    if value <= 0:
        raise ValidationError("Must be greater than 0.")
    return value


class _StrictSerializer(serializers.Serializer):
    def validate(self, attrs):
        unknown = set(self.initial_data) - set(self.fields)
        if unknown:
            raise ValidationError(f"Unknown fields: {', '.join(sorted(unknown))}.")
        return attrs


# Sizes are relative to the image, so a preset fits every crop.
class TextPresetDataSerializer(_StrictSerializer):
    text = serializers.CharField(max_length=200)
    font_size = serializers.FloatField(max_value=1, validators=[_positive])
    background = serializers.BooleanField(default=False)
    font = serializers.ChoiceField(choices=("sans", "serif", "handwritten"))
    bold = serializers.BooleanField(default=False)
    # null wraps only at the passepartout
    width = serializers.FloatField(
        max_value=1, allow_null=True, default=None, validators=[_positive]
    )


class ShapePresetDataSerializer(_StrictSerializer):
    shape = serializers.ChoiceField(choices=("rect", "ellipse", "arrow", "line"))
    width = serializers.FloatField(max_value=2, validators=[_positive])
    height = serializers.FloatField(min_value=0, max_value=1)
    stroke_width = serializers.FloatField(max_value=1, validators=[_positive])


class StrokePresetDataSerializer(_StrictSerializer):
    # x/y pairs around the stroke's center
    points = serializers.ListField(
        child=serializers.FloatField(min_value=-1, max_value=1),
        min_length=4,
        max_length=2 * MAX_STROKE_POINTS,
    )
    stroke_width = serializers.FloatField(max_value=1, validators=[_positive])

    def validate_points(self, value):
        if len(value) % 2:
            raise ValidationError("Points must be x/y pairs.")
        return value


PRESET_DATA_SERIALIZERS = {
    OverlayPreset.Kind.TEXT: TextPresetDataSerializer,
    OverlayPreset.Kind.SHAPE: ShapePresetDataSerializer,
    OverlayPreset.Kind.STROKE: StrokePresetDataSerializer,
}


class OverlayPresetSerializer(serializers.ModelSerializer):
    class Meta:
        model = OverlayPreset
        fields = ("id", "kind", "x", "y", "rotation", "color", "data", "created_at")
        read_only_fields = ("id", "created_at")
        extra_kwargs = {
            "x": {"min_value": 0, "max_value": 1},
            "y": {"min_value": 0, "max_value": 1},
            "rotation": {"min_value": -360, "max_value": 360},
        }

    def validate(self, attrs):
        data = attrs.get("data")
        if not isinstance(data, dict):
            raise ValidationError({"data": "Must be an object."})
        data_serializer = PRESET_DATA_SERIALIZERS[attrs["kind"]](data=data)
        if not data_serializer.is_valid():
            raise ValidationError({"data": data_serializer.errors})
        attrs["data"] = data_serializer.validated_data

        user = self.context["request"].user
        if OverlayPreset.objects.filter(user=user).count() >= MAX_OVERLAY_PRESETS:
            raise ValidationError(
                f"You can save at most {MAX_OVERLAY_PRESETS} presets."
            )
        return attrs
