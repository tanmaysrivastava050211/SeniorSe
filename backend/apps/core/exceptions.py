"""Consistent JSON exception envelope for CampKart REST APIs.

Section 7: Errors use {"detail": "...", "code": "..."}.
"""

from typing import Any

from rest_framework import status
from rest_framework.exceptions import APIException
from rest_framework.response import Response
from rest_framework.views import exception_handler


class DomainError(APIException):
    """Business logic exception returning {"detail": ..., "code": ...}."""

    status_code = status.HTTP_400_BAD_REQUEST
    default_detail = "A validation error occurred."
    default_code = "domain_error"

    def __init__(
        self,
        detail: str,
        code: str = "domain_error",
        status_code: int = status.HTTP_400_BAD_REQUEST,
    ) -> None:
        self.status_code = status_code
        self.default_code = code
        super().__init__(detail=detail, code=code)


def custom_exception_handler(
    exc: Exception, context: dict[str, Any]
) -> Response | None:
    """Normalize DRF exceptions into {"detail": "...", "code": "..."}."""
    response = exception_handler(exc, context)
    if response is None:
        return None

    default_code = getattr(exc, "default_code", "error")
    data = response.data

    if isinstance(data, dict):
        if "detail" in data:
            detail_val = data["detail"]
            code_val = getattr(detail_val, "code", default_code)
            response.data = {
                "detail": str(detail_val),
                "code": str(code_val),
                **{k: v for k, v in data.items() if k != "detail"},
            }
        else:
            first_message = "Validation error."
            for field_errors in data.values():
                if isinstance(field_errors, list) and field_errors:
                    first_message = str(field_errors[0])
                    break
            response.data = {
                "detail": first_message,
                "code": "validation_error",
                "errors": data,
            }
    elif isinstance(data, list):
        response.data = {
            "detail": str(data[0]) if data else "Request error.",
            "code": str(default_code),
        }

    return response
