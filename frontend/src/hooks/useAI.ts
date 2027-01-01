import { useMutation } from "@tanstack/react-query";
import { api } from "../lib/api";
import type { PriceSuggestion } from "../types";

export function usePriceSuggestion() {
  return useMutation({
    mutationFn: async (payload: {
      category_id: number;
      original_price: number;
      condition: string;
      age_months: number;
    }): Promise<PriceSuggestion> => {
      const { data } = await api.post<PriceSuggestion>("/ai/price-suggest/", payload);
      return data;
    },
  });
}

export function useChatbotMessage() {
  return useMutation({
    mutationFn: async (message: string): Promise<{ reply: string; disclaimer: string }> => {
      const { data } = await api.post<{ reply: string; disclaimer: string }>("/ai/chat/", {
        message,
      });
      return data;
    },
  });
}
