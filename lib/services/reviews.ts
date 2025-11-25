import {
  groupReviewsByProperty,
  HostawayReviewRaw,
  NormalizedHostawayReview,
  normalizeHostawayReview,
  PropertyReviewGroup
} from '@/lib/normalizers/hostaway';

type HostawayEnvelope = {
  result?: HostawayReviewRaw[];
};

export type FilterReviewsOptions = {
  reviews: NormalizedHostawayReview[];
  listingId?: string | null;
  channel?: string | null;
  type?: string | null;
  category?: string | null;
  minRating?: number | null;
  maxRating?: number | null;
  search?: string | null;
  dateFrom?: string | null;
  dateTo?: string | null;
};

const toTimestamp = (value?: string | null) => {
  if (!value) {
    return null;
  }
  const parsed = Date.parse(value);
  return Number.isNaN(parsed) ? null : parsed;
};

const toNormalizedSearch = (value?: string | null) => {
  if (!value) {
    return null;
  }
  const trimmed = value.trim().toLowerCase();
  return trimmed.length ? trimmed : null;
};

export const parseHostawayReviews = (rawData: unknown): HostawayReviewRaw[] => {
  if (!rawData) {
    return [];
  }

  if (Array.isArray(rawData)) {
    return rawData as HostawayReviewRaw[];
  }

  if (typeof rawData === 'object' && rawData !== null) {
    const envelope = rawData as HostawayEnvelope;
    if (Array.isArray(envelope.result)) {
      return envelope.result;
    }
  }

  return [];
};

export const normalizeReview = (review: HostawayReviewRaw): NormalizedHostawayReview =>
  normalizeHostawayReview(review);

export const groupByListing = (reviews: NormalizedHostawayReview[]): PropertyReviewGroup[] =>
  groupReviewsByProperty(reviews);

export const filterReviews = ({
  reviews,
  listingId,
  channel,
  category,
  type,
  minRating,
  maxRating,
  search,
  dateFrom,
  dateTo
}: FilterReviewsOptions): NormalizedHostawayReview[] => {
  const normalizedSearch = toNormalizedSearch(search);
  const normalizedCategoryFilter = toNormalizedSearch(category);
  const minRatingValue = typeof minRating === 'number' ? minRating : null;
  const maxRatingValue = typeof maxRating === 'number' ? maxRating : null;
  const fromTs = toTimestamp(dateFrom);
  const toTs = toTimestamp(dateTo);

  return reviews.filter((review) => {
    if (listingId && review.listingId !== listingId) {
      return false;
    }
    if (channel && review.channel !== channel) {
      return false;
    }
    if (type && review.type !== type) {
      return false;
    }
    if (
      normalizedCategoryFilter &&
      !Object.keys(review.categories).some(
        (key) => key.toLowerCase() === normalizedCategoryFilter
      )
    ) {
      return false;
    }
    if (
      minRatingValue !== null &&
      (typeof review.rating !== 'number' || review.rating < minRatingValue)
    ) {
      return false;
    }
    if (
      maxRatingValue !== null &&
      (typeof review.rating !== 'number' || review.rating > maxRatingValue)
    ) {
      return false;
    }

    const submittedTs = toTimestamp(review.submittedAt);
    if (fromTs !== null && (submittedTs === null || submittedTs < fromTs)) {
      return false;
    }
    if (toTs !== null && (submittedTs === null || submittedTs > toTs)) {
      return false;
    }

    if (normalizedSearch) {
      const haystack = [
        review.review,
        review.guest,
        review.listingName,
        ...Object.keys(review.categories)
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(normalizedSearch)) {
        return false;
      }
    }

    return true;
  });
};

