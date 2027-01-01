import { useEffect } from "react";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ToastContainer } from "@/components/common/ToastContainer";
import { Home } from "@/pages/Home";
import { useAuthStore } from "@/store/authStore";
import { useUIStore } from "@/store/uiStore";

vi.mock("@/components/home/SceneCanvas", () => ({
  SceneCanvas: ({ onLoaded }: { onLoaded?: () => void }) => {
    useEffect(() => {
      onLoaded?.();
    }, [onLoaded]);
    return <div data-testid="mock-scene-canvas" />;
  },
}));

function renderHome() {
  return render(
    <MemoryRouter initialEntries={["/"]}>
      <ToastContainer />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<div>Login Route</div>} />
        <Route path="/register" element={<div>Register Route</div>} />
        <Route path="/marketplace" element={<div>Marketplace Route</div>} />
        <Route path="/help" element={<div>Help Route</div>} />
      </Routes>
    </MemoryRouter>
  );
}

describe("Integrated Animated Home Page", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useUIStore.setState({ isDarkMode: false, toasts: [] });
    useAuthStore.setState({ user: null, accessToken: null, isInitialized: true });
    document.documentElement.classList.remove("dark");
    window.scrollTo = vi.fn();
    Element.prototype.scrollIntoView = vi.fn();
  });

  it("renders navbar, hero, trusted reviews, how it works, about, and footer", () => {
    renderHome();

    expect(screen.getByTestId("mock-scene-canvas")).toBeInTheDocument();
    expect(screen.getByText(/Trusted By Many Institutes And Students/i)).toBeInTheDocument();
    expect(screen.getByText(/For College Ambassador/i)).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /Pre-owned essentials, straight from the seniors/i })
    ).toBeInTheDocument();
    expect(screen.getByRole("contentinfo", { name: /Site Footer/i })).toBeInTheDocument();
  });

  it("navigates to /login when clicking Navbar Login button", () => {
    renderHome();
    const header = screen.getByRole("banner");
    fireEvent.click(within(header).getByRole("button", { name: /^Login$/i }));
    expect(screen.getByText("Login Route")).toBeInTheDocument();
  });

  it("navigates to /marketplace when logged in and clicking Open Store", () => {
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

    renderHome();
    const header = screen.getByRole("banner");
    fireEvent.click(within(header).getByRole("button", { name: /Open Store/i }));
    expect(screen.getByText("Marketplace Route")).toBeInTheDocument();
  });

  it("toggles dark mode from the navbar theme button", () => {
    renderHome();
    const toggleBtn = screen.getByRole("button", { name: /Switch to dark mode/i });
    fireEvent.click(toggleBtn);
    expect(useUIStore.getState().isDarkMode).toBe(true);
    expect(document.documentElement.classList.contains("dark")).toBe(true);
  });

  it("opens Contact Us modal, switches to Student Ambassador form, validates, and prepares application", () => {
    renderHome();
    const header = screen.getByRole("banner");
    fireEvent.click(within(header).getByRole("button", { name: /Contact Us/i }));

    expect(screen.getByRole("dialog", { name: /Contact SeniorSe/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("tab", { name: /Become Student Ambassador/i }));

    fireEvent.click(screen.getByRole("button", { name: /Submit Application/i }));
    expect(screen.getByRole("alert")).toHaveTextContent(/Please fill in/i);

    fireEvent.change(screen.getByLabelText(/Full Name/i), { target: { value: "Rohan Verma" } });
    fireEvent.change(screen.getByLabelText(/College Email ID/i), {
      target: { value: "rohan@imsec.ac.in" },
    });
    fireEvent.change(screen.getByLabelText(/College \/ Institute Name/i), {
      target: { value: "IMS Engineering College" },
    });
    fireEvent.change(screen.getByLabelText(/Course & Year/i), {
      target: { value: "B.Tech CSE, 3rd Year" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Submit Application/i }));

    expect(screen.getByText(/Ready to send your application/i)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Send Application via Email/i })).toHaveAttribute(
      "href",
      expect.stringContaining("mailto:support@seniorse.in")
    );
  });

  it("navigates to /help when clicking Learn more about us", () => {
    renderHome();
    fireEvent.click(screen.getByRole("button", { name: /Learn more about us/i }));
    expect(screen.getByText("Help Route")).toBeInTheDocument();
  });

  it("wires all footer actions: legal modals, social toasts, and route navigation", () => {
    renderHome();
    const footer = screen.getByRole("contentinfo", { name: /Site Footer/i });

    fireEvent.click(within(footer).getByRole("button", { name: /Privacy Policy/i }));
    expect(screen.getByRole("dialog", { name: /Privacy Policy/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Got it/i }));

    fireEvent.click(within(footer).getByRole("button", { name: /Terms of Use/i }));
    expect(screen.getByRole("dialog", { name: /Terms of Use/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Got it/i }));

    fireEvent.click(within(footer).getByRole("button", { name: /Instagram/i }));
    expect(screen.getByText(/SeniorSe on Instagram/i)).toBeInTheDocument();

    fireEvent.click(within(footer).getByRole("button", { name: /College Email Verification/i }));
    expect(screen.getByText("Register Route")).toBeInTheDocument();
  });

  it("wires mobile drawer toggle and menu buttons", () => {
    renderHome();
    const toggle = screen.getByRole("button", { name: /Toggle navigation menu/i });
    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "true");

    const aboutButtons = screen.getAllByRole("button", { name: /^About$/i });
    act(() => {
      fireEvent.click(aboutButtons[aboutButtons.length - 1]);
    });
    expect(Element.prototype.scrollIntoView).toHaveBeenCalled();
  });
});
