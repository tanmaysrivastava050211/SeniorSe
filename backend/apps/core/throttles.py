"""Rate limiting throttles for CampKart endpoints."""

from rest_framework.throttling import AnonRateThrottle


class AuthRateThrottle(AnonRateThrottle):
    """IP-level throttle for authentication endpoints."""

    scope = "auth"
    rate = "30/minute"


class OTPRateThrottle(AnonRateThrottle):
    """IP-level throttle for OTP send/verify endpoints (per-email limit is in services.py)."""

    scope = "otp"
    rate = "20/minute"
