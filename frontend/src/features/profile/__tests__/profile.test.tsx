import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Profile } from "@/pages/Profile";
import { useAuthStore } from "@/store/authStore";

vi.mock("@/lib/api", () => ({
  api: {
    get: vi.fn().mockResolvedValue({ data: [] }),
    patch: vi.fn(),
  },
  extractApiError: (_err: unknown, fallback = "Error") => ({ detail: fallback }),
}));

function LocationDisplay() {
  const loc = useLocation();
  return <div data-testid="current-path">{loc.pathname}</div>;
}

function renderProfile(initialRoute: string) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[initialRoute]}>
        <LocationDisplay />
        <Routes>
          <Route path="/profile" element={<Profile />} />
          <Route path="/profile/:id" element={<Profile />} />
          <Route path="/login" element={<div>Login Page</div>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  );
}

describe("Profile page", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useAuthStore.setState({
      accessToken: "token",
      isInitialized: true,
      user: {
        id: 1,
        full_name: "Aarav Sharma",
        college: {
          id: 1,
          name: "IMS Engineering College",
          slug: "imsec",
          email_domain: "imsec.ac.in",
          city: "Ghaziabad",
          state: "UP",
        },
        hostel_or_dept: "",
        study_year: null,
        avatar: null,
        is_email_verified: true,
        role: "student",
        trust_score: "5.00",
      },
    });
  });

  it("redirects /profile/2 back to own profile /profile/1 when logged in as user 1", () => {
    renderProfile("/profile/2");

    expect(screen.getByTestId("current-path")).toHaveTextContent("/profile/1");
    expect(screen.getByRole("heading", { name: "Aarav Sharma" })).toBeInTheDocument();
    expect(screen.queryByText(/Campus Student #2/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Hard Rule #2/i)).not.toBeInTheDocument();
  });

  it("shows profile completion percentage, checklist, quick account links, and opens edit form", () => {
    renderProfile("/profile/1");

    // 2 of 5 completed (Full Name + Verified College Email) = 40%
    expect(screen.getByTestId("profile-completion-pct")).toHaveTextContent("40%");
    expect(screen.getByRole("progressbar", { name: /profile completion/i })).toHaveAttribute(
      "aria-valuenow",
      "40"
    );

    expect(screen.getByRole("link", { name: /Your Orders/i })).toHaveAttribute("href", "/orders");
    expect(screen.getByRole("link", { name: /Wishlist/i })).toHaveAttribute("href", "/wishlist");
    expect(screen.getByRole("link", { name: /My Listings/i })).toHaveAttribute(
      "href",
      "/my-listings"
    );
    expect(screen.getByRole("link", { name: /Sell an Item/i })).toHaveAttribute("href", "/sell");
    expect(screen.getByRole("link", { name: /Account Settings/i })).toHaveAttribute(
      "href",
      "/settings"
    );
    expect(screen.getByRole("link", { name: /Help & Safety/i })).toHaveAttribute("href", "/help");

    fireEvent.click(screen.getByRole("button", { name: /Complete Your Profile/i }));
    expect(screen.getByRole("heading", { name: /Update Your Profile Details/i })).toBeInTheDocument();
  });

  it("opens Delete Account confirmation modal and validates confirmation input", () => {
    renderProfile("/profile/1");

    fireEvent.click(screen.getByRole("button", { name: /^Delete Account$/i }));
    expect(screen.getByRole("dialog", { name: /Delete Your Account/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Confirm Delete Account/i }));
    expect(screen.getByRole("alert")).toHaveTextContent(/type "DELETE"/i);
  });
});
