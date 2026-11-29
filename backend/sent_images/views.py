import logging

from asgiref.sync import async_to_sync
from django.db.models import Case, CharField, Max, Min, Q, Value, When
from django.db.models.functions import Cast, Concat
from django.utils import timezone
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.pagination import PageNumberPagination
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from config.throttles import ImagesBurstRateThrottle, ImagesSustainedRateThrottle
from frames.consumers import FrameWebSocketConsumer
from images.models import prefetch_variants

from .delivery import deliver_scheduled_sent_image
from .models import SentImage, SentImageStatus
from .serializers import (
    SentImagesRetrieveSerializer,
)

logger = logging.getLogger(__name__)


class SentImagesPagination(PageNumberPagination):
    page_size = 10
    page_size_query_param = "page_size"
    max_page_size = 30


def _group_key():
    # The sender is part of the key, so a batch id reused by someone else never merges.
    return Case(
        When(
            send_batch__isnull=False,
            then=Concat(
                Cast("sender_id", CharField()),
                Value(":"),
                Cast("send_batch", CharField()),
            ),
        ),
        default=Concat(Value("s"), Cast("id", CharField())),
        output_field=CharField(),
    )


class SentImagesViewSet(viewsets.ModelViewSet):
    queryset = (
        SentImage.objects.select_related(
            "sender__account", "reciever__account", "image"
        )
        .prefetch_related(prefetch_variants("image__variants"))
        .order_by("-sent_at")
    )
    http_method_names = ["get", "post", "head", "options"]
    permission_classes = [IsAuthenticated]
    serializer_class = SentImagesRetrieveSerializer
    throttle_classes = [ImagesBurstRateThrottle, ImagesSustainedRateThrottle]
    pagination_class = SentImagesPagination

    def get_queryset(self):
        queryset = self.queryset.filter(
            Q(sender=self.request.user)
            | (Q(reciever=self.request.user) & Q(status=SentImageStatus.SENT))
        )

        # Apply filters from query parameters
        status_filter = self.request.query_params.get("status", "all")
        shipping_filter = self.request.query_params.get("shipping", "all")
        sender_filter = self.request.query_params.get("sender", "")
        receiver_filter = self.request.query_params.get("receiver", "")

        if status_filter == "active":
            queryset = queryset.sent().filter(expires_at__gt=timezone.now())
        elif status_filter == "expired":
            queryset = queryset.sent().filter(expires_at__lte=timezone.now())
        elif status_filter == "scheduled":
            queryset = queryset.scheduled()

        # Shipping filter (sent to you / sent by you)
        if shipping_filter == "sentToYou":
            queryset = queryset.filter(reciever=self.request.user)
        elif shipping_filter == "sentByYou":
            queryset = queryset.filter(sender=self.request.user)

        # Sender filter
        if sender_filter:
            # Handle case where frontend sends "Du" for current user
            if sender_filter.lower() == "du":
                queryset = queryset.filter(sender=self.request.user)
            else:
                queryset = queryset.filter(sender__username__icontains=sender_filter)

        # Receiver filter
        if receiver_filter:
            # Handle case where frontend sends "Du" for current user
            if receiver_filter.lower() == "du":
                queryset = queryset.filter(reciever=self.request.user)
            else:
                queryset = queryset.filter(
                    reciever__username__icontains=receiver_filter
                )

        return queryset

    def list(self, request, *args, **kwargs):
        """Pages through sends, so all receivers of one send share a page."""
        queryset = self.filter_queryset(self.get_queryset()).annotate(
            group_key=_group_key()
        )
        groups = (
            queryset.select_related(None)
            .prefetch_related(None)
            .order_by()
            .values("group_key")
            .annotate(latest=Max("sent_at"), group=Min("id"))
            .order_by("-latest", "-group")
        )
        page = self.paginate_queryset(groups)
        page_groups = list(groups) if page is None else page

        position = {row["group_key"]: index for index, row in enumerate(page_groups)}
        group_ids = {row["group_key"]: row["group"] for row in page_groups}
        sent_images = sorted(
            queryset.filter(group_key__in=position.keys()),
            key=lambda sent_image: position[sent_image.group_key],
        )
        for sent_image in sent_images:
            sent_image.group = group_ids[sent_image.group_key]

        serializer = self.get_serializer(sent_images, many=True)
        if page is None:
            return Response(serializer.data)
        return self.get_paginated_response(serializer.data)

    def retrieve(self, request, *args, **kwargs):
        try:
            element = self.get_queryset().get(pk=self.kwargs["pk"])
        except SentImage.DoesNotExist:
            return Response(
                {
                    "detail": "Sent image entry not found or you don't have permission to view it."
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        serializer = self.get_serializer(element)
        return Response(serializer.data)

    def create(self, request, *args, **kwargs):
        return Response(status=status.HTTP_405_METHOD_NOT_ALLOWED)

    @action(detail=True, methods=["POST"], url_path="deactivate-sent-image")
    def deactivate_sent_image(self, request, pk=None):
        try:
            sent_image = self.get_queryset().sent().get(pk=pk)

            sent_image.expires_at = timezone.now() - timezone.timedelta(seconds=60)
            sent_image.save()

            async_to_sync(
                FrameWebSocketConsumer.send_clear_specific_images_to_user_frames
            )(receiver=sent_image.reciever, sent_image_ids=[sent_image.id])

            serializer = self.get_serializer(sent_image)
            return Response(serializer.data)

        except SentImage.DoesNotExist:
            return Response(
                {
                    "detail": "Sent image not found or you don't have permission to deactivate it."
                },
                status=status.HTTP_404_NOT_FOUND,
            )
        except Exception:
            logger.exception("Deactivating sent image %s failed", pk)
            return Response(
                {"detail": "An error occurred while deactivating the image."},
                status=status.HTTP_400_BAD_REQUEST,
            )

    def _own_scheduled(self, pk):
        return SentImage.objects.scheduled().filter(pk=pk, sender=self.request.user)

    @action(detail=True, methods=["POST"], url_path="cancel-scheduled")
    def cancel_scheduled(self, request, pk=None):
        deleted, _ = self._own_scheduled(pk).delete()
        if not deleted:
            return Response(
                {"detail": "Scheduled sent image not found."},
                status=status.HTTP_404_NOT_FOUND,
            )
        return Response(status=status.HTTP_204_NO_CONTENT)

    @action(detail=True, methods=["POST"], url_path="send-now")
    def send_now(self, request, pk=None):
        sent_image_id = self._own_scheduled(pk).values_list("id", flat=True).first()
        sent_image = (
            deliver_scheduled_sent_image(sent_image_id, early=True)
            if sent_image_id is not None
            else None
        )
        if sent_image is None:
            return Response(
                {"detail": "Scheduled sent image not found."},
                status=status.HTTP_404_NOT_FOUND,
            )
        return Response(self.get_serializer(sent_image).data)
