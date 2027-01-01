import { useState } from "react";
import type { ListingImage } from "../../types";

interface ImageGalleryProps {
  title: string;
  images: ListingImage[];
  coverImage: string | null;
}

export function ImageGallery({ title, images, coverImage }: ImageGalleryProps) {
  const urls =
    images.length > 0
      ? images.map((img) => img.image)
      : coverImage
        ? [coverImage]
        : [];

  const [selectedIndex, setSelectedIndex] = useState(0);
  const activeUrl = urls[selectedIndex] ?? urls[0] ?? null;

  if (!activeUrl) {
    return (
      <div className="flex aspect-[4/3] w-full flex-col items-center justify-center rounded-2xl border border-sage-200 bg-sage-50 p-6 text-center text-ink-500 dark:border-ink-800 dark:bg-ink-900">
        <p className="text-sm font-medium">No photos uploaded for this item</p>
        <p className="mt-1 text-xs">
          Protected by CampKart Handover Code verification at pickup
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="aspect-[4/3] w-full overflow-hidden rounded-2xl border border-sage-200 bg-white dark:border-ink-800 dark:bg-ink-900">
        <img
          src={activeUrl}
          alt={`${title} - view ${selectedIndex + 1}`}
          className="h-full w-full object-contain"
        />
      </div>

      {urls.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {urls.map((url, idx) => (
            <button
              key={url + idx}
              type="button"
              onClick={() => setSelectedIndex(idx)}
              className={`relative h-16 w-20 shrink-0 overflow-hidden rounded-xl border-2 transition ${
                idx === selectedIndex
                  ? "border-primary-500 ring-2 ring-primary-500/30"
                  : "border-sage-200 opacity-75 hover:opacity-100 dark:border-ink-700"
              }`}
              aria-label={`Select photo ${idx + 1}`}
            >
              <img
                src={url}
                alt={`${title} thumbnail ${idx + 1}`}
                className="h-full w-full object-cover"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
