import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { describe, expect, it, beforeEach } from "vitest";
import { Login } from "@/pages/Login";
import { Register } from "@/pages/Register";
import { VerifyOtp } from "@/pages/VerifyOtp";
import { ProtectedRoute } from "@/components/common/ProtectedRoute";
import { useAuthStore } from "@/store/authStore";

function renderWithProviders(ui: React.ReactNode, initialEntries = ["/"]) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={initialEntries}>{ui}</MemoryRouter>
    </QueryClientProvider>
  );
}

describe("Phase 1 Auth frontend pages & ProtectedRoute", () => {
  beforeEach(() => {
    useAuthStore.setState({
      accessToken: null,
      user: null,
      pendingVerificationEmail: null,
      isInitialized: true,
    });
  });

  it("validates Login form fields with Zod and displays field errors", async () => {
    renderWithProviders(<Login />);

    fireEvent.click(
      screen.getByRole("button", { name: /log in to campus store/i })
    );

    await waitFor(() => {
      expect(
        screen.getByText(/college email is required/i)
      ).toBeInTheDocument();
      expect(screen.getByText(/password is required/i)).toBeInTheDocument();
      expect(
        screen.getByText(/accept the privacy policy/i)
      ).toBeInTheDocument();
      expect(
        screen.getByText(/accept the terms & conditions/i)
      ).toBeInTheDocument();
    });

    expect(screen.getByRole("link", { name: /privacy policy/i })).toHaveAttribute(
      "href",
      "/privacy-policy"
    );
    expect(screen.getByRole("link", { name: /terms & conditions/i })).toHaveAttribute(
      "href",
      "/terms"
    );
  });

  it("renders Register page with mobile, college select, confirm password, legal links, and request college modal", async () => {
    renderWithProviders(<Register />);

    expect(screen.getByLabelText(/select your college/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/mobile number/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/re-enter password/i)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /privacy policy/i })).toHaveAttribute(
      "href",
      "/privacy-policy"
    );
    expect(screen.getByRole("link", { name: /terms & conditions/i })).toHaveAttribute(
      "href",
      "/terms"
    );

    // Check mismatch validation
    fireEvent.change(screen.getByLabelText(/^password/i), {
      target: { value: "CampusPass123!" },
    });
    fireEvent.change(screen.getByLabelText(/re-enter password/i), {
      target: { value: "DifferentPass456!" },
    });
    fireEvent.click(
      screen.getByRole("button", { name: /send verification otp/i })
    );

    await waitFor(() => {
      expect(
        screen.getByText(/valid 10-digit indian mobile number/i)
      ).toBeInTheDocument();
      expect(
        screen.getByText(/please choose your college from the list/i)
      ).toBeInTheDocument();
      expect(screen.getByText(/passwords do not match/i)).toBeInTheDocument();
      expect(
        screen.getByText(/accept the privacy policy/i)
      ).toBeInTheDocument();
      expect(
        screen.getByText(/accept the terms & conditions/i)
      ).toBeInTheDocument();
    });

    // Request college link opens modal
    fireEvent.click(
      screen.getByRole("button", { name: /can't find your college\. click here/i })
    );
    expect(
      screen.getByRole("dialog", { name: /request your college/i })
    ).toBeInTheDocument();
  });

  it("switches to Forgot Password OTP recovery flow when 'Forgot password?' is clicked", async () => {
    renderWithProviders(<Login />);

    fireEvent.click(screen.getByRole("button", { name: /forgot password\?/i }));

    expect(
      screen.getByRole("heading", { name: /forgot your password\?/i })
    ).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: /send 6-digit reset otp/i })
    );

    await waitFor(() => {
      expect(
        screen.getByText(/college email is required/i)
      ).toBeInTheDocument();
    });
  });

  it("validates 6-digit OTP format on VerifyOtp page", async () => {
    renderWithProviders(<VerifyOtp />);

    const emailInput = screen.getByLabelText(/college email/i);
    const otpInput = screen.getByLabelText(/6-digit otp code/i);

    fireEvent.change(emailInput, { target: { value: "student@imsec.ac.in" } });
    fireEvent.change(otpInput, { target: { value: "123" } });
    fireEvent.click(
      screen.getByRole("button", { name: /verify & enter marketplace/i })
    );

    await waitFor(() => {
      expect(
        screen.getByText(/enter the 6-digit numeric otp/i)
      ).toBeInTheDocument();
    });
  });

  it("redirects unauthenticated users from ProtectedRoute to /login", async () => {
    renderWithProviders(
      <Routes>
        <Route path="/login" element={<div>Login Destination</div>} />
        <Route
          path="/browse"
          element={
            <ProtectedRoute>
              <div>Protected Browse Content</div>
            </ProtectedRoute>
          }
        />
      </Routes>,
      ["/browse"]
    );

    await waitFor(() => {
      expect(screen.getByText("Login Destination")).toBeInTheDocument();
    });
  });
});
