from rest_framework import permissions, status
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.ai.chatbot.provider import generate_chatbot_reply
from apps.ai.price_engine import calculate_ai_price_suggestion
from apps.core.permissions import IsVerifiedStudent


class PriceSuggestView(APIView):
    """POST /api/v1/ai/price-suggest/ — Rule-based fair price prediction."""

    permission_classes = [permissions.IsAuthenticated, IsVerifiedStudent]

    def post(self, request: Request) -> Response:
        data = request.data
        try:
            category_id = int(data.get("category_id", 0))
            original_price = int(data.get("original_price", 0))
            condition = str(data.get("condition", "good"))
            age_months = int(data.get("age_months", 6))
        except (ValueError, TypeError):
            return Response(
                {"detail": "Invalid numeric values provided."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if original_price <= 0:
            return Response(
                {"detail": "original_price must be a positive integer in paise."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        college_id = request.user.college_id if request.user else None
        result = calculate_ai_price_suggestion(
            category_id=category_id,
            original_price=original_price,
            condition=condition,
            age_months=age_months,
            college_id=college_id,
        )
        return Response(result, status=status.HTTP_200_OK)


class ChatbotMessageView(APIView):
    """POST /api/v1/ai/chat/ — SeniorSe campus student help chatbot."""

    permission_classes = [permissions.AllowAny]

    def post(self, request: Request) -> Response:
        message = str(request.data.get("message", ""))
        reply = generate_chatbot_reply(message)
        return Response(
            {
                "reply": reply,
                "disclaimer": "AI assistant, may make mistakes. Always verify on-platform.",
            },
            status=status.HTTP_200_OK,
        )
