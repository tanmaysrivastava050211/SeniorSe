"""College model and domain allowlist for CampKart."""

from django.db import models

from apps.core.models import TimeStampedModel


class College(TimeStampedModel):
    """Verified college tenant. Every student and listing is scoped to a College."""

    name = models.CharField(max_length=255)
    slug = models.SlugField(max_length=120, unique=True)
    email_domain = models.CharField(
        max_length=120,
        unique=True,
        help_text="Lowercase domain without '@', e.g. 'xyz.edu.in'",
    )
    city = models.CharField(max_length=100)
    state = models.CharField(max_length=100)
    is_active = models.BooleanField(
        default=True,
        db_index=True,
        help_text="Only active colleges can register users.",
    )

    class Meta:
        ordering = ["name"]

    def save(self, *args, **kwargs) -> None:
        if self.email_domain:
            self.email_domain = self.email_domain.strip().lower().lstrip("@")
        super().save(*args, **kwargs)

    def __str__(self) -> str:
        return f"{self.name} ({self.email_domain})"
