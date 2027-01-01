import { useState, useEffect } from "react";
import QRCode from "qrcode";
import { KeyRound, QrCode, ShieldAlert } from "lucide-react";

interface HandoverCodeCardProps {
  code: string | null;
  status: string;
}

export function HandoverCodeCard({ code, status }: HandoverCodeCardProps) {
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<"qr" | "code">("qr");

  const isCompleted = ["completed", "payout_released"].includes(status);

  useEffect(() => {
    if (!code) return;
    // Generate scannable QR Code payload containing verification code
    const payload = JSON.stringify({
      code,
      type: "seniorse_handover",
    });

    QRCode.toDataURL(payload, {
      width: 260,
      margin: 2,
      color: {
        dark: "#086788", // SeniorSe Primary color
        light: "#FFFFFF",
      },
      errorCorrectionLevel: "M",
    })
      .then((url) => setQrDataUrl(url))
      .catch(() => {
        // Fallback simple payload if needed
        QRCode.toDataURL(code, { width: 260, margin: 2 }).then(setQrDataUrl);
      });
  }, [code]);

  if (!code) return null;

  return (
    <div className="rounded-2xl border border-primary-200 bg-primary-50 p-5 shadow-sm dark:border-primary-800 dark:bg-primary-950/40">
      {/* Header */}
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-1.5 text-xs font-bold text-primary dark:text-primary-300">
          <KeyRound className="h-4 w-4" />
          Buyer Handover QR & Code
        </span>
        <span
          className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
            isCompleted
              ? "bg-emerald-600 text-white"
              : "bg-primary text-background"
          }`}
        >
          {isCompleted ? "Verified & Released" : "Keep Confidential"}
        </span>
      </div>

      {/* Mode Switcher Tabs */}
      <div className="mt-4 flex rounded-xl border border-primary-200 bg-white p-1 dark:border-primary-800 dark:bg-ink-900">
        <button
          type="button"
          onClick={() => setViewMode("qr")}
          className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-bold transition ${
            viewMode === "qr"
              ? "bg-primary-600 text-white shadow-xs"
              : "text-ink-600 hover:text-ink dark:text-background-300"
          }`}
        >
          <QrCode className="h-3.5 w-3.5" />
          Show Handover QR
        </button>
        <button
          type="button"
          onClick={() => setViewMode("code")}
          className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-bold transition ${
            viewMode === "code"
              ? "bg-primary-600 text-white shadow-xs"
              : "text-ink-600 hover:text-ink dark:text-background-300"
          }`}
        >
          <KeyRound className="h-3.5 w-3.5" />
          6-Digit Code
        </button>
      </div>

      {/* Display Body */}
      {viewMode === "qr" ? (
        <div className="my-4 flex flex-col items-center justify-center">
          <div className="overflow-hidden rounded-2xl border-4 border-white bg-white p-2 shadow-md dark:border-ink-800">
            {qrDataUrl ? (
              <img
                src={qrDataUrl}
                alt="Buyer Handover QR Code"
                className="h-48 w-48 object-contain"
              />
            ) : (
              <div className="flex h-48 w-48 items-center justify-center bg-sage-50 text-xs font-bold text-ink-500">
                Generating QR...
              </div>
            )}
          </div>
          <p className="mt-2 text-[11px] font-bold tracking-wide text-primary-800 dark:text-primary-200">
            Hold out screen for seller to scan at handover
          </p>
        </div>
      ) : (
        <div className="my-6 text-center">
          <div className="inline-block rounded-2xl bg-white px-6 py-3 font-mono text-3xl font-extrabold tracking-[0.3em] text-primary shadow-inner dark:bg-ink-900 dark:text-primary-300">
            {code}
          </div>
          <p className="mt-2 text-[11px] text-ink-500">
            Read out these 6 digits to the seller if they enter manually
          </p>
        </div>
      )}

      {/* Safety Alert */}
      <div className="flex items-start gap-2 rounded-xl bg-white/80 p-3 text-[11px] text-ink-700 backdrop-blur dark:bg-ink-900/80 dark:text-sage-200">
        <ShieldAlert className="h-4 w-4 shrink-0 text-accent" />
        <p>
          <strong>Security Rule:</strong> Show this QR code or 6-digit code to the seller{" "}
          <em>only after</em> you meet in person on campus and inspect the item. Once scanned,
          escrow payment is released.
        </p>
      </div>
    </div>
  );
}
