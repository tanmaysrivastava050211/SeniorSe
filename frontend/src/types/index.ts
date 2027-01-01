/**
 * Shared TypeScript types for SeniorSe.
 * Hard Rule #2: Never include email or phone number on public user interfaces.
 */

export type UserRole = "student" | "moderator" | "admin";

export interface College {
  id: number;
  name: string;
  slug: string;
  email_domain: string;
  city: string;
  state: string;
}

export interface UserProfile {
  id: number;
  full_name: string;
  college: College | null;
  hostel_or_dept: string;
  study_year: number | null;
  avatar: string | null;
  is_email_verified: boolean;
  role: UserRole;
  trust_score: string;
}

export interface AdminUserRecord {
  id: number;
  unique_id: string | null;
  email: string;
  mobile_number: string | null;
  full_name: string;
  college: College | null;
  hostel_or_dept: string;
  study_year: number | null;
  avatar: string | null;
  role: UserRole;
  is_active: boolean;
  is_banned: boolean;
  is_email_verified: boolean;
  trust_score: string;
  created_at: string;
}

export interface SellerSummary {
  id: number;
  full_name: string;
  hostel_or_dept: string;
  study_year: number | null;
  avatar: string | null;
  trust_score: string;
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  icon: string;
  parent: number | null;
  depreciation_rate: string;
}

export type ListingCondition = "like_new" | "good" | "fair" | "needs_repair";

export type ListingStatus =
  | "draft"
  | "active"
  | "reserved"
  | "sold"
  | "removed";

export interface ListingImage {
  id: number;
  image: string;
  position: number;
  is_cover: boolean;
  created_at: string;
}

export interface ListingCard {
  id: number;
  title: string;
  price: number;
  original_price: number | null;
  condition: ListingCondition;
  age_months: number;
  status: ListingStatus;
  is_negotiable: boolean;
  is_boosted: boolean;
  views_count: number;
  category: Category;
  seller: SellerSummary;
  cover_image: string | null;
  images: ListingImage[];
  is_wishlisted: boolean;
  created_at: string;
}

export interface ListingDetail extends ListingCard {
  description: string;
  ai_suggested_price: number | null;
  boost_expires_at: string | null;
  sold_at: string | null;
  updated_at: string;
}

export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export interface ListingFilters {
  category?: string;
  min_price?: number;
  max_price?: number;
  condition?: ListingCondition | "";
  search?: string;
  ordering?: "-created_at" | "created_at" | "price" | "-price";
  page?: number;
}

export interface ListingWritePayload {
  category_id: number;
  title: string;
  description: string;
  price: number;
  original_price?: number | null;
  condition: ListingCondition;
  age_months: number;
  status: "draft" | "active";
  is_negotiable: boolean;
}

export type OrderStatus =
  | "created"
  | "paid"
  | "completed"
  | "payout_released"
  | "disputed"
  | "refunded"
  | "cancelled";

export interface Order {
  id: number;
  listing: ListingCard;
  buyer: UserProfile;
  seller: UserProfile;
  amount: number;
  commission_amount: number;
  seller_payout: number;
  status: OrderStatus;
  handover_code: string | null;
  handover_code_attempts: number;
  paid_at: string | null;
  handed_over_at: string | null;
  completed_at: string | null;
  cancelled_at: string | null;
  dispute_reason: string | null;
  demo_payment_id: string;
  created_at: string;
  updated_at: string;
}

export interface Review {
  id: number;
  order_id: number;
  reviewer: UserProfile;
  reviewee: UserProfile;
  rating: number;
  comment: string;
  created_at: string;
}

export interface ReportTargetInfo {
  title?: string;
  price?: number;
  status?: string;
  cover_image?: string | null;
  seller_id?: number;
  seller_name?: string;
  full_name?: string;
  email?: string;
  role?: string;
  is_active?: boolean;
  is_banned?: boolean;
}

export interface Report {
  id: number;
  reporter: UserProfile;
  target_type: "listing" | "user";
  target_id: number;
  target_info?: ReportTargetInfo;
  reason: string;
  details: string;
  status: "open" | "reviewing" | "resolved" | "dismissed";
  resolved_by: UserProfile | null;
  resolution_note: string;
  created_at: string;
}

export interface AdminOrderParty {
  id: number;
  unique_id: string | null;
  full_name: string;
  email: string;
  mobile_number: string | null;
  hostel_or_dept: string;
  study_year: number | null;
  trust_score: number | string;
}

export interface AdminOrderRecord {
  id: number;
  status: OrderStatus;
  amount: number;
  commission_amount: number;
  seller_payout: number;
  buyer: AdminOrderParty;
  seller: AdminOrderParty;
  listing: {
    id: number;
    title: string;
    price: number;
    cover_image: string | null;
  };
  created_at: string;
  paid_at: string | null;
  handed_over_at: string | null;
  completed_at: string | null;
  dispute_reason: string | null;
}

export interface Notification {
  id: number;
  type: string;
  title: string;
  body: string;
  link: string;
  is_read: boolean;
  created_at: string;
}

export interface Sponsor {
  id: number;
  name: string;
  banner_image: string;
  link_url: string;
  placement: "home_top" | "browse_inline";
  college: College | null;
  is_active: boolean;
}

export interface PriceSuggestion {
  suggested: number;
  low: number;
  high: number;
  explanation: string;
  depreciation_rate: string;
}
