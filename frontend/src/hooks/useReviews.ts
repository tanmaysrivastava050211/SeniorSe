import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../lib/api";
import { useUIStore } from "../store/uiStore";
import type { Review } from "../types";

export const reviewKeys = {
  user: (userId: number) => ["reviews", "user", userId] as const,
};

export function useUserReviews(userId: number | null) {
  return useQuery({
    queryKey: reviewKeys.user(userId ?? 0),
    queryFn: async (): Promise<Review[]> => {
      const { data } = await api.get<Review[]>(`/users/${userId}/reviews/`);
      return data;
    },
    enabled: Boolean(userId && userId > 0),
  });
}

export function useCreateReview(orderId: number) {
  const queryClient = useQueryClient();
  const addToast = useUIStore((s) => s.addToast);

  return useMutation({
    mutationFn: async ({ rating, comment }: { rating: number; comment?: string }): Promise<Review> => {
      const { data } = await api.post<Review>(`/orders/${orderId}/review/`, {
        rating,
        comment,
      });
      return data;
    },
    onSuccess: (review) => {
      queryClient.invalidateQueries({ queryKey: reviewKeys.user(review.reviewee.id) });
      addToast({
        title: "Review submitted!",
        description: "Thank you for contributing to campus marketplace trust.",
        variant: "success",
      });
    },
    onError: (err: unknown) => {
      const detail = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail;
      addToast({
        title: "Could not submit review",
        description: detail || "Please retry.",
        variant: "error",
      });
    },
  });
}
