import { render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it } from "vitest";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { PageShell } from "@/components/layout/PageShell";
import { formatPaise, rupeesToPaise } from "@/lib/money";
import { useAuthStore } from "@/store/authStore";

function renderWithProviders(ui: React.ReactElement) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>{ui}</MemoryRouter>
    </QueryClientProvider>
  );
}

describe("PageShell layout", () => {
  beforeEach(() => {
    useAuthStore.setState({ user: null, accessToken: null, isInitialized: true });
  });

  it("hides main app navigation links and mobile tab bar when logged out", () => {
    renderWithProviders(
      <PageShell>
        <h1>Login Page</h1>
      </PageShell>
    );

    const header = screen.getByRole("banner");
    expect(within(header).getByText("SeniorSe")).toBeInTheDocument();
    expect(within(header).getByRole("img", { name: /SeniorSe Logo/i })).toHaveAttribute(
      "src",
      "/logo.png"
    );
    expect(within(header).getByText("Verified Campus Only")).toBeInTheDocument();
    expect(within(header).queryByText(/Browse Store/i)).not.toBeInTheDocument();
    expect(within(header).queryByText(/Sell Item/i)).not.toBeInTheDocument();
    expect(within(header).queryByText(/Wishlist/i)).not.toBeInTheDocument();
    expect(within(header).queryByText(/Orders/i)).not.toBeInTheDocument();
    expect(
      screen.queryByRole("navigation", { name: /mobile bottom navigation/i })
    ).not.toBeInTheDocument();
    expect(screen.getByRole("contentinfo", { name: /Site Footer/i })).toBeInTheDocument();
    expect(screen.getByText("Login Page")).toBeInTheDocument();
  });

  it("renders Navbar links, BottomTabBar, and shared 4-column Footer when logged in", () => {
    useAuthStore.setState({
      user: {
        id: 1,
        full_name: "Test Student",
        college: null,
        hostel_or_dept: "CSE",
        study_year: 3,
        avatar: null,
        is_email_verified: true,
        role: "student",
        trust_score: "5.0",
      },
      accessToken: "token",
      isInitialized: true,
    });

    renderWithProviders(
      <PageShell>
        <h1>Test Campus Page</h1>
      </PageShell>
    );

    const header = screen.getByRole("banner");
    expect(within(header).getByText("SeniorSe")).toBeInTheDocument();
    expect(within(header).getByText(/Browse Store/i)).toBeInTheDocument();
    expect(within(header).getByText(/Sell Item/i)).toBeInTheDocument();
    expect(within(header).getByText(/Wishlist/i)).toBeInTheDocument();
    expect(within(header).getByText(/Orders/i)).toBeInTheDocument();
    expect(
      screen.getByRole("navigation", { name: /mobile bottom navigation/i })
    ).toBeInTheDocument();
    expect(screen.getByRole("contentinfo", { name: /Site Footer/i })).toBeInTheDocument();
    expect(screen.getByText("Test Campus Page")).toBeInTheDocument();
  });
});

describe("money utilities", () => {
  it("formats integer paise into Indian Rupees string", () => {
    expect(formatPaise(0)).toBe("₹0");
    expect(formatPaise(150000)).toBe("₹1,500");
    expect(formatPaise(3900)).toBe("₹39");
    expect(formatPaise(19950)).toBe("₹199.50");
  });

  it("converts rupees to integer paise and rejects invalid values", () => {
    expect(rupeesToPaise(1500)).toBe(150000);
    expect(() => formatPaise(-100)).toThrow();
    expect(() => formatPaise(19.5)).toThrow();
  });
});
