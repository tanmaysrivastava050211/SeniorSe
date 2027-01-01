"""Business logic services for campus listings, Pillow image re-encoding, and wishlists."""

import io
import uuid
from typing import Any

from django.core.cache import cache
from django.core.files.base import ContentFile
from django.core.files.uploadedfile import UploadedFile
from django.db import transaction
from django.db.models import F
from PIL import Image, UnidentifiedImageError
from rest_framework import status

from apps.accounts.models import User
from apps.core.exceptions import DomainError

from .models import Listing, ListingImage, Wishlist

MAX_IMAGES_PER_LISTING = 6
MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024  # 5 MB
ALLOWED_IMAGE_FORMATS = {"JPEG": "jpg", "PNG": "png", "WEBP": "webp"}
MAX_IMAGE_DIMENSION = 1600


def assert_is_listing_seller(*, user: User, listing: Listing) -> None:
    """Ensure only the listing's seller can modify or delete it."""
    if listing.seller_id != user.id:
        raise DomainError(
            "Only the seller can modify this listing.",
            code="not_listing_seller",
            status_code=status.HTTP_403_FORBIDDEN,
        )


def create_listing(
    *, seller: User, validated_data: dict[str, Any]
) -> Listing:
    """Create a new listing scoped to the seller's college."""
    if not seller.college_id:
        raise DomainError(
            "Your account is not associated with an active college.",
            code="missing_college",
            status_code=status.HTTP_400_BAD_REQUEST,
        )

    listing = Listing.objects.create(
        seller=seller,
        college=seller.college,
        **validated_data,
    )
    return listing


def update_listing(
    *, user: User, listing: Listing, validated_data: dict[str, Any]
) -> Listing:
    """Update a listing (seller only, cannot edit sold/removed items)."""
    assert_is_listing_seller(user=user, listing=listing)
    if listing.status in (Listing.Status.SOLD, Listing.Status.REMOVED):
        raise DomainError(
            "Cannot edit a listing that has been sold or removed.",
            code="listing_not_editable",
            status_code=status.HTTP_400_BAD_REQUEST,
        )

    for attr, value in validated_data.items():
        setattr(listing, attr, value)
    listing.save()
    return listing


def soft_remove_listing(*, user: User, listing: Listing) -> None:
    """Mark a listing as removed (seller only)."""
    assert_is_listing_seller(user=user, listing=listing)
    if listing.status == Listing.Status.RESERVED:
        raise DomainError(
            "Cannot remove a listing with an active reserved order.",
            code="listing_reserved",
            status_code=status.HTTP_400_BAD_REQUEST,
        )
    listing.status = Listing.Status.REMOVED
    listing.save(update_fields=["status", "updated_at"])


def _reencode_uploaded_image(uploaded_file: UploadedFile) -> ContentFile:
    """Validate file size, format (JPEG/PNG/WebP), and re-encode with Pillow."""
    if uploaded_file.size and uploaded_file.size > MAX_IMAGE_SIZE_BYTES:
        raise DomainError(
            "Each image must be smaller than 5 MB.",
            code="image_too_large",
            status_code=status.HTTP_400_BAD_REQUEST,
        )

    try:
        uploaded_file.seek(0)
        with Image.open(uploaded_file) as verify_img:
            verify_img.verify()

        uploaded_file.seek(0)
        with Image.open(uploaded_file) as img:
            fmt = (img.format or "").upper()
            if fmt not in ALLOWED_IMAGE_FORMATS:
                raise DomainError(
                    "Unsupported image format. Upload JPEG, PNG, or WebP only.",
                    code="invalid_image_format",
                    status_code=status.HTTP_400_BAD_REQUEST,
                )

            # Strip EXIF metadata by creating a fresh image copy
            if img.mode in ("RGBA", "LA") and fmt in ("PNG", "WEBP"):
                clean_mode = "RGBA"
            else:
                clean_mode = "RGB"
                if fmt not in ("PNG", "WEBP"):
                    fmt = "JPEG"

            converted = img.convert(clean_mode)
            converted.thumbnail(
                (MAX_IMAGE_DIMENSION, MAX_IMAGE_DIMENSION),
                Image.Resampling.LANCZOS,
            )

            buffer = io.BytesIO()
            save_kwargs: dict[str, Any] = {"quality": 85}
            if fmt == "PNG":
                save_kwargs = {"optimize": True}
            converted.save(buffer, format=fmt, **save_kwargs)
            ext = ALLOWED_IMAGE_FORMATS[fmt]
            filename = f"{uuid.uuid4().hex}.{ext}"
            return ContentFile(buffer.getvalue(), name=filename)
    except DomainError:
        raise
    except (UnidentifiedImageError, OSError, ValueError) as exc:
        raise DomainError(
            "Uploaded file is not a valid JPEG, PNG, or WebP image.",
            code="invalid_image",
            status_code=status.HTTP_400_BAD_REQUEST,
        ) from exc


def validate_and_add_listing_images(
    *,
    user: User,
    listing: Listing,
    uploaded_files: list[UploadedFile],
) -> list[ListingImage]:
    """Validate, Pillow re-encode, and attach up to 6 images to a listing."""
    assert_is_listing_seller(user=user, listing=listing)

    if not uploaded_files:
        raise DomainError(
            "Please select at least one image to upload.",
            code="no_images_provided",
            status_code=status.HTTP_400_BAD_REQUEST,
        )

    existing_images = list(listing.images.order_by("position", "id"))
    if len(existing_images) + len(uploaded_files) > MAX_IMAGES_PER_LISTING:
        raise DomainError(
            f"A listing can have at most {MAX_IMAGES_PER_LISTING} images.",
            code="too_many_images",
            status_code=status.HTTP_400_BAD_REQUEST,
        )

    reencoded_files = [_reencode_uploaded_image(f) for f in uploaded_files]
    has_cover = any(img.is_cover for img in existing_images)
    next_position = (
        max((img.position for img in existing_images), default=-1) + 1
    )

    created_images: list[ListingImage] = []
    with transaction.atomic():
        for idx, content_file in enumerate(reencoded_files):
            is_cover = not has_cover and idx == 0
            img_obj = ListingImage.objects.create(
                listing=listing,
                image=content_file,
                position=next_position + idx,
                is_cover=is_cover,
            )
            created_images.append(img_obj)

    return created_images


def delete_listing_image(
    *, user: User, listing: Listing, image_id: int
) -> None:
    """Delete an image from a listing and promote a new cover if needed."""
    assert_is_listing_seller(user=user, listing=listing)
    img = listing.images.filter(id=image_id).first()
    if not img:
        raise DomainError(
            "Image not found on this listing.",
            code="image_not_found",
            status_code=status.HTTP_404_NOT_FOUND,
        )

    was_cover = img.is_cover
    img.delete()

    if was_cover:
        next_img = listing.images.order_by("position", "id").first()
        if next_img:
            next_img.is_cover = True
            next_img.save(update_fields=["is_cover", "updated_at"])


def increment_listing_view(*, user: User, listing: Listing) -> None:
    """Increment listing view count, deduplicated per user via cache."""
    if user.id == listing.seller_id:
        return
    cache_key = f"listing_view:{listing.id}:{user.id}"
    if cache.add(cache_key, 1, timeout=6 * 3600):
        Listing.objects.filter(id=listing.id).update(
            views_count=F("views_count") + 1
        )
        listing.refresh_from_db(fields=["views_count"])


def add_to_wishlist(*, user: User, listing: Listing) -> bool:
    """Add a same-college listing to the user's wishlist. Returns True if newly added."""
    if listing.college_id != user.college_id:
        raise DomainError(
            "Listing not found in your college.",
            code="cross_college_forbidden",
            status_code=status.HTTP_404_NOT_FOUND,
        )
    _, created = Wishlist.objects.get_or_create(user=user, listing=listing)
    return created


def remove_from_wishlist(*, user: User, listing: Listing) -> None:
    """Remove a listing from the user's wishlist."""
    Wishlist.objects.filter(user=user, listing=listing).delete()
