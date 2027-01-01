from django.urls import path

from apps.ads.views import ListingBoostView, SponsorClickView, SponsorListView

urlpatterns = [
    path("sponsors/", SponsorListView.as_view(), name="sponsor-list"),
    path("sponsors/<int:sponsor_id>/click/", SponsorClickView.as_view(), name="sponsor-click"),
    path("listings/<int:listing_id>/boost/", ListingBoostView.as_view(), name="listing-boost"),
]
