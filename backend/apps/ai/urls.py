from django.urls import path

from apps.ai.views import ChatbotMessageView, PriceSuggestView

urlpatterns = [
    path("ai/price-suggest/", PriceSuggestView.as_view(), name="ai-price-suggest"),
    path("ai/chat/", ChatbotMessageView.as_view(), name="ai-chat"),
]
