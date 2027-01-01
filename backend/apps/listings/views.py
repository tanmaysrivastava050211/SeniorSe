"""Thin views for campus-scoped listings, image uploads, and wishlists."""

from typing import Any

from django.db.models import QuerySet
from django.shortcuts import get_object_or_404
from rest_framework import generics, status
from rest_framework.parsers import FormParser, MultiPartParser
from rest_framework.permissions import AllowAny
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.core.permissions import IsVerifiedStudent

from .filters import ListingFilter
from .models import Category, Listing, Wishlist
from .serializers import (
    CategorySerializer,
    ListingCardSerializer,
    ListingDetailSerializer,
    ListingImageSerializer,
    ListingWriteSerializer,
)
from .services import (
    add_to_wishlist,
    create_listing,
    delete_listing_image,
    increment_listing_view,
    remove_from_wishlist,
    soft_remove_listing,
    update_listing,
    validate_and_add_listing_images,
)


class CategoryListView(generics.ListAPIView):
    """GET /api/v1/categories/ — Return all campus product categories."""

    serializer_class = CategorySerializer
    permission_classes = [AllowAny]
    pagination_class = None

    def get_queryset(self) -> QuerySet[Category]:
        return Category.objects.all().order_by("id")


class ListingListCreateView(generics.ListCreateAPIView):
    """GET / POST /api/v1/listings/ — Browse or create listings in own college."""

    permission_classes = [IsVerifiedStudent]
    filterset_class = ListingFilter
    search_fields = ["title", "description"]
    ordering_fields = ["created_at", "price"]

    def get_queryset(self) -> QuerySet[Listing]:
        qs = (
            Listing.objects.filter(
                college=self.request.user.college,
                status=Listing.Status.ACTIVE,
            )
            .select_related("category", "seller", "college")
            .prefetch_related("images")
        )
        ordering = self.request.query_params.get("ordering", "-created_at")
        if ordering in ("price", "-price", "created_at", "-created_at"):
            return qs.order_by("-is_boosted", ordering)
        return qs.order_by("-is_boosted", "-created_at")

    def get_serializer_context(self) -> dict[str, Any]:
        context = super().get_serializer_context()
        if self.request.user and self.request.user.is_authenticated:
            context["wishlisted_ids"] = set(
                Wishlist.objects.filter(user=self.request.user).values_list(
                    "listing_id", flat=True
                )
            )
        return context

    def get_serializer_class(self) -> type:
        if self.request.method == "POST":
            return ListingWriteSerializer
        return ListingCardSerializer

    def create(self, request: Request, *args: Any, **kwargs: Any) -> Response:
        write_serializer = ListingWriteSerializer(data=request.data)
        write_serializer.is_valid(raise_exception=True)
        listing = create_listing(
            seller=request.user,
            validated_data=write_serializer.validated_data,
        )
        detail_serializer = ListingDetailSerializer(
            listing, context=self.get_serializer_context()
        )
        return Response(detail_serializer.data, status=status.HTTP_201_CREATED)


class ListingDetailView(APIView):
    """GET / PATCH / DELETE /api/v1/listings/<id>/ — Scoped to user's college."""

    permission_classes = [IsVerifiedStudent]

    def _get_college_listing(self, request: Request, listing_id: int) -> Listing:
        listing = get_object_or_404(
            Listing.objects.select_related(
                "category", "seller", "college"
            ).prefetch_related("images"),
            id=listing_id,
            college=request.user.college,
        )
        if (
            listing.status in (Listing.Status.DRAFT, Listing.Status.REMOVED)
            and listing.seller_id != request.user.id
        ):
            from django.http import Http404

            raise Http404("Listing not found.")
        return listing

    def get(self, request: Request, listing_id: int) -> Response:
        listing = self._get_college_listing(request, listing_id)
        increment_listing_view(user=request.user, listing=listing)
        serializer = ListingDetailSerializer(
            listing, context={"request": request}
        )
        return Response(serializer.data, status=status.HTTP_200_OK)

    def patch(self, request: Request, listing_id: int) -> Response:
        listing = self._get_college_listing(request, listing_id)
        write_serializer = ListingWriteSerializer(
            listing, data=request.data, partial=True
        )
        write_serializer.is_valid(raise_exception=True)
        updated = update_listing(
            user=request.user,
            listing=listing,
            validated_data=write_serializer.validated_data,
        )
        return Response(
            ListingDetailSerializer(updated, context={"request": request}).data,
            status=status.HTTP_200_OK,
        )

    def delete(self, request: Request, listing_id: int) -> Response:
        listing = self._get_college_listing(request, listing_id)
        soft_remove_listing(user=request.user, listing=listing)
        return Response(status=status.HTTP_204_NO_CONTENT)


class ListingImageUploadView(APIView):
    """POST /api/v1/listings/<id>/images/ — Upload 1 to 6 images (Pillow re-encoded)."""

    permission_classes = [IsVerifiedStudent]
    parser_classes = [MultiPartParser, FormParser]

    def post(self, request: Request, listing_id: int) -> Response:
        listing = get_object_or_404(
            Listing,
            id=listing_id,
            college=request.user.college,
        )
        files = request.FILES.getlist("images") or request.FILES.getlist("image")
        created_images = validate_and_add_listing_images(
            user=request.user,
            listing=listing,
            uploaded_files=files,
        )
        serializer = ListingImageSerializer(
            created_images, many=True, context={"request": request}
        )
        return Response(serializer.data, status=status.HTTP_201_CREATED)


class ListingImageDeleteView(APIView):
    """DELETE /api/v1/listings/<id>/images/<image_id>/ — Delete listing image."""

    permission_classes = [IsVerifiedStudent]

    def delete(
        self, request: Request, listing_id: int, image_id: int
    ) -> Response:
        listing = get_object_or_404(
            Listing,
            id=listing_id,
            college=request.user.college,
        )
        delete_listing_image(
            user=request.user,
            listing=listing,
            image_id=image_id,
        )
        return Response(status=status.HTTP_204_NO_CONTENT)


class ListingWishlistView(APIView):
    """POST / DELETE /api/v1/listings/<id>/wishlist/ — Add or remove wishlist item."""

    permission_classes = [IsVerifiedStudent]

    def post(self, request: Request, listing_id: int) -> Response:
        listing = get_object_or_404(
            Listing,
            id=listing_id,
            college=request.user.college,
            status=Listing.Status.ACTIVE,
        )
        add_to_wishlist(user=request.user, listing=listing)
        return Response(
            {"is_wishlisted": True},
            status=status.HTTP_201_CREATED,
        )

    def delete(self, request: Request, listing_id: int) -> Response:
        listing = get_object_or_404(
            Listing,
            id=listing_id,
            college=request.user.college,
        )
        remove_from_wishlist(user=request.user, listing=listing)
        return Response(
            {"is_wishlisted": False},
            status=status.HTTP_200_OK,
        )


class MyListingsView(generics.ListAPIView):
    """GET /api/v1/me/listings/ — Current student's own listings."""

    serializer_class = ListingCardSerializer
    permission_classes = [IsVerifiedStudent]

    def get_queryset(self) -> QuerySet[Listing]:
        return (
            Listing.objects.filter(seller=self.request.user)
            .exclude(status=Listing.Status.REMOVED)
            .select_related("category", "seller", "college")
            .prefetch_related("images")
            .order_by("-created_at")
        )


class MyWishlistView(generics.ListAPIView):
    """GET /api/v1/me/wishlist/ — Current student's wishlisted active listings."""

    serializer_class = ListingCardSerializer
    permission_classes = [IsVerifiedStudent]

    def get_queryset(self) -> QuerySet[Listing]:
        return (
            Listing.objects.filter(
                wishlisted_by__user=self.request.user,
                college=self.request.user.college,
                status=Listing.Status.ACTIVE,
            )
            .select_related("category", "seller", "college")
            .prefetch_related("images")
            .order_by("-wishlisted_by__created_at")
        )

    def get_serializer_context(self) -> dict[str, Any]:
        context = super().get_serializer_context()
        context["wishlisted_ids"] = set(
            Wishlist.objects.filter(user=self.request.user).values_list(
                "listing_id", flat=True
            )
        )
        return context
