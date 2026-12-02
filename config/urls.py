from django.contrib import admin
from django.urls import include, path
from api.views import dashboard, health_check

urlpatterns = [
    path("admin/", admin.site.urls),
    path("", dashboard, name="dashboard"),
    path("health/", health_check, name="health"),
    path("api/", include("api.urls")),
]
