const PLACE_ID = 'ChIJ_R7u-6QcdkgR_TvWQJZsm3k';
const GOOGLE_FIELDS = ['name', 'rating', 'reviews'];
const CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour

let cache = {
  timestamp: 0,
  data: null
};

const buildPlacesUrl = (apiKey) => {
  const url = new URL('https://maps.googleapis.com/maps/api/place/details/json');
  url.searchParams.set('place_id', PLACE_ID);
  url.searchParams.set('fields', GOOGLE_FIELDS.join(','));
  url.searchParams.set('key', apiKey);
  return url.toString();
};

const normalizeReviews = (reviews = []) => {
  if (!Array.isArray(reviews)) {
    return [];
  }

  return reviews.map((review) => ({
    author: review?.author_name ?? 'Anonymous guest',
    rating: review?.rating ?? null,
    text: review?.text ?? '',
    time: review?.time ?? null
  }));
};

export async function GET() {
  const apiKey = process.env.GOOGLE_PLACES_KEY;

  if (!apiKey) {
    return Response.json(
      { status: 'error', message: 'Missing GOOGLE_PLACES_KEY environment variable.' },
      { status: 500 }
    );
  }

  try {
    const now = Date.now();
    if (cache.data && now - cache.timestamp < CACHE_TTL_MS) {
      return Response.json(cache.data);
    }

    const response = await fetch(buildPlacesUrl(apiKey));
    if (!response.ok) {
      return Response.json(
        { status: 'error', message: `Google Places request failed (${response.status}).` },
        { status: response.status }
      );
    }

    const payload = await response.json();
    if (payload.status && payload.status !== 'OK') {
      return Response.json(
        { status: 'error', message: payload.error_message ?? `Google API status: ${payload.status}` },
        { status: 502 }
      );
    }

    const result = payload.result ?? {};
    const normalizedReviews = normalizeReviews(result.reviews);

    if (!normalizedReviews.length) {
      return Response.json({
        status: 'success',
        data: {
          name: result.name ?? 'Unknown property',
          averageRating: result.rating ?? null,
          reviews: [],
          note: 'No Google reviews available for this property.'
        }
      });
    }

    const payloadToCache = {
      status: 'success',
      data: {
        name: result.name ?? 'Unknown property',
        averageRating: result.rating ?? null,
        reviews: normalizedReviews
      }
    };

    cache = {
      timestamp: Date.now(),
      data: payloadToCache
    };

    return Response.json(payloadToCache);
  } catch (error) {
    return Response.json(
      { status: 'error', message: error?.message ?? 'Unexpected error contacting Google Places.' },
      { status: 500 }
    );
  }
}

