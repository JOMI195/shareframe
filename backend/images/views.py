import logging

from django.db import transaction
from rest_framework import status
from rest_framework.exceptions import NotFound
from rest_framework.pagination import PageNumberPagination
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.viewsets import ModelViewSet

from config.throttles import (
    ImagesBurstRateThrottle,
    ImagesSustainedRateThrottle,
    ImageUploadBurstRateThrottle,
    ImageUploadSustainedRateThrottle,
)
from sent_images.models import SentImage
from user_stats.counters import bump

from .models import Image, OverlayPreset, prefetch_variants
from .serializers import (
    ImageCreateSerializer,
    ImageDestroySerializer,
    ImageRetrieveSerializer,
    OverlayPresetSerializer,
)

logger = logging.getLogger("images")


class ImagesPagination(PageNumberPagination):
    page_size = 10
    page_size_query_param = "page_size"
    max_page_size = 30


class ImagesViewSet(ModelViewSet):
    http_method_names = ["get", "post", "delete", "head", "options"]
    parser_classes = (MultiPartParser, FormParser)
    throttle_classes = [ImagesBurstRateThrottle, ImagesSustainedRateThrottle]
    pagination_class = ImagesPagination

    def get_serializer_class(self):
        if self.action == "list":
            return ImageRetrieveSerializer
        if self.action == "retrieve":
            return ImageRetrieveSerializer
        elif self.action == "create":
            return ImageCreateSerializer
        elif self.action == "destroy":
            return ImageDestroySerializer
        return self.serializer_class

    def get_throttles(self):
        throttles = super().get_throttles()
        if self.action == "create":
            throttles += [
                ImageUploadBurstRateThrottle(),
                ImageUploadSustainedRateThrottle(),
            ]
        return throttles

    def get_permissions(self):
        if self.action == "create":
            self.permission_classes = [IsAuthenticated]
        elif self.action == "list":
            self.permission_classes = [IsAuthenticated]
        elif self.action == "retrieve":
            self.permission_classes = [IsAuthenticated]
        elif self.action == "destroy":
            self.permission_classes = [IsAuthenticated]
        return super().get_permissions()

    def get_queryset(self):
        return (
            Image.objects.filter(user=self.request.user, markedAsDeleted=False)
            .prefetch_related(prefetch_variants())
            .order_by("-created_at")
        )

    def list(self, request, *args, **kwargs):
        queryset = self.filter_queryset(self.get_queryset())
        page = self.paginate_queryset(queryset)
        serializer = self.get_serializer(page, many=True)
        return self.get_paginated_response(serializer.data)

    def retrieve(self, request, *args, **kwargs):
        try:
            element = Image.objects.get(
                pk=self.kwargs["pk"], user=request.user, markedAsDeleted=False
            )
        except Image.DoesNotExist as e:
            raise NotFound(
                "Image not found or you don't have permission to view it."
            ) from e

        serializer = self.get_serializer(element)
        return Response(serializer.data)

    @transaction.atomic
    def create(self, request, *args, **kwargs):
        logger.info(f"New image upload requested by user {request.user.id}")

        request_data_updated = request.data.dict()
        request_data_updated = {
            **request_data_updated,
            "image": request.FILES.get("image"),
        }

        serializer = self.get_serializer(data=request_data_updated)
        serializer.is_valid(raise_exception=True)
        element = serializer.save()
        bump(request.user, "images_uploaded")
        serializer = ImageRetrieveSerializer(element)

        logger.info(f"Image ID {element.id} successfully created")
        return Response(serializer.data, status=status.HTTP_201_CREATED)

    def destroy(self, request, *args, **kwargs):
        pk_to_delete = self.kwargs["pk"]

        logger.info(
            f"Deletion request for image {pk_to_delete} by user {request.user.id}"
        )
        try:
            element = Image.objects.get(
                pk=pk_to_delete, user=request.user, markedAsDeleted=False
            )
        except Image.DoesNotExist as e:
            logger.warning(
                f"Image {pk_to_delete} not found or user has no permission to delete"
            )
            raise NotFound(
                "Image not found or you don't have permission to delete it."
            ) from e

        # dont delete images directly, instead mark them as deleted
        element.markedAsDeleted = True
        element.save(update_fields_only=True)
        SentImage.objects.scheduled().filter(image=element).delete()

        logger.info(f"Image {element.id} marked as deleted")
        serializer = ImageRetrieveSerializer(element)
        return Response(serializer.data)


class OverlayPresetsViewSet(ModelViewSet):
    http_method_names = ["get", "post", "delete", "head", "options"]
    parser_classes = (JSONParser,)
    permission_classes = [IsAuthenticated]
    serializer_class = OverlayPresetSerializer
    pagination_class = None

    def get_queryset(self):
        return OverlayPreset.objects.filter(user=self.request.user)

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)
