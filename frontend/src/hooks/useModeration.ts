import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../lib/api";
import { useUIStore } from "../store/uiStore";
import type { Report } from "../types";

export const moderationKeys = {
  reports: ["moderation", "reports"] as const,
};

export function useModerationReports() {
  return useQuery({
    queryKey: moderationKeys.reports,
    queryFn: async (): Promise<Report[]> => {
      const { data } = await api.get<Report[]>("/moderation/reports/");
      return data;
    },
  });
}

export function useCreateReport() {
  const addToast = useUIStore((s) => s.addToast);

  return useMutation({
    mutationFn: async ({
      targetType,
      targetId,
      reason,
      details,
    }: {
      targetType: "listing" | "user";
      targetId: number;
      reason: string;
      details?: string;
    }): Promise<Report> => {
      const { data } = await api.post<Report>("/reports/", {
        target_type: targetType,
        target_id: targetId,
        reason,
        details,
      });
      return data;
    },
    onSuccess: () => {
      addToast({
        title: "Report received",
        description: "Campus moderators will review this item to ensure student safety.",
        variant: "info",
      });
    },
    onError: (err: unknown) => {
      const detail = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail;
      addToast({
        title: "Unable to file report",
        description: detail || "Please retry.",
        variant: "error",
      });
    },
  });
}

export function useUpdateReportStatus(reportId: number) {
  const queryClient = useQueryClient();
  const addToast = useUIStore((s) => s.addToast);

  return useMutation({
    mutationFn: async ({
      status,
      resolutionNote,
      action = "none",
    }: {
      status: "open" | "reviewing" | "resolved" | "dismissed";
      resolutionNote?: string;
      action?: "none" | "delist_listing" | "suspend_user";
    }): Promise<Report> => {
      const { data } = await api.patch<Report>(`/moderation/reports/${reportId}/`, {
        status,
        resolution_note: resolutionNote,
        action,
      });
      return data;
    },
    onSuccess: (report) => {
      queryClient.invalidateQueries({ queryKey: moderationKeys.reports });
      queryClient.invalidateQueries({ queryKey: ["admin"] });
      queryClient.invalidateQueries({ queryKey: ["listings"] });
      addToast({
        title: "Moderation action executed",
        description: `Report #${report.id} updated to ${report.status}.`,
        variant: "success",
      });
    },
  });
}

export function useToggleBlock(userId: number) {
  const addToast = useUIStore((s) => s.addToast);

  return useMutation({
    mutationFn: async (isBlocked: boolean): Promise<void> => {
      if (isBlocked) {
        await api.delete(`/blocks/${userId}/`);
      } else {
        await api.post(`/blocks/${userId}/`);
      }
    },
    onSuccess: (_, isBlocked) => {
      addToast({
        title: isBlocked ? "User unblocked" : "User blocked",
        description: isBlocked
          ? "You can now see their listings again."
          : "You will no longer see items listed by this user.",
        variant: "info",
      });
    },
  });
}
