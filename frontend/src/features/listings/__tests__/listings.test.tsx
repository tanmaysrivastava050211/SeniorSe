import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "../../../lib/api";
import { Browse } from "../../../pages/Browse";
import { CreateListing } from "../../../pages/CreateListing";
import { ListingDetail } from "../../../pages/ListingDetail";
import { useAuthStore } from "../../../store/authStore";

vi.mock("../../../lib/api", () => ({
  api: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  },
}));

const sampleCategory = {
  id: 1,
  name: "Electronics & Gadgets",
  slug: "electronics",
  icon: "laptop",
  parent: null,
  depreciation_rate: "0.22",
};

const sampleListing = {
  id: 101,
  title: "Casio FX-991CW Scientific Calculator",
  description: "Used for 1 semester, clean display and solar backup.",
  price: 85000, // ₹850
  original_price: 140000, // ₹1,400
  condition: "like_new" as const,
  age_months: 4,
  status: "active" as const,
  is_negotiable: false,
  is_boosted: true,
  views_count: 14,
  category: sampleCategory,
  seller: {
    id: 2,
    full_name: "Aarav Verma",
    hostel_or_dept: "CSE Dept",
    study_year: 3,
    avatar: null,
    trust_score: "4.9",
  },
  cover_image: null,
  images: [],
  is_wishlisted: false,
  ai_suggested_price: null,
  boost_expires_at: null,
  sold_at: null,
  created_at: "2026-10-05T10:00:00Z",
  updated_at: "2026-10-05T10:00:00Z",
};

function renderWithProviders(ui: React.ReactNode, initialRoute = "/browse") {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[initialRoute]}>{ui}</MemoryRouter>
    </QueryClientProvider>
  );
}

describe("Phase 2 Listings Frontend", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useAuthStore.setState({
      user: {
        id: 1,
        full_name: "Priya Sharma",
        college: {
          id: 1,
          name: "IMS Engineering College",
          slug: "imsec",
          email_domain: "imsec.ac.in",
          city: "Ghaziabad",
          state: "Uttar Pradesh",
        },
        hostel_or_dept: "IT Dept",
        study_year: 2,
        avatar: null,
        is_email_verified: true,
        role: "student",
        trust_score: "5.0",
      },
      accessToken: "mock-token",
      isInitialized: true,
    });
  });

  it("renders Browse page with campus listing card, formatted paise price, and no seller email", async () => {
    vi.mocked(api.get).mockImplementation(async (url: string) => {
      if (url === "/categories/") return { data: [sampleCategory] };
      if (url === "/listings/") {
        return {
          data: {
            count: 1,
            next: null,
            previous: null,
            results: [sampleListing],
          },
        };
      }
      return { data: {} };
    });

    renderWithProviders(<Browse />);

    await waitFor(() => {
      expect(
        screen.getByText("Casio FX-991CW Scientific Calculator")
      ).toBeInTheDocument();
    });

    expect(screen.getByText("₹850")).toBeInTheDocument();
    // Seller name and year are removed from product cards per privacy & marketplace rules
    expect(screen.queryByText("Aarav Verma")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Buy Now/i })).toBeInTheDocument();
    expect(screen.queryByText(/imsec\.ac\.in.*@/i)).not.toBeInTheDocument();
  });

  it("renders ListingDetail with direct Buy Now button and zero buyer-seller chat buttons", async () => {
    vi.mocked(api.get).mockResolvedValue({ data: sampleListing });

    renderWithProviders(
      <Routes>
        <Route path="/listings/:id" element={<ListingDetail />} />
      </Routes>,
      "/listings/101"
    );

    await waitFor(() => {
      expect(
        screen.getByRole("heading", {
          name: "Casio FX-991CW Scientific Calculator",
        })
      ).toBeInTheDocument();
    });

    expect(
      screen.getByRole("button", { name: /Buy Now · ₹850/i })
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /chat|message|contact seller/i })
    ).not.toBeInTheDocument();
  });

  it("validates CreateListing wizard step 1 before advancing", async () => {
    vi.mocked(api.get).mockResolvedValue({ data: [sampleCategory] });

    renderWithProviders(<CreateListing />, "/sell");

    const nextBtn = screen.getByRole("button", {
      name: /Next: Condition & Price/i,
    });
    fireEvent.click(nextBtn);

    await waitFor(() => {
      expect(
        screen.getByText(/Please select a product category/i)
      ).toBeInTheDocument();
    });
  });
});
