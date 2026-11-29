from django.urls import include, path
from rest_framework.routers import SimpleRouter

from .views import ImagesViewSet, OverlayPresetsViewSet

router = SimpleRouter()
router.register(r"images", ImagesViewSet, basename="images")
router.register(r"overlay-presets", OverlayPresetsViewSet, basename="overlay-presets")

urlpatterns = [
    path("", include(router.urls)),
]
