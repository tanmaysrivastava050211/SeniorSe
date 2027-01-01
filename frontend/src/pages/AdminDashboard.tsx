import { useState, useEffect, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useAuthStore } from "@/store/authStore";
import {
  useAdminUsers,
  useAdminCreateUser,
  useAdminUpdateUserStatus,
  useAdminListings,
  useAdminUpdateListingStatus,
  useAdminRemoveListing,
  useAdminOrders,
} from "@/hooks/useAdmin";
import { useModerationReports, useUpdateReportStatus } from "@/hooks/useModeration";
import { formatPaise } from "@/lib/money";
import type { AdminUserRecord, ListingDetail, ListingStatus, Report } from "@/types";

export function AdminDashboard() {
  const currentUser = useAuthStore((s) => s.user);
  const isAuthorized = currentUser?.role === "admin" || currentUser?.role === "moderator";

  const [searchParams, setSearchParams] = useSearchParams();
  const tabParam = searchParams.get("tab");
  const [activeTab, setActiveTab] = useState<"users" | "listings" | "orders" | "moderation" | "django">(
    tabParam === "orders" || tabParam === "moderation" || tabParam === "listings" || tabParam === "django"
      ? tabParam
      : "users"
  );

  useEffect(() => {
    if (tabParam === "orders" || tabParam === "moderation" || tabParam === "listings" || tabParam === "users" || tabParam === "django") {
      setActiveTab(tabParam);
    }
  }, [tabParam]);

  // Users Tab state
  const [userSearch, setUserSearch] = useState("");
  const [userStatusFilter, setUserStatusFilter] = useState<string>("all");
  const [showAddUserModal, setShowAddUserModal] = useState(false);

  // New User Form State
  const [newEmail, setNewEmail] = useState("");
  const [newFullName, setNewFullName] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newRole, setNewRole] = useState("student");
  const [newHostel, setNewHostel] = useState("");
  const [newStudyYear, setNewStudyYear] = useState<number | undefined>(undefined);

  // Listings Tab state
  const [listingSearch, setListingSearch] = useState("");
  const [listingStatusFilter, setListingStatusFilter] = useState<string>("");

  // Orders Tab state
  const [orderSearch, setOrderSearch] = useState("");
  const [orderStatusFilter, setOrderStatusFilter] = useState<string>("all");

  // Moderation Tab state
  const [selectedReportForAction, setSelectedReportForAction] = useState<Report | null>(null);
  const [moderationNote, setModerationNote] = useState("");

  // Data Queries
  const { data: users, isLoading: usersLoading, refetch: refetchUsers } = useAdminUsers({
    search: userSearch,
    status: userStatusFilter,
  });

  const { data: listings, isLoading: listingsLoading, refetch: refetchListings } = useAdminListings({
    search: listingSearch,
    status: listingStatusFilter || undefined,
  });

  const { data: orders, isLoading: ordersLoading } = useAdminOrders({
    search: orderSearch,
    status: orderStatusFilter !== "all" ? orderStatusFilter : undefined,
  });

  const { data: reports, isLoading: reportsLoading, refetch: refetchReports } = useModerationReports();

  const safeUsers = Array.isArray(users) ? users : [];
  const safeListings = Array.isArray(listings) ? listings : [];
  const safeOrders = Array.isArray(orders) ? orders : [];
  const safeReports = Array.isArray(reports) ? reports : [];

  // Mutations
  const createUser = useAdminCreateUser();
  const updateStatus = useAdminUpdateUserStatus();
  const updateListingStatus = useAdminUpdateListingStatus();
  const removeListing = useAdminRemoveListing();
  const updateReport = useUpdateReportStatus(selectedReportForAction?.id ?? 0);

  if (!isAuthorized) {
    return (
      <div className="rounded-2xl border border-sage-200 bg-white p-8 text-center shadow-xs dark:border-ink-700 dark:bg-ink-800">
        <h2 className="font-display text-xl font-bold text-ink-900 dark:text-background">
          Administrator Access Restricted
        </h2>
        <p className="mt-2 text-xs text-ink-600 dark:text-background-300">
          This portal is reserved for SeniorSe administrators.
        </p>
        <Link
          to="/login"
          className="mt-4 inline-block rounded-xl bg-primary-600 px-4 py-2 text-xs font-bold text-white hover:bg-primary-700"
        >
          Go to Login
        </Link>
      </div>
    );
  }

  const handleCreateUserSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!newEmail || !newFullName || !newPassword) return;

    createUser.mutate(
      {
        email: newEmail.trim(),
        full_name: newFullName.trim(),
        password: newPassword,
        role: newRole,
        hostel_or_dept: newHostel.trim() || undefined,
        study_year: newStudyYear,
      },
      {
        onSuccess: () => {
          setShowAddUserModal(false);
          setNewEmail("");
          setNewFullName("");
          setNewPassword("");
          setNewHostel("");
          setNewStudyYear(undefined);
          refetchUsers();
        },
      }
    );
  };

  const handleToggleSuspend = (targetUser: AdminUserRecord) => {
    const nextState = !targetUser.is_active;
    const confirmMsg = nextState
      ? `Reactivate account for ${targetUser.full_name}?`
      : `Suspend account for ${targetUser.full_name}? They will not be able to log in.`;

    if (confirm(confirmMsg)) {
      updateStatus.mutate({
        userId: targetUser.id,
        is_active: nextState,
      });
    }
  };

  const handleToggleBan = (targetUser: AdminUserRecord) => {
    const nextState = !targetUser.is_banned;
    const confirmMsg = nextState
      ? `BLOCK/BAN ${targetUser.full_name}? Their active listings and access will be restricted.`
      : `Unban ${targetUser.full_name}?`;

    if (confirm(confirmMsg)) {
      updateStatus.mutate({
        userId: targetUser.id,
        is_banned: nextState,
      });
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner & Quick Controls */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-primary-200 bg-gradient-to-r from-primary-900 via-ink-900 to-primary-950 p-6 text-white shadow-md sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <span className="rounded-md bg-accent-600 px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-white">
              Root Control
            </span>
            <span className="text-xs text-primary-200">
              Campus: {currentUser?.college?.name || "All Campuses"}
            </span>
          </div>
          <h1 className="mt-1 font-display text-2xl font-black text-white">
            SeniorSe Administrator Console
          </h1>
          <p className="mt-0.5 text-xs text-primary-100">
            Manage student accounts, suspend/block bad actors, add accounts, and remove listings.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href="http://localhost:8000/admin/"
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-xl border border-primary-400 bg-white/10 px-4 py-2 text-xs font-bold text-white backdrop-blur transition hover:bg-white/20"
          >
            Open Django Admin ↗
          </a>
          <Link
            to="/sell"
            className="rounded-xl bg-accent-600 px-4 py-2 text-xs font-bold text-white shadow transition hover:bg-accent-700"
          >
            + Add Product as Admin
          </Link>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap border-b border-sage-200 dark:border-ink-800">
        <button
          type="button"
          onClick={() => {
            setActiveTab("users");
            setSearchParams({ tab: "users" });
          }}
          className={`border-b-2 px-4 py-3 text-center text-xs font-bold transition ${
            activeTab === "users"
              ? "border-primary-600 text-primary-600 dark:border-primary-400 dark:text-primary-300"
              : "border-transparent text-ink-500 hover:text-ink-800 dark:hover:text-background"
          }`}
        >
          Student Accounts ({safeUsers.length})
        </button>
        <button
          type="button"
          onClick={() => {
            setActiveTab("listings");
            setSearchParams({ tab: "listings" });
          }}
          className={`border-b-2 px-4 py-3 text-center text-xs font-bold transition ${
            activeTab === "listings"
              ? "border-primary-600 text-primary-600 dark:border-primary-400 dark:text-primary-300"
              : "border-transparent text-ink-500 hover:text-ink-800 dark:hover:text-background"
          }`}
        >
          Campus Listings ({safeListings.length})
        </button>
        <button
          type="button"
          onClick={() => {
            setActiveTab("orders");
            setSearchParams({ tab: "orders" });
          }}
          className={`border-b-2 px-4 py-3 text-center text-xs font-bold transition ${
            activeTab === "orders"
              ? "border-primary-600 text-primary-600 dark:border-primary-400 dark:text-primary-300"
              : "border-transparent text-ink-500 hover:text-ink-800 dark:hover:text-background"
          }`}
        >
          Orders & Escrow ({safeOrders.length})
        </button>
        <button
          type="button"
          onClick={() => {
            setActiveTab("moderation");
            setSearchParams({ tab: "moderation" });
          }}
          className={`border-b-2 px-4 py-3 text-center text-xs font-bold transition ${
            activeTab === "moderation"
              ? "border-primary-600 text-primary-600 dark:border-primary-400 dark:text-primary-300"
              : "border-transparent text-ink-500 hover:text-ink-800 dark:hover:text-background"
          }`}
        >
          Moderation Reports ({safeReports.filter((r) => r.status === "open").length})
        </button>
        <button
          type="button"
          onClick={() => {
            setActiveTab("django");
            setSearchParams({ tab: "django" });
          }}
          className={`border-b-2 px-4 py-3 text-center text-xs font-bold transition ${
            activeTab === "django"
              ? "border-primary-600 text-primary-600 dark:border-primary-400 dark:text-primary-300"
              : "border-transparent text-ink-500 hover:text-ink-800 dark:hover:text-background"
          }`}
        >
          Django Admin & Audit
        </button>
      </div>

      {/* TAB 1: USERS MANAGEMENT */}
      {activeTab === "users" && (
        <div className="space-y-4">
          {/* Controls bar */}
          <div className="flex flex-col gap-3 rounded-2xl border border-sage-200 bg-white p-4 shadow-xs dark:border-ink-700 dark:bg-ink-800 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-1 items-center gap-2">
              <input
                type="text"
                placeholder="Search by name, unique ID, email, or mobile..."
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                className="w-full max-w-sm rounded-xl border border-sage-300 px-3.5 py-2 text-xs text-ink-900 focus:border-primary-500 focus:outline-none dark:border-ink-700 dark:bg-ink-800 dark:text-background"
              />
              <div className="flex gap-1">
                {["all", "active", "suspended", "banned"].map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setUserStatusFilter(st)}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-bold capitalize ${
                      userStatusFilter === st
                        ? "bg-primary-600 text-white"
                        : "bg-sage-100 text-ink-700 hover:bg-sage-200 dark:bg-ink-800 dark:text-sage-200"
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowAddUserModal(true)}
              className="rounded-xl bg-primary-600 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-primary-700"
            >
              + Add Account Manually
            </button>
          </div>

          {/* User Table */}
          {usersLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-20 animate-pulse rounded-2xl bg-sage-100 dark:bg-ink-800"
                />
              ))}
            </div>
          ) : safeUsers.length === 0 ? (
            <div className="rounded-2xl border border-sage-200 bg-white p-8 text-center text-xs text-ink-500 dark:border-ink-700 dark:bg-ink-800">
              No accounts match the current filter.
            </div>
          ) : (
            <div className="overflow-hidden rounded-2xl border border-sage-200 bg-white shadow-xs dark:border-ink-700 dark:bg-ink-800">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-sage-200 bg-sage-50 text-[11px] font-bold uppercase tracking-wider text-ink-600 dark:border-ink-800 dark:bg-ink-800 dark:text-background-200">
                    <tr>
                      <th className="px-4 py-3">Unique ID</th>
                      <th className="px-4 py-3">Student Name</th>
                      <th className="px-4 py-3">Contact (Admin Only)</th>
                      <th className="px-4 py-3">Campus</th>
                      <th className="px-4 py-3">Role</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Moderation Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-sage-100 dark:divide-ink-800">
                    {safeUsers.map((u) => {
                      const isSelf = u.id === currentUser?.id;
                      return (
                        <tr
                          key={u.id}
                          className="hover:bg-sage-50/60 dark:hover:bg-ink-800/40"
                        >
                          <td className="px-4 py-3.5">
                            <span className="inline-block rounded-lg border border-primary-200 bg-primary-50 px-2 py-0.5 font-mono text-[11px] font-bold text-primary-800 dark:border-primary-800 dark:bg-primary-950 dark:text-primary-200">
                              {u.unique_id || `ID-${u.id}`}
                            </span>
                          </td>
                          <td className="px-4 py-3.5">
                            <div className="font-bold text-ink-900 dark:text-background">
                              {u.full_name}
                            </div>
                            <div className="text-[11px] text-ink-500">
                              {u.hostel_or_dept || "Student"}
                              {u.study_year ? ` · Yr ${u.study_year}` : ""}
                            </div>
                          </td>
                          <td className="px-4 py-3.5 font-mono text-[11px] text-ink-700 dark:text-background-200">
                            <div>{u.email}</div>
                            <div className="mt-0.5 text-ink-500 dark:text-background-400">
                              {u.mobile_number ? `+91 ${u.mobile_number}` : "—"}
                            </div>
                          </td>
                          <td className="px-4 py-3.5 text-ink-600 dark:text-background-300">
                            {u.college?.name || "General"}
                          </td>
                          <td className="px-4 py-3.5">
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                                u.role === "admin"
                                  ? "bg-accent-100 text-accent-800 dark:bg-accent-950 dark:text-accent-300"
                                  : u.role === "moderator"
                                  ? "bg-primary-100 text-primary-800 dark:bg-primary-950 dark:text-primary-300"
                                  : "bg-sage-100 text-sage-800 dark:bg-ink-800 dark:text-sage-300"
                              }`}
                            >
                              {u.role}
                            </span>
                          </td>
                          <td className="px-4 py-3.5">
                            {u.is_banned ? (
                              <span className="rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-bold text-red-800 dark:bg-red-950 dark:text-red-300">
                                BANNED
                              </span>
                            ) : !u.is_active ? (
                              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                                SUSPENDED
                              </span>
                            ) : (
                              <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                                ACTIVE
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3.5 text-right">
                            {isSelf ? (
                              <span className="text-[11px] font-medium text-ink-400">
                                (Current Admin)
                              </span>
                            ) : (
                              <div className="flex items-center justify-end gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => handleToggleSuspend(u)}
                                  className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                                    u.is_active
                                      ? "border border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100 dark:bg-amber-950 dark:text-amber-200"
                                      : "border border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 dark:bg-emerald-950 dark:text-emerald-200"
                                  }`}
                                >
                                  {u.is_active ? "Suspend" : "Reactivate"}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleToggleBan(u)}
                                  className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                                    u.is_banned
                                      ? "border border-sage-300 bg-sage-50 text-ink-700 hover:bg-sage-100"
                                      : "border border-red-300 bg-red-50 text-red-700 hover:bg-red-100 dark:bg-red-950 dark:text-red-200"
                                  }`}
                                >
                                  {u.is_banned ? "Unban" : "Block / Ban"}
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: LISTINGS / PROJECTS MANAGEMENT */}
      {activeTab === "listings" && (
        <div className="space-y-4">
          <div className="flex flex-col gap-3 rounded-2xl border border-sage-200 bg-white p-4 shadow-xs dark:border-ink-700 dark:bg-ink-800 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-1 items-center gap-2">
              <input
                type="text"
                placeholder="Search campus listings..."
                value={listingSearch}
                onChange={(e) => setListingSearch(e.target.value)}
                className="w-full max-w-sm rounded-xl border border-sage-300 px-3.5 py-2 text-xs text-ink-900 focus:border-primary-500 focus:outline-none dark:border-ink-700 dark:bg-ink-800 dark:text-background"
              />
              <div className="flex gap-1">
                {["", "active", "sold", "removed"].map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setListingStatusFilter(st)}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-bold capitalize ${
                      listingStatusFilter === st
                        ? "bg-primary-600 text-white"
                        : "bg-sage-100 text-ink-700 hover:bg-sage-200 dark:bg-ink-800 dark:text-sage-200"
                    }`}
                  >
                    {st || "all"}
                  </button>
                ))}
              </div>
            </div>

            <Link
              to="/sell"
              className="rounded-xl bg-accent-600 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-accent-700"
            >
              + Create Product as Admin
            </Link>
          </div>

          {listingsLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-24 animate-pulse rounded-2xl bg-sage-100 dark:bg-ink-800"
                />
              ))}
            </div>
          ) : safeListings.length === 0 ? (
            <div className="rounded-2xl border border-sage-200 bg-white p-8 text-center text-xs text-ink-500 dark:border-ink-700 dark:bg-ink-800">
              No listings found.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {safeListings.map((l: ListingDetail) => {
                const cover = l.cover_image || (l.images && l.images[0]?.image);
                return (
                  <div
                    key={l.id}
                    className="overflow-hidden rounded-2xl border border-sage-200 bg-white p-4 shadow-xs transition hover:shadow-md dark:border-ink-700 dark:bg-ink-800"
                  >
                    <div className="flex gap-3">
                      {cover ? (
                        <img
                          src={cover}
                          alt={l.title}
                          className="h-20 w-20 shrink-0 rounded-xl object-cover"
                        />
                      ) : (
                        <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-xl bg-sage-100 text-[10px] font-bold text-ink-400 dark:bg-ink-800">
                          No Photo
                        </div>
                      )}
                      <div className="flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="rounded-full bg-primary-100 px-2 py-0.5 text-[10px] font-bold text-primary-800 dark:bg-primary-950 dark:text-primary-300">
                            {l.category.name}
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                              l.status === "active"
                                ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                                : l.status === "sold"
                                ? "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300"
                                : "bg-sage-100 text-sage-800 dark:bg-ink-800 dark:text-sage-300"
                            }`}
                          >
                            {l.status}
                          </span>
                        </div>
                        <h3 className="mt-1 font-bold text-ink-900 line-clamp-1 dark:text-background">
                          {l.title}
                        </h3>
                        <div className="mt-1 flex items-baseline gap-2">
                          <span className="text-sm font-black text-primary-600 dark:text-primary-300">
                            {formatPaise(l.price)}
                          </span>
                          <span className="text-[10px] text-ink-500">
                            Seller: {l.seller.full_name}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="mt-3 flex items-center justify-between border-t border-sage-100 pt-2.5 dark:border-ink-800">
                      <Link
                        to={`/listing/${l.id}`}
                        className="text-[11px] font-bold text-primary-600 hover:underline dark:text-primary-300"
                      >
                        View Product →
                      </Link>
                      <div className="flex items-center gap-1.5">
                        {l.status === "active" && (
                          <button
                            type="button"
                            onClick={() => {
                              if (confirm(`Remove listing "${l.title}"?`)) {
                                removeListing.mutate(l.id, {
                                  onSuccess: () => refetchListings(),
                                });
                              }
                            }}
                            className="rounded-lg border border-red-300 bg-red-50 px-2.5 py-1 text-[10px] font-bold text-red-700 hover:bg-red-100 dark:bg-red-950 dark:text-red-200"
                          >
                            Delist
                          </button>
                        )}
                        {l.status === "removed" && (
                          <button
                            type="button"
                            onClick={() => {
                              updateListingStatus.mutate(
                                { listingId: l.id, status: "active" as ListingStatus },
                                { onSuccess: () => refetchListings() }
                              );
                            }}
                            className="rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-[10px] font-bold text-emerald-700 hover:bg-emerald-100"
                          >
                            Restore Active
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: ORDERS & ESCROW MANAGEMENT */}
      {activeTab === "orders" && (
        <div className="space-y-4">
          {/* Metrics bar */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-2xl border border-sage-200 bg-white p-4 shadow-xs dark:border-ink-700 dark:bg-ink-800">
              <span className="text-[11px] font-semibold text-ink-500">Total Orders</span>
              <p className="mt-1 font-display text-2xl font-black text-ink-900 dark:text-background">
                {safeOrders.length}
              </p>
            </div>
            <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-4 shadow-xs dark:border-ink-700 dark:bg-ink-800">
              <span className="text-[11px] font-semibold text-amber-800 dark:text-amber-300">
                Ongoing Escrow Held
              </span>
              <p className="mt-1 font-display text-2xl font-black text-amber-900 dark:text-amber-200">
                {safeOrders.filter((o) => o.status === "paid" || o.status === "created").length}
              </p>
            </div>
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4 shadow-xs dark:border-ink-700 dark:bg-ink-800">
              <span className="text-[11px] font-semibold text-emerald-800 dark:text-emerald-300">
                Completed Handovers
              </span>
              <p className="mt-1 font-display text-2xl font-black text-emerald-900 dark:text-emerald-200">
                {safeOrders.filter((o) => o.status === "completed" || o.status === "payout_released").length}
              </p>
            </div>
            <div className="rounded-2xl border border-primary-200 bg-primary-50/60 p-4 shadow-xs dark:border-ink-700 dark:bg-ink-800">
              <span className="text-[11px] font-semibold text-primary-800 dark:text-primary-300">
                Campus Commission (5%)
              </span>
              <p className="mt-1 font-display text-xl font-black text-primary-900 dark:text-primary-200">
                {formatPaise(safeOrders.reduce((acc, o) => acc + (o.commission_amount || 0), 0))}
              </p>
            </div>
          </div>

          {/* Search & Status Filter */}
          <div className="flex flex-col gap-3 rounded-2xl border border-sage-200 bg-white p-4 shadow-xs dark:border-ink-700 dark:bg-ink-800 sm:flex-row sm:items-center sm:justify-between">
            <input
              type="text"
              placeholder="Search orders by item, buyer name/email, seller name/email..."
              value={orderSearch}
              onChange={(e) => setOrderSearch(e.target.value)}
              className="flex-1 rounded-xl border border-sage-300 px-3.5 py-2 text-xs text-ink-900 placeholder:text-ink-400 focus:border-primary-500 focus:outline-none dark:border-ink-700 dark:bg-ink-800 dark:text-background"
            />
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { label: "All Orders", val: "all" },
                { label: "Ongoing Escrows", val: "ongoing" },
                { label: "Completed", val: "completed" },
                { label: "Disputed", val: "disputed" },
              ].map((f) => (
                <button
                  key={f.val}
                  type="button"
                  onClick={() => setOrderStatusFilter(f.val)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                    orderStatusFilter === f.val
                      ? "bg-primary-600 text-white"
                      : "border border-sage-200 bg-sage-50 text-ink-700 hover:bg-sage-100 dark:border-ink-700 dark:bg-ink-800 dark:text-background"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {/* Orders List */}
          {ordersLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-28 animate-pulse rounded-2xl border border-sage-200 bg-sage-100 dark:border-ink-800 dark:bg-ink-800"
                />
              ))}
            </div>
          ) : safeOrders.length === 0 ? (
            <div className="rounded-2xl border border-sage-200 bg-white p-8 text-center text-xs text-ink-500 dark:border-ink-700 dark:bg-ink-800">
              No campus orders match your current filter.
            </div>
          ) : (
            <div className="space-y-3">
              {safeOrders.map((ord) => (
                <div
                  key={ord.id}
                  className="rounded-2xl border border-sage-200 bg-white p-4 shadow-xs transition hover:border-primary-300 dark:border-ink-700 dark:bg-ink-800"
                >
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                    {/* Item overview */}
                    <div className="flex items-center gap-3">
                      {ord.listing?.cover_image ? (
                        <img
                          src={ord.listing.cover_image}
                          alt={ord.listing.title || `Item #${ord.id}`}
                          className="h-14 w-14 rounded-xl object-cover"
                        />
                      ) : (
                        <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-sage-100 text-[10px] font-bold text-sage-600 dark:bg-ink-800 dark:text-sage-400">
                          ITEM #{ord.listing?.id ?? ord.id}
                        </div>
                      )}
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-display text-sm font-bold text-ink-900 dark:text-background">
                            Order #{ord.id} · {ord.listing?.title || `Item #${ord.id}`}
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                              ord.status === "completed" || ord.status === "payout_released"
                                ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200"
                                : ord.status === "paid"
                                ? "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200"
                                : ord.status === "disputed"
                                ? "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-200"
                                : "bg-sage-100 text-sage-800 dark:bg-ink-800 dark:text-sage-300"
                            }`}
                          >
                            {(ord.status || "created").replace("_", " ")}
                          </span>
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-ink-500">
                          <span>Price: <strong className="text-ink-900 dark:text-background">{formatPaise(ord.amount)}</strong></span>
                          <span>· Fee (5%): {formatPaise(ord.commission_amount)}</span>
                          <span>· Seller Net: <strong className="text-emerald-600">{formatPaise(ord.seller_payout)}</strong></span>
                          <span>· Date: {new Date(ord.created_at).toLocaleDateString()}</span>
                        </div>
                      </div>
                    </div>

                    {/* Parties info (Buyer & Seller) */}
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:gap-6">
                      {/* Buyer */}
                      <div className="rounded-xl bg-sage-50/60 p-2.5 text-xs dark:bg-ink-850">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-sage-600 dark:text-sage-400">
                          Buyer (Student)
                        </span>
                        <div className="mt-0.5 font-bold text-ink-900 dark:text-background">
                          {ord.buyer?.full_name || "Campus Student"}
                        </div>
                        <div className="text-[11px] text-primary-600 dark:text-primary-300 font-mono">
                          {ord.buyer?.email || ""}
                        </div>
                        <div className="text-[10px] text-ink-500">
                          {ord.buyer?.hostel_or_dept || "Campus Resident"} {ord.buyer?.study_year ? `· Yr ${ord.buyer.study_year}` : ""}
                        </div>
                      </div>

                      {/* Seller */}
                      <div className="rounded-xl bg-sage-50/60 p-2.5 text-xs dark:bg-ink-850">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-sage-600 dark:text-sage-400">
                          Seller (Student)
                        </span>
                        <div className="mt-0.5 font-bold text-ink-900 dark:text-background">
                          {ord.seller?.full_name || "Campus Student"}
                        </div>
                        <div className="text-[11px] text-primary-600 dark:text-primary-300 font-mono">
                          {ord.seller?.email || ""}
                        </div>
                        <div className="text-[10px] text-ink-500">
                          {ord.seller?.hostel_or_dept || "Campus Resident"} {ord.seller?.study_year ? `· Yr ${ord.seller.study_year}` : ""}
                        </div>
                      </div>
                    </div>

                    {/* Action link */}
                    <div className="flex items-center gap-2">
                      <Link
                        to={`/orders/${ord.id}`}
                        className="rounded-xl bg-primary-600 px-3.5 py-1.5 text-xs font-bold text-white transition hover:bg-primary-700"
                      >
                        Inspect Timeline ↗
                      </Link>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: MODERATION & SAFETY MANAGEMENT */}
      {activeTab === "moderation" && (
        <div className="space-y-4">
          {/* Educational notice on moderation */}
          <div className="rounded-2xl border border-primary-200 bg-primary-50/50 p-4 dark:border-ink-700 dark:bg-ink-800">
            <div className="flex items-start gap-3">
              <span className="text-xl">🛡</span>
              <div>
                <h3 className="font-display text-sm font-bold text-primary-900 dark:text-primary-200">
                  Campus Marketplace Moderation System
                </h3>
                <p className="mt-1 text-xs text-ink-700 dark:text-sage-300">
                  <strong>What is this for?</strong> College safety and compliance monitoring. Used to protect verified campus students from fraud, prohibited items (weapons, alcohol, pirated exams), and off-platform harassment. When a student reports an item via &quot;Report this Listing&quot;, it surfaces here so administrators can delist listings or suspend accounts in 1 click.
                </p>
              </div>
            </div>
          </div>

          {/* Reports queue */}
          {reportsLoading ? (
            <div className="space-y-3">
              {[1, 2].map((i) => (
                <div
                  key={i}
                  className="h-28 animate-pulse rounded-2xl border border-sage-200 bg-sage-100 dark:border-ink-800 dark:bg-ink-800"
                />
              ))}
            </div>
          ) : safeReports.length === 0 ? (
            <div className="rounded-2xl border border-sage-200 bg-white p-8 text-center text-xs text-ink-500 dark:border-ink-700 dark:bg-ink-800">
              No reports filed yet. The campus marketplace feed is completely safe.
            </div>
          ) : (
            <div className="space-y-3">
              {safeReports.map((rep) => (
                <div
                  key={rep.id}
                  className="rounded-2xl border border-sage-200 bg-white p-4 shadow-xs dark:border-ink-700 dark:bg-ink-800"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                            rep.status === "open"
                              ? "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-200"
                              : rep.status === "resolved"
                              ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200"
                              : "bg-sage-100 text-sage-800 dark:bg-ink-800 dark:text-sage-300"
                          }`}
                        >
                          {rep.status}
                        </span>
                        <span className="text-xs font-semibold text-ink-700 dark:text-background-200">
                          Report #{rep.id} · Target: {rep.target_type.toUpperCase()} #{rep.target_id}
                        </span>
                        <span className="text-xs text-ink-400">
                          · {new Date(rep.created_at).toLocaleDateString()}
                        </span>
                      </div>

                      {/* Reported Target Details */}
                      {rep.target_info?.title && (
                        <div className="mt-2 rounded-xl bg-sage-50 p-2.5 text-xs dark:bg-ink-850">
                          <span className="font-semibold text-ink-900 dark:text-background">
                            Reported Item: {rep.target_info.title}
                          </span>
                          {rep.target_info.price && (
                            <span className="ml-2 text-ink-600 dark:text-sage-300">
                              ({formatPaise(rep.target_info.price)})
                            </span>
                          )}
                          {rep.target_info.seller_name && (
                            <span className="ml-2 text-ink-500">
                              · Seller: {rep.target_info.seller_name}
                            </span>
                          )}
                        </div>
                      )}

                      <h4 className="mt-2 text-xs font-bold text-ink-900 dark:text-background">
                        Reason: {rep.reason}
                      </h4>
                      {rep.details && (
                        <p className="mt-0.5 text-xs text-ink-600 dark:text-background-300">
                          Student note: &quot;{rep.details}&quot;
                        </p>
                      )}

                      {rep.resolution_note && (
                        <div className="mt-2 rounded-xl bg-emerald-50 p-2 text-xs text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200">
                          <strong>Admin action:</strong> {rep.resolution_note}
                        </div>
                      )}
                    </div>

                    {rep.status === "open" && (
                      <div className="flex flex-wrap gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedReportForAction(rep);
                            setModerationNote("Delisted violating product from campus marketplace.");
                          }}
                          className="rounded-xl bg-red-600 px-3 py-1.5 text-xs font-bold text-white shadow-xs hover:bg-red-700"
                        >
                          🚫 Delist Item
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedReportForAction(rep);
                            setModerationNote("Student account suspended for policy violation.");
                          }}
                          className="rounded-xl border border-red-300 bg-red-50 px-3 py-1.5 text-xs font-bold text-red-700 hover:bg-red-100 dark:border-red-800 dark:bg-red-950 dark:text-red-200"
                        >
                          ⚠️ Suspend User
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedReportForAction(rep);
                            setModerationNote("Reviewed and verified harmless.");
                          }}
                          className="rounded-xl border border-sage-300 px-3 py-1.5 text-xs font-bold text-ink-700 hover:bg-sage-100 dark:border-ink-700 dark:text-background"
                        >
                          ✓ Dismiss
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Resolution modal */}
          {selectedReportForAction && (
            <div
              role="dialog"
              aria-modal="true"
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
            >
              <div className="w-full max-w-md rounded-2xl border border-sage-200 bg-white p-6 shadow-2xl dark:border-ink-700 dark:bg-ink-800">
                <h3 className="font-display text-base font-bold text-ink-900 dark:text-background">
                  Confirm Moderation Action #{selectedReportForAction.id}
                </h3>
                <p className="mt-1 text-xs text-ink-600 dark:text-background-300">
                  Target: {selectedReportForAction.target_type.toUpperCase()} #{selectedReportForAction.target_id} · Reason: {selectedReportForAction.reason}
                </p>

                <div className="mt-4 space-y-2">
                  <label className="text-xs font-semibold text-ink-700 dark:text-background-200">
                    Resolution Note / Audit Log
                  </label>
                  <textarea
                    rows={3}
                    value={moderationNote}
                    onChange={(e) => setModerationNote(e.target.value)}
                    className="w-full rounded-xl border border-sage-300 p-2.5 text-xs text-ink-900 focus:border-primary-500 focus:outline-none dark:border-ink-700 dark:bg-ink-800 dark:text-background"
                  />
                </div>

                <div className="mt-5 flex gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedReportForAction(null)}
                    className="flex-1 rounded-xl border border-sage-300 py-2 text-xs font-semibold text-ink-700 hover:bg-sage-100 dark:border-ink-700 dark:text-background"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={updateReport.isPending}
                    onClick={() => {
                      updateReport.mutate(
                        {
                          status: "resolved",
                          resolutionNote: moderationNote,
                          action: moderationNote.includes("Delisted")
                            ? "delist_listing"
                            : moderationNote.includes("suspended")
                            ? "suspend_user"
                            : "none",
                        },
                        {
                          onSuccess: () => {
                            setSelectedReportForAction(null);
                            setModerationNote("");
                            refetchReports();
                            refetchListings();
                            refetchUsers();
                          },
                        }
                      );
                    }}
                    className="flex-2 rounded-xl bg-primary-600 py-2 text-xs font-bold text-white hover:bg-primary-700 disabled:opacity-50"
                  >
                    {updateReport.isPending ? "Applying..." : "Execute Action"}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 5: DJANGO ADMIN & AUDIT */}
      {activeTab === "django" && (
        <div className="rounded-2xl border border-sage-200 bg-white p-6 shadow-xs dark:border-ink-700 dark:bg-ink-800">
          <h2 className="font-display text-lg font-bold text-ink-900 dark:text-background">
            Django Administration & Database Access
          </h2>
          <p className="mt-1 text-xs text-ink-600 dark:text-background-300">
            Access the full Django Admin backend for deep database queries, direct table exports,
            and superuser permissions.
          </p>

          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[
              { title: "User & Student Accounts", url: "http://localhost:8000/admin/accounts/user/" },
              { title: "Colleges & Campus Domains", url: "http://localhost:8000/admin/colleges/college/" },
              { title: "Campus Listings & Photos", url: "http://localhost:8000/admin/listings/listing/" },
              { title: "Escrow Orders & Payments", url: "http://localhost:8000/admin/orders/order/" },
              { title: "Campus Reports & Blocks", url: "http://localhost:8000/admin/moderation/report/" },
              { title: "Sponsors & Boost Ads", url: "http://localhost:8000/admin/ads/sponsor/" },
            ].map((d) => (
              <a
                key={d.title}
                href={d.url}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex flex-col justify-between rounded-xl border border-sage-200 bg-sage-50/50 p-4 transition hover:border-primary-500 hover:bg-white dark:border-ink-800 dark:bg-ink-850 dark:hover:bg-ink-800"
              >
                <div>
                  <h4 className="text-xs font-bold text-ink-900 group-hover:text-primary-600 dark:text-background">
                    {d.title}
                  </h4>
                  <p className="mt-1 text-[11px] text-ink-500">
                    Open in Django Admin table view
                  </p>
                </div>
                <span className="mt-3 text-right text-[11px] font-bold text-primary-600">
                  Open ↗
                </span>
              </a>
            ))}
          </div>
        </div>
      )}

      {/* Add User Modal */}
      {showAddUserModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-md rounded-2xl border border-sage-200 bg-white p-6 shadow-2xl dark:border-ink-700 dark:bg-ink-800">
            <div className="flex items-center justify-between border-b border-sage-100 pb-3 dark:border-ink-800">
              <h3 className="font-display text-base font-bold text-ink-900 dark:text-background">
                Add New Campus Account
              </h3>
              <button
                type="button"
                onClick={() => setShowAddUserModal(false)}
                className="rounded-lg p-1 text-ink-500 hover:bg-sage-100"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateUserSubmit} className="mt-4 space-y-3">
              <div>
                <label className="text-xs font-semibold text-ink-700 dark:text-background-200">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Rahul Sharma"
                  value={newFullName}
                  onChange={(e) => setNewFullName(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-sage-300 px-3 py-2 text-xs text-ink-900 focus:border-primary-500 focus:outline-none dark:border-ink-700 dark:bg-ink-800 dark:text-background"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-ink-700 dark:text-background-200">
                  College Email (@imsec.ac.in)
                </label>
                <input
                  type="email"
                  required
                  placeholder="e.g. rsharma@imsec.ac.in"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-sage-300 px-3 py-2 text-xs text-ink-900 focus:border-primary-500 focus:outline-none dark:border-ink-700 dark:bg-ink-800 dark:text-background"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-ink-700 dark:text-background-200">
                  Password
                </label>
                <input
                  type="password"
                  required
                  placeholder="Min 8 characters"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-sage-300 px-3 py-2 text-xs text-ink-900 focus:border-primary-500 focus:outline-none dark:border-ink-700 dark:bg-ink-800 dark:text-background"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-ink-700 dark:text-background-200">
                    Role
                  </label>
                  <select
                    value={newRole}
                    onChange={(e) => setNewRole(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-sage-300 bg-white px-3 py-2 text-xs text-ink-900 dark:border-ink-700 dark:bg-ink-800 dark:text-background"
                  >
                    <option value="student">Student</option>
                    <option value="moderator">Campus Moderator</option>
                    <option value="admin">Administrator</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-ink-700 dark:text-background-200">
                    Study Year
                  </label>
                  <select
                    value={newStudyYear || ""}
                    onChange={(e) => setNewStudyYear(Number(e.target.value) || undefined)}
                    className="mt-1 w-full rounded-xl border border-sage-300 bg-white px-3 py-2 text-xs text-ink-900 dark:border-ink-700 dark:bg-ink-800 dark:text-background"
                  >
                    <option value="">N/A</option>
                    <option value="1">Year 1</option>
                    <option value="2">Year 2</option>
                    <option value="3">Year 3</option>
                    <option value="4">Year 4</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-ink-700 dark:text-background-200">
                  Department / Hostel
                </label>
                <input
                  type="text"
                  placeholder="e.g. CSE Dept / Hostel B"
                  value={newHostel}
                  onChange={(e) => setNewHostel(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-sage-300 px-3 py-2 text-xs text-ink-900 focus:border-primary-500 focus:outline-none dark:border-ink-700 dark:bg-ink-800 dark:text-background"
                />
              </div>

              <div className="flex gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setShowAddUserModal(false)}
                  className="flex-1 rounded-xl border border-sage-300 py-2.5 text-xs font-semibold text-ink-700 hover:bg-sage-100 dark:border-ink-700 dark:text-background"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createUser.isPending}
                  className="flex-2 rounded-xl bg-primary-600 py-2.5 text-xs font-bold text-white hover:bg-primary-700 disabled:opacity-50"
                >
                  {createUser.isPending ? "Creating..." : "Create Account"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
