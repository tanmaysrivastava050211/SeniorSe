import { Link } from "react-router-dom";
import {
  FileText,
  UserCheck,
  KeyRound,
  PackageCheck,
  AlertTriangle,
  Scale,
  ArrowLeft,
} from "lucide-react";

const SECTIONS = [
  {
    id: "eligibility",
    icon: UserCheck,
    title: "1. Student Eligibility, Accurate Details & Unique Account ID",
    body: [
      "SeniorSe is restricted to verified students, faculty, and approved campus moderators holding an active official email domain supported by our platform.",
      "During registration, you must provide an accurate full name, valid 10-digit mobile number, and select your actual college matching your official college email domain. Each college email address and mobile number may only be used for one account.",
      "SeniorSe assigns a unique internal account ID to every account. This identifier is visible only to authorized administrators for platform safety, moderation, and dispute auditing. You are responsible for keeping your password confidential; sharing accounts, registering with another person's email/mobile number, or misrepresenting your college is strictly prohibited.",
    ],
  },
  {
    id: "listings-conduct",
    icon: PackageCheck,
    title: "2. Listings, Pricing & Prohibited Items",
    body: [
      "Sellers must post real photos and describe item age, wear, and functional defects honestly. All prices are shown in Indian Rupees (INR).",
      "Prohibited items include illegal or restricted substances, stolen property, hazardous chemicals, counterfeit goods, exam leaks, weapons, and items violating campus or hostel regulations. Moderators may remove listings that violate these rules.",
    ],
  },
  {
    id: "escrow-handover",
    icon: KeyRound,
    title: "3. Direct Checkout, Escrow & 6-Digit Handover Code",
    body: [
      "When a buyer places an order, payment is held securely in SeniorSe escrow. The buyer receives a confidential 6-digit handover code.",
      "Buyers should inspect the item carefully in person on campus before sharing the handover code. Sharing the code confirms receipt and starts the payout process (less the applicable platform service fee, currently 5%).",
    ],
  },
  {
    id: "cancellations-disputes",
    icon: AlertTriangle,
    title: "4. Cancellations, Disputes & Moderation",
    body: [
      "If an item does not match its listing description during inspection, do not share your 6-digit handover code. Raise a dispute directly inside the order screen within the dispute window so campus moderators can review evidence and freeze escrow.",
      "SeniorSe reserves the right to suspend or permanently ban accounts involved in fraud, off-platform solicitation, harassment, fake listings, or repeated dispute abuse.",
    ],
  },
  {
    id: "liability-and-changes",
    icon: Scale,
    title: "5. Platform Role, Disclaimers & Updates",
    body: [
      "SeniorSe provides a verified campus marketplace platform and escrow handover workflow; except where explicitly covered by escrow dispute review, items are sold pre-owned 'as described' between students.",
      "We may revise these Terms & Conditions periodically. Continued use of SeniorSe after updates are published constitutes acceptance of the revised terms. Questions can be sent to support@seniorse.in.",
    ],
  },
];

export function Terms() {
  return (
    <section className="mx-auto max-w-4xl space-y-6 py-4">
      <div className="rounded-3xl border border-sage-200 bg-background-50 p-6 shadow-sm sm:p-10 dark:border-ink-700 dark:bg-ink-800">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-accent-50 px-3 py-1 text-xs font-semibold text-accent dark:bg-ink-900 dark:text-accent-300">
            <FileText className="h-3.5 w-3.5" />
            SeniorSe Legal · Terms &amp; Conditions
          </span>
          <span className="text-xs font-medium text-ink-500 dark:text-background-400">
            Last updated: December 27, 2026
          </span>
        </div>

        <h1 className="mt-4 font-display text-3xl font-extrabold tracking-tight text-ink sm:text-4xl dark:text-background">
          Terms &amp; Conditions
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-ink-600 sm:text-base dark:text-background-300">
          By creating an account or signing in to SeniorSe, you agree to follow these campus
          marketplace terms covering verified accounts, honest listings, escrow protection, and
          dispute handling.
        </p>

        <div className="mt-8 space-y-4">
          {SECTIONS.map(({ id, icon: Icon, title, body }) => (
            <article
              key={id}
              id={id}
              className="rounded-2xl border border-sage-200 bg-background p-5 dark:border-ink-700 dark:bg-ink-900"
            >
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent-50 text-accent dark:bg-ink-800 dark:text-accent-300">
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
            to="/privacy-policy"
            className="ml-auto text-sm font-semibold text-primary hover:underline dark:text-primary-300"
          >
            Read Privacy Policy →
          </Link>
        </div>
      </div>
    </section>
  );
}
