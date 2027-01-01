import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../lib/api";
import { useUIStore } from "../store/uiStore";
import type { Sponsor } from "../types";

export const adKeys = {
  sponsors: (placement: string) => ["ads", "sponsors", placement] as const,
};

export function useSponsors(placement: "home_top" | "browse_inline" = "home_top") {
  return useQuery({
    queryKey: adKeys.sponsors(placement),
    queryFn: async (): Promise<Sponsor[]> => {
      const { data } = await api.get<Sponsor[]>("/sponsors/", {
        params: { placement },
      });
      return data;
    },
    staleTime: 60 * 1000,
  });
}

export function useTrackSponsorClick() {
  return useMutation({
    mutationFn: async (sponsorId: number): Promise<string> => {
      const { data } = await api.post<{ status: string; target_url: string }>(
        `/sponsors/${sponsorId}/click/`
      );
      return data.target_url;
    },
  });
}

export interface BoostResponse {
  id: number;
  plan: string;
  expires_at: string;
  is_active: boolean;
}

export function useBoostListing(listingId: number) {
  const queryClient = useQueryClient();
  const addToast = useUIStore((s) => s.addToast);

  return useMutation({
    mutationFn: async (plan: "3_days" | "7_days" | "14_days"): Promise<BoostResponse> => {
      const { data } = await api.post<BoostResponse>(`/listings/${listingId}/boost/`, { plan });
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["listings"] });
      addToast({
        title: "Listing boosted!",
        description: `Your item is now featured on campus until ${new Date(data.expires_at).toLocaleDateString()}.`,
        variant: "success",
      });
    },
  });
}
