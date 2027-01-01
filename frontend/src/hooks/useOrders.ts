import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../lib/api";
import { useUIStore } from "../store/uiStore";
import type { Order, PaginatedResponse } from "../types";

export const orderKeys = {
  all: ["orders"] as const,
  list: (role?: "buyer" | "seller") => ["orders", "list", role] as const,
  detail: (id: number) => ["orders", "detail", id] as const,
};

export function useOrders(role?: "buyer" | "seller") {
  return useQuery({
    queryKey: orderKeys.list(role),
    queryFn: async (): Promise<Order[]> => {
      const { data } = await api.get<PaginatedResponse<Order> | Order[]>("/orders/", {
        params: role ? { role } : undefined,
      });
      return Array.isArray(data) ? data : data.results;
    },
  });
}

export function useOrderDetail(orderId: number | null) {
  return useQuery({
    queryKey: orderKeys.detail(orderId ?? 0),
    queryFn: async (): Promise<Order> => {
      const { data } = await api.get<Order>(`/orders/${orderId}/`);
      return data;
    },
    enabled: Boolean(orderId && orderId > 0),
  });
}

export function useCreateOrder() {
  const queryClient = useQueryClient();
  const addToast = useUIStore((s) => s.addToast);

  return useMutation({
    mutationFn: async (listingId: number): Promise<Order> => {
      const { data } = await api.post<Order>("/orders/", { listing_id: listingId });
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: orderKeys.all });
      addToast({
        title: "Order created successfully!",
        description: "Proceed with demo payment to reserve this campus item.",
        variant: "success",
      });
    },
    onError: (err: unknown) => {
      const detail = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail;
      addToast({
        title: "Could not create order",
        description: detail || "Please try again later.",
        variant: "error",
      });
    },
  });
}

export function useDemoPayOrder(orderId: number) {
  const queryClient = useQueryClient();
  const addToast = useUIStore((s) => s.addToast);

  return useMutation({
    mutationFn: async (paymentId?: string): Promise<Order> => {
      const { data } = await api.post<Order>(`/orders/${orderId}/demo-pay/`, {
        payment_id: paymentId,
      });
      return data;
    },
    onSuccess: (updated) => {
      queryClient.setQueryData(orderKeys.detail(orderId), updated);
      queryClient.invalidateQueries({ queryKey: orderKeys.all });
      addToast({
        title: "Demo payment authorized!",
        description: "Funds are safely held in escrow. Share your 6-digit code at physical handover.",
        variant: "success",
      });
    },
    onError: (err: unknown) => {
      const detail = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail;
      addToast({
        title: "Payment authorization failed",
        description: detail || "Please retry.",
        variant: "error",
      });
    },
  });
}

export function useVerifyHandover(orderId: number) {
  const queryClient = useQueryClient();
  const addToast = useUIStore((s) => s.addToast);

  return useMutation({
    mutationFn: async (code: string): Promise<Order> => {
      const { data } = await api.post<Order>(`/orders/${orderId}/handover/`, { code });
      return data;
    },
    onSuccess: (updated) => {
      queryClient.setQueryData(orderKeys.detail(orderId), updated);
      queryClient.invalidateQueries({ queryKey: orderKeys.all });
      addToast({
        title: "Handover verified!",
        description: "Order marked as completed and item marked as sold.",
        variant: "success",
      });
    },
    onError: (err: unknown) => {
      const detail = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail;
      addToast({
        title: "Verification failed",
        description: detail || "Incorrect handover code.",
        variant: "error",
      });
    },
  });
}

export function useRaiseDispute(orderId: number) {
  const queryClient = useQueryClient();
  const addToast = useUIStore((s) => s.addToast);

  return useMutation({
    mutationFn: async (reason: string): Promise<Order> => {
      const { data } = await api.post<Order>(`/orders/${orderId}/dispute/`, { reason });
      return data;
    },
    onSuccess: (updated) => {
      queryClient.setQueryData(orderKeys.detail(orderId), updated);
      queryClient.invalidateQueries({ queryKey: orderKeys.all });
      addToast({
        title: "Dispute submitted to campus moderators",
        description: "Our moderation team will review this order promptly.",
        variant: "info",
      });
    },
    onError: (err: unknown) => {
      const detail = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail;
      addToast({
        title: "Dispute submission failed",
        description: detail || "Please try again.",
        variant: "error",
      });
    },
  });
}

export function useCancelOrder(orderId: number) {
  const queryClient = useQueryClient();
  const addToast = useUIStore((s) => s.addToast);

  return useMutation({
    mutationFn: async (): Promise<Order> => {
      const { data } = await api.post<Order>(`/orders/${orderId}/cancel/`);
      return data;
    },
    onSuccess: (updated) => {
      queryClient.setQueryData(orderKeys.detail(orderId), updated);
      queryClient.invalidateQueries({ queryKey: orderKeys.all });
      addToast({
        title: "Order cancelled",
        description: "Item has been released back to campus active listings.",
        variant: "info",
      });
    },
    onError: (err: unknown) => {
      const detail = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail;
      addToast({
        title: "Cancellation failed",
        description: detail || "Unable to cancel order.",
        variant: "error",
      });
    },
  });
}
