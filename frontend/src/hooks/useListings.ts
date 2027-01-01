import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../lib/api";
import { useUIStore } from "../store/uiStore";
import type {
  Category,
  College,
  ListingCard,
  ListingDetail,
  ListingFilters,
  ListingImage,
  ListingWritePayload,
  PaginatedResponse,
} from "../types";

export const listingKeys = {
  all: ["listings"] as const,
  categories: ["categories"] as const,
  colleges: ["colleges"] as const,
  list: (filters: ListingFilters) => ["listings", "list", filters] as const,
  detail: (id: number) => ["listings", "detail", id] as const,
  mine: (page = 1) => ["listings", "mine", page] as const,
  wishlist: (page = 1) => ["listings", "wishlist", page] as const,
};

export function useColleges() {
  return useQuery({
    queryKey: listingKeys.colleges,
    queryFn: async (): Promise<College[]> => {
      const { data } = await api.get<College[]>("/colleges/");
      return data;
    },
    staleTime: 10 * 60 * 1000,
  });
}

export function useCategories() {
  return useQuery({
    queryKey: listingKeys.categories,
    queryFn: async (): Promise<Category[]> => {
      const { data } = await api.get<Category[]>("/categories/");
      return data;
    },
    staleTime: 5 * 60 * 1000,
  });
}

export function useListings(filters: ListingFilters = {}) {
  return useQuery({
    queryKey: listingKeys.list(filters),
    queryFn: async (): Promise<PaginatedResponse<ListingCard>> => {
      const params: Record<string, string | number> = {};
      if (filters.category) params.category = filters.category;
      if (typeof filters.min_price === "number" && filters.min_price > 0) {
        params.min_price = filters.min_price;
      }
      if (typeof filters.max_price === "number" && filters.max_price > 0) {
        params.max_price = filters.max_price;
      }
      if (filters.condition) params.condition = filters.condition;
      if (filters.search?.trim()) params.search = filters.search.trim();
      if (filters.ordering) params.ordering = filters.ordering;
      if (filters.page && filters.page > 1) params.page = filters.page;

      const { data } = await api.get<PaginatedResponse<ListingCard>>(
        "/listings/",
        { params }
      );
      return data;
    },
  });
}

export function useListingDetail(listingId: number | null) {
  return useQuery({
    queryKey: listingKeys.detail(listingId ?? 0),
    queryFn: async (): Promise<ListingDetail> => {
      const { data } = await api.get<ListingDetail>(`/listings/${listingId}/`);
      return data;
    },
    enabled: Boolean(listingId && listingId > 0),
  });
}

export function useMyListings(page = 1) {
  return useQuery({
    queryKey: listingKeys.mine(page),
    queryFn: async (): Promise<PaginatedResponse<ListingCard>> => {
      const { data } = await api.get<PaginatedResponse<ListingCard>>(
        "/me/listings/",
        { params: page > 1 ? { page } : undefined }
      );
      return data;
    },
  });
}

export function useMyWishlist(page = 1) {
  return useQuery({
    queryKey: listingKeys.wishlist(page),
    queryFn: async (): Promise<PaginatedResponse<ListingCard>> => {
      const { data } = await api.get<PaginatedResponse<ListingCard>>(
        "/me/wishlist/",
        { params: page > 1 ? { page } : undefined }
      );
      return data;
    },
  });
}

export function useCreateListing() {
  const queryClient = useQueryClient();
  const addToast = useUIStore((s) => s.addToast);
  return useMutation({
    mutationFn: async (payload: ListingWritePayload): Promise<ListingDetail> => {
      const { data } = await api.post<ListingDetail>("/listings/", payload);
      return data;
    },
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: listingKeys.all });
      addToast({
        title:
          created.status === "active"
            ? "Listing published to campus!"
            : "Draft saved",
        description: created.title,
        variant: "success",
      });
    },
  });
}

export function useUpdateListing(listingId: number) {
  const queryClient = useQueryClient();
  const addToast = useUIStore((s) => s.addToast);
  return useMutation({
    mutationFn: async (
      payload: Partial<ListingWritePayload>
    ): Promise<ListingDetail> => {
      const { data } = await api.patch<ListingDetail>(
        `/listings/${listingId}/`,
        payload
      );
      return data;
    },
    onSuccess: (updated) => {
      queryClient.setQueryData(listingKeys.detail(listingId), updated);
      queryClient.invalidateQueries({ queryKey: listingKeys.all });
      addToast({
        title: "Listing updated",
        description: updated.title,
        variant: "success",
      });
    },
  });
}

export function useDeleteListing() {
  const queryClient = useQueryClient();
  const addToast = useUIStore((s) => s.addToast);
  return useMutation({
    mutationFn: async (listingId: number): Promise<void> => {
      await api.delete(`/listings/${listingId}/`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: listingKeys.all });
      addToast({
        title: "Listing removed",
        description: "The item is no longer visible in your campus store.",
        variant: "info",
      });
    },
  });
}

export function useUploadListingImages(listingId: number) {
  const queryClient = useQueryClient();
  const addToast = useUIStore((s) => s.addToast);
  return useMutation({
    mutationFn: async (files: File[]): Promise<ListingImage[]> => {
      const formData = new FormData();
      files.forEach((file) => {
        formData.append("images", file);
      });
      const { data } = await api.post<ListingImage[]>(
        `/listings/${listingId}/images/`,
        formData,
        {
          headers: { "Content-Type": "multipart/form-data" },
        }
      );
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: listingKeys.detail(listingId),
      });
      queryClient.invalidateQueries({ queryKey: listingKeys.all });
      addToast({
        title: "Photos uploaded",
        description: "Images were validated and EXIF metadata was stripped.",
        variant: "success",
      });
    },
  });
}

export function useDeleteListingImage(listingId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (imageId: number): Promise<void> => {
      await api.delete(`/listings/${listingId}/images/${imageId}/`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: listingKeys.detail(listingId),
      });
      queryClient.invalidateQueries({ queryKey: listingKeys.all });
    },
  });
}

export function useToggleWishlist() {
  const queryClient = useQueryClient();
  const addToast = useUIStore((s) => s.addToast);
  return useMutation({
    mutationFn: async ({
      listingId,
      isWishlisted,
    }: {
      listingId: number;
      isWishlisted: boolean;
    }): Promise<{ is_wishlisted: boolean }> => {
      if (isWishlisted) {
        const { data } = await api.delete<{ is_wishlisted: boolean }>(
          `/listings/${listingId}/wishlist/`
        );
        return data;
      }
      const { data } = await api.post<{ is_wishlisted: boolean }>(
        `/listings/${listingId}/wishlist/`
      );
      return data;
    },
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({
        queryKey: listingKeys.detail(variables.listingId),
      });
      queryClient.invalidateQueries({ queryKey: listingKeys.all });
      addToast({
        title: data.is_wishlisted
          ? "Saved to Wishlist"
          : "Removed from Wishlist",
        variant: "info",
      });
    },
  });
}
