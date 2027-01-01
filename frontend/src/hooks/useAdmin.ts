import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../lib/api";
import { useUIStore } from "../store/uiStore";
import type { AdminOrderRecord, AdminUserRecord, ListingDetail, ListingStatus } from "../types";

export const adminKeys = {
  users: (params?: Record<string, string | undefined>) => ["admin", "users", params] as const,
  listings: (params?: Record<string, string | undefined>) => ["admin", "listings", params] as const,
  orders: (params?: Record<string, string | undefined>) => ["admin", "orders", params] as const,
};

export function useAdminUsers(params?: { search?: string; status?: string; role?: string }) {
  return useQuery({
    queryKey: adminKeys.users(params),
    queryFn: async (): Promise<AdminUserRecord[]> => {
      const { data } = await api.get<AdminUserRecord[]>("/admin/users/", { params });
      return data;
    },
  });
}

export function useAdminCreateUser() {
  const queryClient = useQueryClient();
  const addToast = useUIStore((s) => s.addToast);

  return useMutation({
    mutationFn: async (payload: {
      email: string;
      full_name: string;
      password: string;
      role?: string;
      college_id?: number | null;
      hostel_or_dept?: string;
      study_year?: number | null;
      is_active?: boolean;
    }): Promise<AdminUserRecord> => {
      const { data } = await api.post<AdminUserRecord>("/admin/users/", payload);
      return data;
    },
    onSuccess: (user) => {
      queryClient.invalidateQueries({ queryKey: ["admin", "users"] });
      addToast({
        title: "Account created successfully",
        description: `Added ${user.full_name} (${user.email}) to SeniorSe campus records.`,
        variant: "success",
      });
    },
    onError: (err: unknown) => {
      const detail = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail;
      addToast({
        title: "Failed to create account",
        description: detail || "Please verify credentials and try again.",
        variant: "error",
      });
    },
  });
}

export function useAdminUpdateUserStatus() {
  const queryClient = useQueryClient();
  const addToast = useUIStore((s) => s.addToast);

  return useMutation({
    mutationFn: async ({
      userId,
      is_active,
      is_banned,
      role,
    }: {
      userId: number;
      is_active?: boolean;
      is_banned?: boolean;
      role?: string;
    }): Promise<AdminUserRecord> => {
      const { data } = await api.patch<AdminUserRecord>(`/admin/users/${userId}/`, {
        is_active,
        is_banned,
        role,
      });
      return data;
    },
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ["admin", "users"] });
      let statusDesc = "Account updated";
      if (updated.is_banned) statusDesc = "Account has been BANNED";
      else if (!updated.is_active) statusDesc = "Account has been SUSPENDED";
      else statusDesc = "Account is now ACTIVE";

      addToast({
        title: "User Status Updated",
        description: `${updated.full_name}: ${statusDesc}`,
        variant: updated.is_banned || !updated.is_active ? "info" : "success",
      });
    },
    onError: (err: unknown) => {
      const detail = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail;
      addToast({
        title: "Action failed",
        description: detail || "Could not update user status.",
        variant: "error",
      });
    },
  });
}

export function useAdminListings(params?: { search?: string; status?: string }) {
  return useQuery({
    queryKey: adminKeys.listings(params),
    queryFn: async (): Promise<ListingDetail[]> => {
      const { data } = await api.get<ListingDetail[]>("/admin/listings/", { params });
      return data;
    },
  });
}

export function useAdminUpdateListingStatus() {
  const queryClient = useQueryClient();
  const addToast = useUIStore((s) => s.addToast);

  return useMutation({
    mutationFn: async ({
      listingId,
      status,
    }: {
      listingId: number;
      status: ListingStatus;
    }): Promise<ListingDetail> => {
      const { data } = await api.patch<ListingDetail>(`/admin/listings/${listingId}/`, { status });
      return data;
    },
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ["admin", "listings"] });
      queryClient.invalidateQueries({ queryKey: ["listings"] });
      addToast({
        title: "Listing updated",
        description: `"${updated.title}" status changed to ${updated.status}.`,
        variant: "success",
      });
    },
    onError: (err: unknown) => {
      const detail = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail;
      addToast({
        title: "Action failed",
        description: detail || "Could not update listing status.",
        variant: "error",
      });
    },
  });
}

export function useAdminRemoveListing() {
  const queryClient = useQueryClient();
  const addToast = useUIStore((s) => s.addToast);

  return useMutation({
    mutationFn: async (listingId: number): Promise<void> => {
      await api.delete(`/admin/listings/${listingId}/`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "listings"] });
      queryClient.invalidateQueries({ queryKey: ["listings"] });
      addToast({
        title: "Listing removed",
        description: "The item has been delisted from the campus marketplace.",
        variant: "info",
      });
    },
    onError: (err: unknown) => {
      const detail = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail;
      addToast({
        title: "Could not remove listing",
        description: detail || "Please retry.",
        variant: "error",
      });
    },
  });
}

export function useAdminOrders(params?: { search?: string; status?: string }) {
  return useQuery({
    queryKey: adminKeys.orders(params),
    queryFn: async (): Promise<AdminOrderRecord[]> => {
      const { data } = await api.get<AdminOrderRecord[]>("/admin/orders/", { params });
      return data;
    },
  });
}
