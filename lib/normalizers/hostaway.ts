type RawReviewCategory = {
  category?: string;
  rating?: number | null;
};

export type HostawayReviewRaw = {
  id?: number | string;
  listingName?: string;
  channel?: string;
  type?: string;
  rating?: number | null;
  publicReview?: string;
  reviewCategory?: RawReviewCategory[];
  submittedAt?: string;
  guestName?: string;
};

export type NormalizedHostawayReview = {
  listingName: string;
  listingId: string;
  channel: string;
  type: string;
  rating: number | null;
  categories: Record<string, number>;
  review: string;
  submittedAt: string;
  guest: string;
};

export type PropertyReviewGroup = {
  listingName: string;
  listingId: string;
  channel: string;
  reviewCount: number;
  averageRating: number | null;
  latestReviewAt: string | null;
  reviews: NormalizedHostawayReview[];
};

const DEFAULT_CHANNEL = 'hostaway';
const DEFAULT_LISTING = 'Unknown listing';
const DEFAULT_GUEST = 'Unknown guest';
const FALLBACK_LISTING_ID = 'listing';

const slugify = (value: string, fallback?: string | number) => {
  const slug = value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  if (slug) {
    return slug;
  }
  if (fallback !== undefined && fallback !== null) {
    return `${FALLBACK_LISTING_ID}-${fallback}`;
  }
  return FALLBACK_LISTING_ID;
};

const toIsoString = (value?: string) => {
  const parsed = value ? Date.parse(value) : Number.NaN;
  if (Number.isNaN(parsed)) {
    return new Date().toISOString();
  }
  return new Date(parsed).toISOString();
};

const normalizeCategories = (categories?: RawReviewCategory[]) => {
  if (!Array.isArray(categories)) {
    return {};
  }
  return categories.reduce<Record<string, number>>((acc, entry) => {
    const key = entry?.category?.trim();
    const rating = typeof entry?.rating === 'number' ? entry.rating : null;
    if (!key || rating === null) {
      return acc;
    }
    acc[key] = rating;
    return acc;
  }, {});
};

export const normalizeHostawayReview = (raw: HostawayReviewRaw): NormalizedHostawayReview => {
  const listingName = (raw?.listingName ?? DEFAULT_LISTING).toString().trim() || DEFAULT_LISTING;
  return {
    listingName,
    listingId: slugify(listingName, raw?.id),
    channel: (raw?.channel ?? DEFAULT_CHANNEL).toString(),
    type: (raw?.type ?? 'guest-to-host').toString(),
    rating: typeof raw?.rating === 'number' ? raw.rating : null,
    categories: normalizeCategories(raw?.reviewCategory),
    review: (raw?.publicReview ?? '').toString(),
    submittedAt: toIsoString(raw?.submittedAt),
    guest: (raw?.guestName ?? DEFAULT_GUEST).toString()
  };
};

export const groupReviewsByProperty = (
  reviews: NormalizedHostawayReview[]
): PropertyReviewGroup[] => {
  const grouped = new Map<
    string,
    { listingName: string; channel: string; reviews: NormalizedHostawayReview[] }
  >();

  reviews.forEach((review) => {
    const current = grouped.get(review.listingId);
    if (current) {
      current.reviews.push(review);
      return;
    }
    grouped.set(review.listingId, {
      listingName: review.listingName,
      channel: review.channel,
      reviews: [review]
    });
  });

  return Array.from(grouped.entries())
    .map<PropertyReviewGroup>(([listingId, data]) => {
      const sortedReviews = [...data.reviews].sort((a, b) =>
        a.submittedAt > b.submittedAt ? -1 : 1
      );
      const numericRatings = sortedReviews
        .map((review) => review.rating)
        .filter((value): value is number => typeof value === 'number');
      const averageRating = numericRatings.length
        ? Number(
            (numericRatings.reduce((sum, rating) => sum + rating, 0) / numericRatings.length).toFixed(
              2
            )
          )
        : null;

      return {
        listingId,
        listingName: data.listingName,
        channel: data.channel,
        reviewCount: sortedReviews.length,
        averageRating,
        latestReviewAt: sortedReviews[0]?.submittedAt ?? null,
        reviews: sortedReviews
      };
    })
    .sort((a, b) => a.listingName.localeCompare(b.listingName));
};
