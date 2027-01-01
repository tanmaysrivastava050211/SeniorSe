import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ShieldCheck,
  Lock,
  Sparkles,
  Laptop,
  Fan,
  BookOpen,
  Bike,
  BedDouble,
  PackageCheck,
  ArrowRight,
  CheckCircle2,
  BadgePercent,
  KeyRound,
  CreditCard,
  Search,
  GraduationCap,
} from "lucide-react";
import { formatPaise } from "@/lib/money";
import { useColleges, useListings, useToggleWishlist } from "@/hooks/useListings";
import { ListingCard } from "@/components/listings/ListingCard";
import { HeroCollage } from "@/components/landing/HeroCollage";
import type { College } from "@/types";

const DEFAULT_COLLEGES: College[] = [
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
    name: "Indian Institute of Technology Bombay",
    slug: "iit-bombay",
    email_domain: "iitb.ac.in",
    city: "Mumbai",
    state: "Maharashtra",
  },
  {
    id: 3,
    name: "COEP Technological University",
    slug: "coep-pune",
    email_domain: "coep.ac.in",
    city: "Pune",
    state: "Maharashtra",
  },
];

const CATEGORIES = [
  {
    name: "Cooling & Appliances",
    slug: "cooling-appliances",
    subtitle: "Desert coolers, kettles, induction",
    discountTag: "Up to 65% off MRP",
    icon: Fan,
  },
  {
    name: "Laptops & Electronics",
    slug: "laptops-electronics",
    subtitle: "Monitors, calculators, headphones",
    discountTag: "Verified working",
    icon: Laptop,
  },
  {
    name: "Furniture & Bedding",
    slug: "furniture-bedding",
    subtitle: "Mattresses, study tables, chairs",
    discountTag: "Hostel ready",
    icon: BedDouble,
  },
  {
    name: "Books & Notes",
    slug: "books-notes",
    subtitle: "Semester textbooks, GATE & coding",
    discountTag: "From ₹99",
    icon: BookOpen,
  },
  {
    name: "Cycles & Transport",
    slug: "cycles-transport",
    subtitle: "Geared cycles, helmets, locks",
    discountTag: "Instant handover",
    icon: Bike,
  },
  {
    name: "Other",
    slug: "other",
    subtitle: "Drafters, lab coats, instruments",
    discountTag: "Senior clearance",
    icon: PackageCheck,
  },
];

const FEATURED_DEALS = [
  {
    id: "deal-1",
    title: "Symphony 35L Room Air Cooler",
    category: "Cooling & Appliances",
    condition: "Like New • 5 mos old",
    pricePaise: 280000,
    originalPaise: 650000,
    badge: "Boosted",
  },
  {
    id: "deal-2",
    title: "Casio fx-991CW Scientific Calculator + Drafter",
    category: "Other",
    condition: "Good • 8 mos old",
    pricePaise: 75000,
    originalPaise: 165000,
    badge: "Best Value",
  },
  {
    id: "deal-3",
    title: "Sleepwell 6x3 Orthopedic Hostel Mattress",
    category: "Furniture & Bedding",
    condition: "Like New • 6 mos old",
    pricePaise: 140000,
    originalPaise: 380000,
    badge: "Deal",
  },
  {
    id: "deal-4",
    title: "BTWIN MyBike 26T Single Speed Campus Cycle",
    category: "Cycles & Transport",
    condition: "Good • 11 mos old",
    pricePaise: 320000,
    originalPaise: 700000,
    badge: "Boosted",
  },
];

const CHECKOUT_STEPS = [
  {
    step: "01",
    title: "Verify Your College ID",
    description:
      "Sign up with your official college email (e.g., @imsec.ac.in) and verify a 6-digit OTP.",
    icon: ShieldCheck,
  },
  {
    step: "02",
    title: "1-Click Direct Checkout",
    description:
      "No awkward bargaining chats. Inspect verified specs, condition & AI price rating, then tap Buy Now.",
    icon: CreditCard,
  },
  {
    step: "03",
    title: "Escrow Hold & 6-Digit Code",
    description:
      "Your payment is held safely by SeniorSe. You receive a secret 6-digit handover code in your order.",
    icon: KeyRound,
  },
  {
    step: "04",
    title: "Check Item & Share Code",
    description:
      "Share the code with the seller only after checking the item. Payout releases after the dispute window.",
    icon: CheckCircle2,
  },
];

export function Landing() {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState("");

  const { data: apiColleges } = useColleges();
  const colleges =
    apiColleges && apiColleges.length > 0 ? apiColleges : DEFAULT_COLLEGES;

  const { data: listingsData, isLoading: listingsLoading } = useListings({
    ordering: "-created_at",
  });
  const toggleWishlist = useToggleWishlist();
  const rawListings = listingsData?.results || [];

  const displayedListings = searchTerm.trim()
    ? rawListings.filter(
        (l) =>
          l.title.toLowerCase().includes(searchTerm.trim().toLowerCase()) ||
          l.category?.name.toLowerCase().includes(searchTerm.trim().toLowerCase())
      )
    : rawListings.slice(0, 8);

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    const query = searchTerm.trim();
    if (query) {
      navigate(`/browse?search=${encodeURIComponent(query)}`);
    } else {
      navigate("/browse");
    }
  };

  return (
    <div className="space-y-10 py-4">
      {/* Top Promo Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-primary px-4 py-2.5 text-xs font-medium text-background shadow-sm sm:px-6">
        <div className="flex items-center gap-2">
          <BadgePercent className="h-4 w-4 text-accent-200" />
          <span>
            <strong>Zero-Contact E-Commerce Checkout:</strong> 100% escrow
            protection on every campus order.
          </span>
        </div>
        <Link
          to="/register"
          className="inline-flex items-center gap-1 font-semibold underline decoration-background/60 underline-offset-4 hover:decoration-background"
        >
          Join IMSEC & Partner Campuses
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {/* Hero Banner + Framer Motion Item Collage */}
      <section className="relative overflow-hidden rounded-3xl border border-sage-200 bg-background-50 p-6 shadow-sm sm:p-10 dark:border-ink-700 dark:bg-ink-800">
        <div className="grid items-center gap-8 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-7">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-sage-100 px-3.5 py-1 text-xs font-semibold text-sage-800 dark:bg-sage-900 dark:text-sage-200">
              <ShieldCheck className="h-3.5 w-3.5 text-primary" />
              Verified Campus E-Commerce Marketplace
            </span>
            <h1 className="font-display text-3xl font-extrabold tracking-tight text-ink sm:text-5xl dark:text-background">
              Your campus store for{" "}
              <span className="text-primary dark:text-primary-300">
                pre-owned student essentials.
              </span>
            </h1>
            <p className="max-w-xl text-sm leading-relaxed text-ink-600 sm:text-base dark:text-background-300">
              Shop coolers, laptops, mattresses, books, and cycles listed by
              verified seniors at your own college — with instant online
              checkout, AI fair-price checks, and 6-digit handover escrow.
            </p>

            {/* Marketplace Quick Search Bar */}
            <form onSubmit={handleSearchSubmit} className="flex flex-col gap-2 sm:flex-row">
              <div className="relative flex flex-1 items-center">
                <Search className="pointer-events-none absolute left-4 h-4 w-4 text-primary" />
                <input
                  type="search"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search coolers, scientific calculators, mattresses..."
                  className="w-full rounded-2xl border border-sage-300 bg-background py-3 pl-11 pr-4 text-sm text-ink-900 placeholder:text-ink-400 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary dark:border-ink-600 dark:bg-ink-900 dark:text-background dark:placeholder:text-background-400"
                />
              </div>
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-primary px-6 py-3 text-sm font-semibold text-background shadow-sm transition hover:bg-primary-700"
              >
                Search Campus Store
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            <div className="flex flex-wrap items-center gap-4 pt-1 text-xs font-medium text-ink-600 dark:text-background-300">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-primary" />
                No spam calls or chat haggling
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-primary" />
                Money held until handover code verified
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-primary" />
                24-hour buyer dispute protection
              </span>
            </div>
          </div>

          {/* Right Column: Framer Motion Floating Showcase + Escrow Handover Badge */}
          <div className="space-y-3 rounded-2xl border border-sage-200 bg-background-100 p-4 dark:border-ink-700 dark:bg-ink-900 lg:col-span-5">
            <HeroCollage />

            <div className="flex items-center justify-between rounded-xl bg-primary-50 px-4 py-3 text-xs dark:bg-ink-800">
              <div>
                <p className="font-semibold text-primary-900 dark:text-primary-200">
                  Handover Code Escrow Protection
                </p>
                <p className="text-primary-700 dark:text-background-300">
                  Funds released only when you share your 6-digit OTP
                </p>
              </div>
              <span className="rounded-lg bg-primary px-2.5 py-1.5 font-mono text-sm font-bold tracking-widest text-background">
                482•910
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Shop by Category Grid */}
      <section className="space-y-4">
        <div className="flex items-end justify-between">
          <div>
            <h2 className="font-display text-xl font-bold sm:text-2xl">
              Shop by Campus Category
            </h2>
            <p className="text-xs text-ink-600 sm:text-sm dark:text-background-300">
              Everything you need for hostel & semester life, priced for
              students.
            </p>
          </div>
          <Link
            to="/browse"
            className="text-xs font-semibold text-primary hover:underline sm:text-sm dark:text-primary-300"
          >
            View all categories →
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {CATEGORIES.map(
            ({ name, slug, subtitle, discountTag, icon: Icon }) => (
              <Link
                key={slug}
                to={`/browse?category=${slug}`}
                className="group flex flex-col justify-between rounded-2xl border border-sage-200 bg-background-50 p-4 transition hover:-translate-y-0.5 hover:border-primary hover:shadow-sm dark:border-ink-700 dark:bg-ink-800"
              >
                <div>
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-50 text-primary transition group-hover:bg-primary group-hover:text-background dark:bg-ink-700 dark:text-primary-300">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-3 font-display text-sm font-bold text-ink dark:text-background">
                    {name}
                  </h3>
                  <p className="mt-1 text-xs text-ink-500 dark:text-background-400">
                    {subtitle}
                  </p>
                </div>
                <span className="mt-3 inline-block w-fit rounded-md bg-sage-100 px-2 py-0.5 text-[11px] font-semibold text-sage-800 dark:bg-sage-900 dark:text-sage-200">
                  {discountTag}
                </span>
              </Link>
            )
          )}
        </div>
      </section>

      {/* Featured Campus Deals Preview with Real Product Listings */}
      <section className="space-y-5">
        <div className="flex items-end justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-accent-100 px-3 py-0.5 text-xs font-bold text-accent-800 dark:bg-accent-950 dark:text-accent-300">
              ⚡ Live Campus Marketplace
            </span>
            <h2 className="mt-1 font-display text-xl font-bold sm:text-2xl text-ink dark:text-background">
              Popular Campus Essentials
            </h2>
            <p className="text-xs text-ink-600 sm:text-sm dark:text-background-300">
              Verified condition, real photos, transparent age, and instant escrow checkout.
            </p>
          </div>
          <Link
            to="/browse"
            className="text-xs font-semibold text-primary hover:underline sm:text-sm dark:text-primary-300"
          >
            Explore all campus deals →
          </Link>
        </div>

        {listingsLoading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="aspect-[4/3] animate-pulse rounded-2xl border border-sage-200 bg-sage-100 dark:border-ink-700 dark:bg-ink-800"
              />
            ))}
          </div>
        ) : displayedListings.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {displayedListings.map((listing) => (
              <ListingCard
                key={listing.id}
                listing={listing}
                onToggleWishlist={(listingId, isWishlisted) =>
                  toggleWishlist.mutate({ listingId, isWishlisted })
                }
                isTogglingWishlist={toggleWishlist.isPending}
              />
            ))}
          </div>
        ) : searchTerm.trim() ? (
          <div className="rounded-2xl border border-sage-200 bg-white p-8 text-center dark:border-ink-700 dark:bg-ink-800">
            <p className="text-sm font-semibold text-ink-800 dark:text-background">
              No campus essentials match &quot;{searchTerm}&quot; on your home feed.
            </p>
            <Link
              to={`/browse?search=${encodeURIComponent(searchTerm.trim())}`}
              className="mt-3 inline-block rounded-xl bg-primary px-4 py-2 text-xs font-bold text-white hover:bg-primary-700"
            >
              Search full campus catalog →
            </Link>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURED_DEALS.map((deal) => (
              <div
                key={deal.id}
                className="flex flex-col justify-between rounded-2xl border border-sage-200 bg-background-50 p-4 shadow-sm dark:border-ink-700 dark:bg-ink-800"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-medium text-sage-700 dark:text-sage-300">
                      {deal.category}
                    </span>
                    <span className="rounded-full bg-accent px-2.5 py-0.5 text-[10px] font-bold text-background">
                      {deal.badge}
                    </span>
                  </div>
                  <h3 className="mt-2 font-display text-base font-bold text-ink dark:text-background">
                    {deal.title}
                  </h3>
                  <p className="mt-1 text-xs text-ink-500 dark:text-background-400">
                    {deal.condition}
                  </p>
                </div>

                <div className="mt-4 border-t border-sage-200 pt-3 dark:border-ink-700">
                  <div className="flex items-baseline justify-between">
                    <div>
                      <span className="font-display text-lg font-extrabold text-ink dark:text-background">
                        {formatPaise(deal.pricePaise)}
                      </span>
                      <span className="ml-2 text-xs text-ink-400 line-through">
                        {formatPaise(deal.originalPaise)}
                      </span>
                    </div>
                    <Link
                      to="/browse"
                      className="rounded-xl bg-accent px-3 py-1.5 text-xs font-semibold text-background transition hover:bg-accent-700"
                    >
                      Buy Now
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* How Direct Checkout & Handover Code Works */}
      <section className="rounded-3xl border border-sage-200 bg-background-50 p-6 sm:p-8 dark:border-ink-700 dark:bg-ink-800">
        <div className="max-w-2xl">
          <span className="text-xs font-bold uppercase tracking-wider text-primary dark:text-primary-300">
            How SeniorSe Works
          </span>
          <h2 className="mt-1 font-display text-2xl font-bold">
            E-Commerce Convenience. Campus-Level Trust.
          </h2>
          <p className="mt-1 text-sm text-ink-600 dark:text-background-300">
            We removed direct chat and off-platform contact so neither buyers
            nor sellers ever deal with ghosting, spam, or payment scams.
          </p>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {CHECKOUT_STEPS.map(({ step, title, description, icon: Icon }) => (
            <div
              key={step}
              className="rounded-2xl border border-sage-200 bg-background p-5 dark:border-ink-700 dark:bg-ink-900"
            >
              <div className="flex items-center justify-between">
                <span className="font-display text-xs font-extrabold text-primary dark:text-primary-300">
                  STEP {step}
                </span>
                <Icon className="h-5 w-5 text-accent" />
              </div>
              <h3 className="mt-3 font-display text-base font-bold">{title}</h3>
              <p className="mt-1 text-xs leading-relaxed text-ink-600 dark:text-background-300">
                {description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Supported Colleges Section */}
      <section
        aria-label="Supported College Campuses"
        className="rounded-3xl border border-sage-200 bg-background-50 p-6 sm:p-8 dark:border-ink-700 dark:bg-ink-800"
      >
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-primary dark:text-primary-300">
              Verified Campus Network
            </span>
            <h2 className="mt-1 font-display text-2xl font-bold">
              Supported Colleges & Universities
            </h2>
            <p className="mt-1 text-sm text-ink-600 dark:text-background-300">
              Every campus operates in its own isolated marketplace silo — you
              only see items from your own college.
            </p>
          </div>
          <Link
            to="/register"
            className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2.5 text-xs font-semibold text-background hover:bg-primary-700 sm:text-sm"
          >
            Verify Your College Email
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          {colleges.map((college) => (
            <div
              key={college.slug}
              className="flex items-start gap-3.5 rounded-2xl border border-sage-200 bg-background p-4 dark:border-ink-700 dark:bg-ink-900"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary dark:bg-ink-800 dark:text-primary-300">
                <GraduationCap className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="truncate font-display text-sm font-bold text-ink dark:text-background">
                  {college.name}
                </h3>
                <p className="text-xs text-ink-500 dark:text-sage-300">
                  {college.city}, {college.state}
                </p>
                <span className="mt-2 inline-block rounded-md bg-sage-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-sage-800 dark:bg-ink-800 dark:text-sage-200">
                  @{college.email_domain}
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Trust & Safety Pillars */}
      <section className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-sage-200 bg-background-50 p-5 dark:border-ink-700 dark:bg-ink-800">
          <ShieldCheck className="h-6 w-6 text-primary" />
          <h2 className="mt-3 font-display text-base font-bold">
            100% Verified College Domains
          </h2>
          <p className="mt-1 text-xs text-ink-600 dark:text-background-300">
            Only students with an active institutional email (like{" "}
            <code className="font-semibold">@imsec.ac.in</code>) and verified
            6-digit OTP can access the marketplace.
          </p>
        </div>
        <div className="rounded-2xl border border-sage-200 bg-background-50 p-5 dark:border-ink-700 dark:bg-ink-800">
          <Lock className="h-6 w-6 text-accent" />
          <h2 className="mt-3 font-display text-base font-bold">
            Escrow Payment + Handover Code
          </h2>
          <p className="mt-1 text-xs text-ink-600 dark:text-background-300">
            Your money is held safely by SeniorSe and released only after you
            inspect the item and give the seller your 6-digit handover code.
          </p>
        </div>
        <div className="rounded-2xl border border-sage-200 bg-background-50 p-5 dark:border-ink-700 dark:bg-ink-800">
          <Sparkles className="h-6 w-6 text-sage-600" />
          <h2 className="mt-3 font-display text-base font-bold">
            Zero Contact Exposure
          </h2>
          <p className="mt-1 text-xs text-ink-600 dark:text-background-300">
            No phone numbers, no emails, and no buyer-seller chat. Buy and sell
            with complete privacy like Amazon or Flipkart.
          </p>
        </div>
      </section>
    </div>
  );
}
