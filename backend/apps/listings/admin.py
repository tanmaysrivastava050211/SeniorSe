"""Admin registration for Category, Listing, ListingImage, and Wishlist."""

from django.contrib import admin

from .models import Category, Listing, ListingImage, Wishlist


class ListingImageInline(admin.TabularInline):
    model = ListingImage
    extra = 0


@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = ("id", "name", "slug", "depreciation_rate")
    prepopulated_fields = {"slug": ("name",)}


@admin.register(Listing)
class ListingAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "title",
        "college",
        "category",
        "price",
        "condition",
        "status",
        "is_boosted",
        "created_at",
    )
    list_filter = ("status", "condition", "is_boosted", "college", "category")
    search_fields = ("title", "description")
    inlines = [ListingImageInline]


@admin.register(Wishlist)
class WishlistAdmin(admin.ModelAdmin):
    list_display = ("user", "listing", "created_at")
