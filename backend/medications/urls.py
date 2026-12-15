from django.urls import include, path
from rest_framework.routers import DefaultRouter

from . import views

router = DefaultRouter()
router.register('medications', views.MedicationViewSet, basename='medication')
router.register('logs', views.DoseLogViewSet, basename='log')

urlpatterns = [
    path('sync/push/', views.sync_push),
    path('sync/pull/', views.sync_pull),
    path('', include(router.urls)),
]