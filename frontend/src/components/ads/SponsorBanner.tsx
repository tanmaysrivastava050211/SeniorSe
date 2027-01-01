import { useSponsors, useTrackSponsorClick } from "@/hooks/useAds";

interface SponsorBannerProps {
  placement?: "home_top" | "browse_inline";
}

export function SponsorBanner({ placement = "home_top" }: SponsorBannerProps) {
  const { data: sponsors, isLoading } = useSponsors(placement);
  const trackClick = useTrackSponsorClick();

  const sponsorList = Array.isArray(sponsors)
    ? sponsors
    : Array.isArray((sponsors as unknown as { results?: typeof sponsors })?.results)
    ? (sponsors as unknown as { results: typeof sponsors }).results
    : null;

  if (isLoading || !sponsorList || sponsorList.length === 0 || !sponsorList[0]) {
    return null;
  }

  // Pick the first active sponsor
  const sponsor = sponsorList[0];

  const handleClick = (e: React.MouseEvent) => {
    e.preventDefault();
    trackClick.mutate(sponsor.id, {
      onSuccess: (targetUrl) => {
        window.open(targetUrl || sponsor.link_url, "_blank", "noopener,noreferrer");
      },
    });
  };

  return (
    <div
      role="region"
      aria-label="Campus Partner"
      onClick={handleClick}
      className="group relative cursor-pointer overflow-hidden rounded-2xl border border-sage-200 bg-gradient-to-r from-primary-50 via-sage-50 to-primary-100 p-4 shadow-sm transition hover:shadow-md dark:border-ink-800 dark:from-ink-900 dark:via-ink-850 dark:to-ink-900"
    >
      <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          {sponsor.banner_image && (
            <img
              src={sponsor.banner_image}
              alt={sponsor.name}
              className="h-12 w-12 rounded-xl object-cover shadow-xs"
            />
          )}
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-primary-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-primary-800 dark:bg-primary-950 dark:text-primary-300">
                Campus Partner
              </span>
              <span className="text-[11px] text-ink-500">Sponsored</span>
            </div>
            <h4 className="mt-1 text-sm font-bold text-ink-900 group-hover:text-primary-700 dark:text-background dark:group-hover:text-primary-300">
              {sponsor.name}
            </h4>
            <p className="text-xs text-ink-600 dark:text-background-300">
              Verified campus offer for students. Tap to explore.
            </p>
          </div>
        </div>

        <button
          type="button"
          tabIndex={-1}
          className="shrink-0 rounded-xl bg-primary-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs transition group-hover:bg-primary-700"
        >
          Explore Deal →
        </button>
      </div>
    </div>
  );
}
