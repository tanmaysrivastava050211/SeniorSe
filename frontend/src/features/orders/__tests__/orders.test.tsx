import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { HandoverCodeCard } from "@/components/orders/HandoverCodeCard";
import { PayModal } from "@/components/orders/PayModal";
import { HandoverVerifyModal } from "@/components/orders/HandoverVerifyModal";
import { PriceSuggestionCard } from "@/components/ai/PriceSuggestionCard";
import { ChatbotWidget } from "@/components/ai/ChatbotWidget";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { api } from "@/lib/api";

vi.mock("@/lib/api", () => ({
  api: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  },
}));

function renderWithClient(ui: React.ReactElement) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(<QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>);
}

describe("Phases 5, 6, 7 Frontend Component Tests", () => {
  it("renders HandoverCodeCard with QR code and 6-digit confidential code", async () => {
    render(<HandoverCodeCard code="749201" status="paid" />);

    expect(screen.getByText(/Buyer Handover QR & Code/i)).toBeInTheDocument();
    expect(screen.getByText(/Keep Confidential/i)).toBeInTheDocument();
    expect(screen.getByText(/Show Handover QR/i)).toBeInTheDocument();

    const codeTab = screen.getByRole("button", { name: /6-Digit Code/i });
    fireEvent.click(codeTab);

    expect(screen.getByText("749201")).toBeInTheDocument();
  });

  it("renders PayModal with item details and demo escrow payment button", () => {
    renderWithClient(
      <PayModal
        orderId={101}
        listingTitle="Casio Scientific Calculator"
        amountPaise={85000}
        isOpen={true}
        onClose={vi.fn()}
      />
    );

    expect(screen.getByText("Demo Checkout")).toBeInTheDocument();
    expect(screen.getByText("Casio Scientific Calculator")).toBeInTheDocument();
    expect(screen.getByText("₹850")).toBeInTheDocument();
    expect(screen.getByText(/Authorize ₹850/i)).toBeInTheDocument();
  });

  it("renders HandoverVerifyModal and displays security attempts limit", () => {
    renderWithClient(
      <HandoverVerifyModal
        orderId={101}
        isOpen={true}
        attemptsCount={1}
        maxAttempts={5}
        onClose={vi.fn()}
      />
    );

    expect(screen.getByText("Verify Buyer Handover")).toBeInTheDocument();
    const manualTab = screen.getByRole("button", { name: /Enter 6-Digit Code/i });
    fireEvent.click(manualTab);

    expect(screen.getByText(/4 of 5 attempts remaining/i)).toBeInTheDocument();
    expect(screen.getByPlaceholderText("e.g. 482910")).toBeInTheDocument();
  });

  it("renders PriceSuggestionCard and applies suggested fair price", async () => {
    vi.mocked(api.post).mockResolvedValueOnce({
      data: {
        suggested: 60000,
        low: 54000,
        high: 66000,
        explanation: "15% standard annual depreciation applied",
        depreciation_rate: "0.15",
      },
    });

    const onApplyPrice = vi.fn();

    renderWithClient(
      <PriceSuggestionCard
        categoryId={1}
        originalPricePaise={100000}
        condition="good"
        ageMonths={6}
        onApplyPrice={onApplyPrice}
      />
    );

    const calcBtn = screen.getByRole("button", { name: /Calculate Fair Campus Price/i });
    fireEvent.click(calcBtn);

    await waitFor(() => {
      expect(screen.getByText("Suggested Selling Price:")).toBeInTheDocument();
      expect(screen.getByText("₹600")).toBeInTheDocument();
    });

    const applyBtn = screen.getByRole("button", { name: /Use ₹600/i });
    fireEvent.click(applyBtn);

    expect(onApplyPrice).toHaveBeenCalledWith(60000);
  });

  it("renders ChatbotWidget, toggles open, and receives campus guidance offline", async () => {
    vi.mocked(api.post).mockResolvedValueOnce({
      data: {
        reply: "Payment is held safely in SeniorSe escrow until the 6-digit handover code is verified.",
        disclaimer: "Zero-cost offline assistant.",
      },
    });

    renderWithClient(<ChatbotWidget />);

    const openBtn = screen.getByRole("button", { name: /Open SeniorSe Assistant/i });
    fireEvent.click(openBtn);

    expect(screen.getByText("SeniorSe Assistant")).toBeInTheDocument();

    const input = screen.getByPlaceholderText(/Ask about payments, handover.../i);
    fireEvent.change(input, { target: { value: "Is payment safe?" } });

    const sendBtn = screen.getByRole("button", { name: "Send" });
    fireEvent.click(sendBtn);

    await waitFor(() => {
      expect(
        screen.getByText(/Payment is held safely in SeniorSe escrow/i)
      ).toBeInTheDocument();
    });
  });
});
