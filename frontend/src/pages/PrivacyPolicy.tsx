import { Link } from "react-router-dom";
import { ShieldCheck, Lock, EyeOff, Database, Mail, ArrowLeft } from "lucide-react";

const SECTIONS = [
  {
    id: "information-we-collect",
    icon: Database,
    title: "1. Information We Collect",
    body: [
      "When you create a SeniorSe account, we collect your full name, selected college, official college email address (such as @imsec.ac.in), 10-digit mobile number, password (stored strictly as a secure hash), and optional academic details like department/branch and study year.",
      "Every account is also automatically assigned a unique internal account ID (for example, SS-XXXXXXXX) for administrative tracking, moderation, and audit safety. When you submit a college onboarding request or Student Ambassador inquiry, we only receive the details you choose to send to support@seniorse.in.",
      "When you list or purchase items, we store listing photos, descriptions, pricing, order status, handover verification events, and moderation/dispute records required to operate the campus marketplace safely.",
    ],
  },
  {
    id: "college-verification",
    icon: ShieldCheck,
    title: "2. College Selection, Email Verification & Campus Isolation",
    body: [
      "We verify that the college you select during registration matches the domain of your official institutional email address, then confirm ownership through a 6-digit one-time password (OTP).",
      "Each email address and mobile number may only be linked to a single account. Students from one campus cannot view or buy listings from another campus. OTP codes are rate-limited, expire automatically, and are never shared with third parties.",
    ],
  },
  {
    id: "zero-contact-exposure",
    icon: EyeOff,
    title: "3. Zero Contact Exposure & Admin-Only Identifiers",
    body: [
      "Your personal email address, mobile number, and unique internal account ID are never displayed publicly on listings, seller profiles, or order screens shown to other students.",
      "Only authorized SeniorSe administrators can view account email addresses, mobile numbers, and unique account IDs inside the restricted admin console for verification, fraud prevention, moderation, and dispute resolution. All buying, escrow confirmation, and handover verification happen inside SeniorSe.",
    ],
  },
  {
    id: "payments-security",
    icon: Lock,
    title: "4. Session Security, Escrow, Data Retention & Account Deletion",
    body: [
      "Access tokens stay in memory only, and refresh tokens are protected using HTTP-only cookies. Escrow payment records and 6-digit handover codes are used exclusively to safeguard your orders and resolve disputes.",
      "You can delete your own account at any time from your Profile page (Profile → Delete Account) by entering your current password and confirming deletion. All active or disputed orders must be completed or resolved before deletion.",
      "When an account has no prior order history, it is permanently removed along with its listings, wishlists, and OTP records. If completed, refunded, or cancelled orders exist for financial auditing or dispute integrity, your personal details (name, email, mobile number, department, study year, and profile photo) are permanently erased and anonymized, immediately freeing your college email and mobile number and disabling future logins.",
    ],
  },
  {
    id: "updates-and-contact",
    icon: Mail,
    title: "5. Policy Updates & Contact",
    body: [
      "We may update this Privacy Policy as SeniorSe expands to additional campuses or adds new safety features. Changes take effect once posted on this page with an updated effective date.",
      "For privacy questions, corrections, or account deletion requests, email support@seniorse.in from your verified college email address.",
    ],
  },
];

export function PrivacyPolicy() {
  return (
    <section className="mx-auto max-w-4xl space-y-6 py-4">
      <div className="rounded-3xl border border-sage-200 bg-background-50 p-6 shadow-sm sm:p-10 dark:border-ink-700 dark:bg-ink-800">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-50 px-3 py-1 text-xs font-semibold text-primary dark:bg-ink-900 dark:text-primary-300">
            <ShieldCheck className="h-3.5 w-3.5" />
            SeniorSe Legal · Privacy Policy
          </span>
          <span className="text-xs font-medium text-ink-500 dark:text-background-400">
            Last updated: December 27, 2026
          </span>
        </div>

        <h1 className="mt-4 font-display text-3xl font-extrabold tracking-tight text-ink sm:text-4xl dark:text-background">
          Privacy Policy
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-ink-600 sm:text-base dark:text-background-300">
          SeniorSe is built to protect student privacy on campus. This policy explains what
          information we collect, how we keep your personal contact details hidden, and how your
          account and escrow data are safeguarded.
        </p>

        <div className="mt-8 space-y-4">
          {SECTIONS.map(({ id, icon: Icon, title, body }) => (
            <article
              key={id}
              id={id}
              className="rounded-2xl border border-sage-200 bg-background p-5 dark:border-ink-700 dark:bg-ink-900"
            >
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary dark:bg-ink-800 dark:text-primary-300">
                  <Icon className="h-4 w-4" />
                </div>
                <h2 className="font-display text-base font-bold text-ink sm:text-lg dark:text-background">
                  {title}
                </h2>
              </div>
              <div className="mt-3 space-y-2 text-sm leading-relaxed text-ink-600 dark:text-background-300">
                {body.map((paragraph, idx) => (
                  <p key={idx}>{paragraph}</p>
                ))}
              </div>
            </article>
          ))}
        </div>

        <div className="mt-8 flex flex-wrap items-center gap-3 border-t border-sage-200 pt-6 dark:border-ink-700">
          <Link
            to="/register"
            className="inline-flex items-center gap-2 rounded-2xl bg-primary px-5 py-2.5 text-sm font-semibold text-background transition hover:bg-primary-700"
          >
            Back to Create Account
          </Link>
          <Link
            to="/login"
            className="inline-flex items-center gap-2 rounded-2xl border border-sage-300 px-5 py-2.5 text-sm font-semibold text-ink transition hover:bg-sage-100 dark:border-ink-600 dark:text-background dark:hover:bg-ink-700"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Login
          </Link>
          <Link
            to="/terms"
            className="ml-auto text-sm font-semibold text-primary hover:underline dark:text-primary-300"
          >
            Read Terms &amp; Conditions →
          </Link>
        </div>
      </div>
    </section>
  );
}
