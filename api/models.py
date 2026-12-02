from django.db import models

class Product(models.Model):
    class Category(models.TextChoices):
        ELECTRONICS = "electronics", "Electrónica"
        OFFICE = "office", "Oficina"
        HOME = "home", "Hogar"
        OTHER = "other", "Otros"

    name = models.CharField("nombre", max_length=120)
    price = models.DecimalField("precio", max_digits=10, decimal_places=2)
    stock = models.PositiveIntegerField("stock", default=0)
    category = models.CharField(
        "categoría", max_length=20, choices=Category.choices, default=Category.OTHER
    )
    created_at = models.DateTimeField("fecha de creación", auto_now_add=True)
    updated_at = models.DateTimeField("última actualización", auto_now=True)

    class Meta:
        ordering = ["-created_at"]
        verbose_name = "producto"
        verbose_name_plural = "productos"

    def __str__(self):
        return self.name
