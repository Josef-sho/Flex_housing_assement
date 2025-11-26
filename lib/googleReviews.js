const GOOGLE_REVIEWS_ENDPOINT = '/api/reviews/google';

/**
 * Fetch Google reviews from the backend API route.
 * @returns {Promise<{name: string, averageRating: number | null, reviews: Array<{author: string, rating: number | null, text: string, time: number | null}>}>}
 */
export async function fetchGoogleReviews() {
  const response = await fetch(GOOGLE_REVIEWS_ENDPOINT, {
    cache: 'no-store'
  });

  if (!response.ok) {
    throw new Error(`Failed to load Google reviews (${response.status})`);
  }

  const payload = await response.json();
  if (payload.status !== 'success') {
    throw new Error(payload.message ?? 'Unable to load Google reviews.');
  }

  const data = payload.data ?? {};

  return {
    name: data.name ?? 'Unknown property',
    averageRating: data.averageRating ?? null,
    reviews: Array.isArray(data.reviews) ? data.reviews : []
  };
}

