import { useState, useRef, useEffect, type FormEvent } from "react";
import { Camera, KeyRound, QrCode } from "lucide-react";
import { useVerifyHandover } from "@/hooks/useOrders";

interface HandoverVerifyModalProps {
  orderId: number;
  isOpen: boolean;
  onClose: () => void;
  attemptsCount?: number;
  maxAttempts?: number;
  onSuccess?: () => void;
}

export function HandoverVerifyModal({
  orderId,
  isOpen,
  onClose,
  attemptsCount = 0,
  maxAttempts = 5,
  onSuccess,
}: HandoverVerifyModalProps) {
  const [mode, setMode] = useState<"scan" | "manual">("scan");
  const [code, setCode] = useState("");
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const verifyMutation = useVerifyHandover(orderId);

  // Stop camera when modal closes or unmounts
  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  // Handle starting camera stream in scan mode
  useEffect(() => {
    if (isOpen && mode === "scan" && navigator.mediaDevices?.getUserMedia) {
      navigator.mediaDevices
        .getUserMedia({ video: { facingMode: "environment" } })
        .then((stream) => {
          streamRef.current = stream;
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
            videoRef.current.play();
          }
          setCameraActive(true);
          setCameraError(null);
        })
        .catch(() => {
          setCameraActive(false);
          setCameraError("Camera unavailable or permission denied. You can enter code manually.");
        });
    } else {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }
      setCameraActive(false);
    }
  }, [isOpen, mode]);

  if (!isOpen) return null;

  const handleVerify = (extractedCode: string) => {
    const clean = extractedCode.replace(/\D/g, "").slice(0, 6);
    if (clean.length !== 6) return;

    verifyMutation.mutate(clean, {
      onSuccess: () => {
        if (streamRef.current) {
          streamRef.current.getTracks().forEach((t) => t.stop());
        }
        onSuccess?.();
        onClose();
      },
    });
  };

  const handleManualSubmit = (e: FormEvent) => {
    e.preventDefault();
    handleVerify(code);
  };

  const remainingAttempts = Math.max(0, maxAttempts - attemptsCount);

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
    >
      <div className="w-full max-w-sm rounded-2xl border border-sage-200 bg-white p-6 shadow-2xl dark:border-ink-800 dark:bg-ink-900">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-sage-100 pb-3 dark:border-ink-800">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary-600 text-xs font-bold text-white">
              <QrCode className="h-4 w-4" />
            </span>
            <h3 className="font-display text-base font-bold text-ink-900 dark:text-background">
              Verify Buyer Handover
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-lg p-1 text-ink-500 hover:bg-sage-100 dark:hover:bg-ink-800"
          >
            ✕
          </button>
        </div>

        {/* Mode Selector Tabs */}
        <div className="mt-4 flex rounded-xl border border-sage-200 bg-sage-50/70 p-1 dark:border-ink-800 dark:bg-ink-800">
          <button
            type="button"
            onClick={() => setMode("scan")}
            className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-bold transition ${
              mode === "scan"
                ? "bg-primary-600 text-white shadow-xs"
                : "text-ink-600 hover:text-ink dark:text-background-300"
            }`}
          >
            <Camera className="h-3.5 w-3.5" />
            Scan QR Code
          </button>
          <button
            type="button"
            onClick={() => setMode("manual")}
            className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-bold transition ${
              mode === "manual"
                ? "bg-primary-600 text-white shadow-xs"
                : "text-ink-600 hover:text-ink dark:text-background-300"
            }`}
          >
            <KeyRound className="h-3.5 w-3.5" />
            Enter 6-Digit Code
          </button>
        </div>

        {/* SCANNER VIEW */}
        {mode === "scan" ? (
          <div className="mt-4 space-y-4">
            <div className="relative aspect-square w-full overflow-hidden rounded-2xl border-2 border-dashed border-primary-500 bg-black">
              {cameraActive ? (
                <video
                  ref={videoRef}
                  className="h-full w-full object-cover"
                  playsInline
                  muted
                />
              ) : (
                <div className="flex h-full flex-col items-center justify-center p-4 text-center text-xs text-white">
                  <Camera className="h-8 w-8 text-primary-300 animate-pulse" />
                  <p className="mt-2 font-medium">
                    {cameraError || "Point camera at buyer's screen"}
                  </p>
                </div>
              )}

              {/* Target Aim Reticle */}
              <div className="pointer-events-none absolute inset-8 rounded-xl border-2 border-primary-400/80 shadow-[0_0_0_9999px_rgba(0,0,0,0.4)]" />
            </div>

            {/* Quick Demo Scan / Manual paste input */}
            <div className="rounded-xl border border-sage-200 bg-sage-50/50 p-3 text-center dark:border-ink-800 dark:bg-ink-800/60">
              <span className="text-[11px] font-semibold text-ink-600 dark:text-background-300">
                On Desktop or No Camera?
              </span>
              <button
                type="button"
                onClick={() => setMode("manual")}
                className="mt-1 block w-full rounded-lg bg-primary-600 py-1.5 text-xs font-bold text-white hover:bg-primary-700"
              >
                Switch to 6-Digit Code Entry →
              </button>
            </div>
          </div>
        ) : (
          /* MANUAL ENTRY VIEW */
          <form onSubmit={handleManualSubmit} className="mt-4 space-y-4">
            <p className="text-xs text-ink-600 dark:text-background-300">
              Ask the buyer for their 6-digit handover code. Once verified, this order is
              completed and escrow funds are released to you.
            </p>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-ink-700 dark:text-background-200">
                6-Digit Handover Code
              </label>
              <input
                type="text"
                inputMode="numeric"
                pattern="[0-9]{6}"
                maxLength={6}
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                placeholder="e.g. 482910"
                className="w-full rounded-xl border border-sage-300 px-4 py-3 text-center font-mono text-2xl font-bold tracking-widest text-primary-600 focus:border-primary-500 focus:outline-none dark:border-ink-700 dark:bg-ink-800 dark:text-primary-300"
                autoFocus
              />
            </div>

            <div className="flex items-center justify-between text-[11px]">
              <span className="text-ink-500">Security limit</span>
              <span
                className={`font-semibold ${
                  remainingAttempts <= 2 ? "text-accent-600" : "text-ink-600 dark:text-background-300"
                }`}
              >
                {remainingAttempts} of {maxAttempts} attempts remaining
              </span>
            </div>

            {verifyMutation.isError && (
              <div className="rounded-lg bg-red-50 p-2.5 text-xs text-red-700 dark:bg-red-950/40 dark:text-red-200">
                {String(
                  (verifyMutation.error as unknown as { response?: { data?: { detail?: string } } })
                    ?.response?.data?.detail || "Invalid code. Please recheck with the buyer."
                )}
              </div>
            )}

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                disabled={verifyMutation.isPending}
                className="flex-1 rounded-xl border border-sage-300 px-4 py-2.5 text-xs font-semibold text-ink-700 hover:bg-sage-100 dark:border-ink-700 dark:text-background"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={code.length !== 6 || verifyMutation.isPending}
                className="flex-2 rounded-xl bg-primary-600 px-5 py-2.5 text-xs font-bold text-white shadow transition hover:bg-primary-700 disabled:opacity-50"
              >
                {verifyMutation.isPending ? "Verifying..." : "Confirm & Complete"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
