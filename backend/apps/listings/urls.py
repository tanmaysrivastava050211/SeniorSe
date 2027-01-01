"""URL routing for categories, listings, images, and wishlists."""

from django.urls import path

from .views import (
    CategoryListView,
    ListingDetailView,
    ListingImageDeleteView,
    ListingImageUploadView,
    ListingListCreateView,
    ListingWishlistView,
    MyListingsView,
    MyWishlistView,
)

urlpatterns = [
    path("categories/", CategoryListView.as_view(), name="category-list"),
    path("listings/", ListingListCreateView.as_view(), name="listing-list"),
    path(
        "listings/<int:listing_id>/",
        ListingDetailView.as_view(),
        name="listing-detail",
    ),
    path(
        "listings/<int:listing_id>/images/",
        ListingImageUploadView.as_view(),
        name="listing-image-upload",
    ),
    path(
        "listings/<int:listing_id>/images/<int:image_id>/",
        ListingImageDeleteView.as_view(),
        name="listing-image-delete",
    ),
    path(
        "listings/<int:listing_id>/wishlist/",
        ListingWishlistView.as_view(),
        name="listing-wishlist",
    ),
    path("me/listings/", MyListingsView.as_view(), name="my-listings"),
    path("me/wishlist/", MyWishlistView.as_view(), name="my-wishlist"),
]
