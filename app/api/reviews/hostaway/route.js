import hostawayPayload from '@/mock-data/reviews.json';
import {
  filterReviews,
  groupByListing,
  normalizeReview,
  parseHostawayReviews
} from '@/lib/services/reviews';

const parseNumericParam = (value) => {
  if (value === null || value === undefined || value === '') {
    return undefined;
  }
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
};

export async function GET(request) {
  const url = request?.url ? new URL(request.url) : null;
  const params = url ? url.searchParams : new URLSearchParams();

  const rawReviews = parseHostawayReviews(hostawayPayload);
  const normalized = rawReviews.map((review) => normalizeReview(review));

  const appliedFilters = {
    listingId: params.get('listingId') ?? undefined,
    channel: params.get('channel') ?? undefined,
    category: params.get('category') ?? undefined,
    type: params.get('type') ?? undefined,
    minRating: parseNumericParam(params.get('minRating')),
    maxRating: parseNumericParam(params.get('maxRating')),
    search: params.get('search') ?? undefined,
    dateFrom: params.get('dateFrom') ?? undefined,
    dateTo: params.get('dateTo') ?? undefined
  };

  const filteredReviews = filterReviews({ reviews: normalized, ...appliedFilters });
  const properties = groupByListing(filteredReviews);

  return Response.json({
    source: 'hostaway',
    fetchedAt: new Date().toISOString(),
    totalProperties: properties.length,
    totalReviews: filteredReviews.length,
    properties,
    appliedFilters: Object.fromEntries(
      Object.entries(appliedFilters).filter(
        ([, value]) => value !== undefined && value !== null && value !== ''
      )
    )
  });
}
