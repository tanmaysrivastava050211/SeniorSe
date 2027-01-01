import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ToastContainer } from "../../../components/common/ToastContainer";
import { HeroCollage } from "../../../components/landing/HeroCollage";
import { api } from "../../../lib/api";
import { Landing } from "../../../pages/Landing";
import { useUIStore } from "../../../store/uiStore";

vi.mock("../../../lib/api", () => ({
  api: {
    get: vi.fn(),
    post: vi.fn(),
  },
}));

function renderWithProviders(ui: React.ReactNode) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>{ui}</MemoryRouter>
    </QueryClientProvider>
  );
}

describe("Phase 3 Landing, Hero Framer Motion Collage, Dark Mode & Toasts", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useUIStore.setState({ isDarkMode: false, toasts: [] });
    document.documentElement.classList.remove("dark");
  });

  it("renders Framer Motion hero item collage with all 4 student essentials", () => {
    render(<HeroCollage />);
    expect(screen.getByTestId("hero-framer-collage")).toBeInTheDocument();
    expect(screen.getByText(/Room Air Cooler/i)).toBeInTheDocument();
    expect(screen.getByText(/Laptop & Gadgets/i)).toBeInTheDocument();
    expect(screen.getByText(/Hostel Mattress/i)).toBeInTheDocument();
    expect(screen.getByText(/Notes & Textbooks/i)).toBeInTheDocument();
  });

  it("renders Landing page with SeniorSe branding, Supported Colleges (@imsec.ac.in), How It Works, and Trust & Safety", async () => {
    vi.mocked(api.get).mockResolvedValueOnce({
      data: [
        {
          id: 1,
          name: "IMS Engineering College",
          slug: "imsec",
          email_domain: "imsec.ac.in",
          city: "Ghaziabad",
          state: "Uttar Pradesh",
        },
        {
          id: 2,
          name: "IIT Bombay",
          slug: "iit-bombay",
          email_domain: "iitb.ac.in",
          city: "Mumbai",
          state: "Maharashtra",
        },
      ],
    });

    renderWithProviders(<Landing />);

    await waitFor(() => {
      expect(screen.getByText("IMS Engineering College")).toBeInTheDocument();
    });
    expect(
      screen.getAllByText("@imsec.ac.in").length
    ).toBeGreaterThanOrEqual(1);
    expect(
      screen.getByText(/Supported Colleges & Universities/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/How SeniorSe Works/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/100% Verified College Domains/i)
    ).toBeInTheDocument();
  });

  it("toggles dark mode class on document.documentElement and persists preference", () => {
    expect(document.documentElement.classList.contains("dark")).toBe(false);

    act(() => {
      useUIStore.getState().toggleDarkMode();
    });

    expect(useUIStore.getState().isDarkMode).toBe(true);
    expect(document.documentElement.classList.contains("dark")).toBe(true);

    act(() => {
      useUIStore.getState().toggleDarkMode();
    });

    expect(useUIStore.getState().isDarkMode).toBe(false);
    expect(document.documentElement.classList.contains("dark")).toBe(false);
  });

  it("renders and dismisses toast notifications via ToastContainer", () => {
    render(<ToastContainer />);

    act(() => {
      useUIStore.getState().addToast({
        title: "Listing published to campus!",
        description: "Casio FX-991CW Calculator",
        variant: "success",
      });
    });

    expect(
      screen.getByText("Listing published to campus!")
    ).toBeInTheDocument();
    expect(screen.getByText("Casio FX-991CW Calculator")).toBeInTheDocument();

    const dismissBtn = screen.getByRole("button", {
      name: /Dismiss notification/i,
    });
    fireEvent.click(dismissBtn);

    expect(
      screen.queryByText("Listing published to campus!")
    ).not.toBeInTheDocument();
  });
});
