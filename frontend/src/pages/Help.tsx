export function Help() {
  const faqs = [
    {
      q: "How does the 6-Digit Handover Code work?",
      a: "When you purchase an item, your money is held safely in SeniorSe escrow. You receive a unique 6-digit code. Meet the seller on campus, inspect the item in person, and give them your code only if satisfied. Once the seller enters this code, funds are released to them minus our 5% platform fee.",
    },
    {
      q: "Why is there no buyer-seller chat?",
      a: "Traditional campus chat leads to contact sharing, off-platform cash deals, and scams where students lose money or receive damaged items. SeniorSe uses a verified direct e-commerce model with escrow protection, keeping student phone numbers and emails completely private.",
    },
    {
      q: "Can I cancel an order or get a refund?",
      a: "Yes. Before payment or before the handover code is verified, either party can cancel the order. If you inspect the item and it differs significantly from the description, do not share the code — tap 'Raise Dispute' on your order page to freeze escrow and notify campus moderators.",
    },
    {
      q: "How does the Fair Campus Price Engine work?",
      a: "SeniorSe calculates depreciation using category wear rates, item age in months, and physical condition. It suggests a fair campus price so your item sells quickly without endless bargaining.",
    },
    {
      q: "How do I boost my listing?",
      a: "On your listing page, choose a 3-day, 7-day, or 14-day Boost. Boosted listings appear with a badge and priority ranking at the top of campus browse results.",
    },
    {
      q: "Who can see my listings?",
      a: "Only verified students with an active college email domain (e.g. @imsec.ac.in) from your exact campus can view or purchase your listings.",
    },
  ];

  return (
    <section className="mx-auto max-w-3xl space-y-8">
      <div>
        <h1 className="font-display text-3xl font-black text-ink-900 dark:text-background">
          Help & Campus Trust Safety
        </h1>
        <p className="mt-2 text-sm text-ink-600 dark:text-background-300">
          SeniorSe is built specifically for college students to trade safely on campus without
          exposing personal contact details or risking off-platform scams.
        </p>
      </div>

      {/* 3 Pillars */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-sage-200 bg-white p-5 shadow-xs dark:border-ink-800 dark:bg-ink-900">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-100 text-lg font-black text-primary-700 dark:bg-primary-950 dark:text-primary-300">
            1
          </div>
          <h3 className="mt-3 text-sm font-bold text-ink-900 dark:text-background">
            Escrow Protection
          </h3>
          <p className="mt-1 text-xs text-ink-600 dark:text-background-300">
            Payment is held securely until both students confirm the exchange on campus.
          </p>
        </div>

        <div className="rounded-2xl border border-sage-200 bg-white p-5 shadow-xs dark:border-ink-800 dark:bg-ink-900">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent-100 text-lg font-black text-accent-700 dark:bg-accent-950 dark:text-accent-300">
            2
          </div>
          <h3 className="mt-3 text-sm font-bold text-ink-900 dark:text-background">
            6-Digit Handover Code
          </h3>
          <p className="mt-1 text-xs text-ink-600 dark:text-background-300">
            Buyer keeps the code confidential until physical inspection is complete.
          </p>
        </div>

        <div className="rounded-2xl border border-sage-200 bg-white p-5 shadow-xs dark:border-ink-800 dark:bg-ink-900">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sage-200 text-lg font-black text-sage-800 dark:bg-ink-800 dark:text-sage-200">
            3
          </div>
          <h3 className="mt-3 text-sm font-bold text-ink-900 dark:text-background">
            Zero Privacy Exposure
          </h3>
          <p className="mt-1 text-xs text-ink-600 dark:text-background-300">
            Personal phone numbers and email addresses are never revealed in UI or APIs.
          </p>
        </div>
      </div>

      {/* FAQs */}
      <div className="space-y-4">
        <h2 className="font-display text-xl font-bold text-ink-900 dark:text-background">
          Frequently Asked Questions
        </h2>
        <div className="space-y-3">
          {faqs.map((f, i) => (
            <div
              key={i}
              className="rounded-2xl border border-sage-200 bg-white p-5 shadow-xs dark:border-ink-800 dark:bg-ink-900"
            >
              <h4 className="text-sm font-bold text-primary-700 dark:text-primary-300">
                {f.q}
              </h4>
              <p className="mt-2 text-xs leading-relaxed text-ink-600 dark:text-background-300">
                {f.a}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
