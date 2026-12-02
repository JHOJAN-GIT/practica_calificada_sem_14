from django.db import connections
from django.db.utils import OperationalError
from django.http import JsonResponse
from django.shortcuts import render
from rest_framework import viewsets
from rest_framework.permissions import AllowAny
from .models import Product
from .serializers import ProductSerializer

def dashboard(request):
    return render(request, "dashboard.html")

def health_check(request):
    try:
        connections["default"].cursor()
        return JsonResponse({"status": "ok", "database": "connected"}, status=200)
    except OperationalError:
        return JsonResponse({"status": "error", "database": "unavailable"}, status=503)

class ProductViewSet(viewsets.ModelViewSet):
    queryset = Product.objects.all()
    serializer_class = ProductSerializer
    permission_classes = [AllowAny]
    search_fields = ["name", "category"]
    ordering_fields = ["name", "price", "stock", "created_at"]
    ordering = ["-created_at"]
