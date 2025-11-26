'use client';

import { useEffect, useMemo, useState } from 'react';
import { fetchGoogleReviews } from '@/lib/googleReviews';

const INITIAL_PAYLOAD = {
  properties: [],
  totalReviews: 0,
  totalProperties: 0,
  fetchedAt: null,
  appliedFilters: {}
};

const DEFAULT_FILTERS = {
  dateFrom: '',
  dateTo: '',
  category: '',
  channel: '',
  minRating: '0'
};

const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'rating-desc', label: 'Rating: high to low' },
  { value: 'rating-asc', label: 'Rating: low to high' },
  { value: 'category-desc', label: 'Category score' }
];

const STORAGE_KEY = 'flex-living-approvals';

const formatDate = (value, withTime = true) => {
  if (!value) return '—';
  const options = withTime
    ? { dateStyle: 'medium', timeStyle: 'short' }
    : { month: 'short', day: 'numeric' };
  return new Intl.DateTimeFormat('en-GB', options).format(new Date(value));
};

const buildReviewKey = (review) =>
  `${review.listingId}-${review.guest}-${review.submittedAt}-${review.review.slice(0, 12)}`;

const mapFiltersToQuery = (filters) => {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (key === 'minRating') {
      const numeric = Number(value);
      if (!Number.isNaN(numeric) && numeric > 0) {
        params.set(key, numeric.toString());
      }
      return;
    }
    if (value) {
      params.set(key, value);
    }
  });
  return params.toString();
};

const computeCategoryAverages = (reviews = []) => {
  const totals = new Map();
  reviews.forEach((review) => {
    Object.entries(review.categories).forEach(([category, rating]) => {
      if (typeof rating !== 'number') return;
      const existing = totals.get(category) ?? { sum: 0, count: 0 };
      totals.set(category, { sum: existing.sum + rating, count: existing.count + 1 });
    });
  });

  return Array.from(totals.entries())
    .map(([category, { sum, count }]) => ({
      category,
      average: Number((sum / count).toFixed(2))
    }))
    .sort((a, b) => b.average - a.average);
};

export default function DashboardPage() {
  const [payload, setPayload] = useState(INITIAL_PAYLOAD);
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [sortBy, setSortBy] = useState('newest');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedListingId, setSelectedListingId] = useState('');
  const [approvalState, setApprovalState] = useState({});
  const [approvalsHydrated, setApprovalsHydrated] = useState(false);
  const [includeGoogle, setIncludeGoogle] = useState(false);
  const [googleReviews, setGoogleReviews] = useState(null);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [googleError, setGoogleError] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    async function loadData() {
      setLoading(true);
      setError(null);
      try {
        const query = mapFiltersToQuery(filters);
        const url = query ? `/api/reviews/hostaway?${query}` : '/api/reviews/hostaway';
        const response = await fetch(url, {
          cache: 'no-store',
          signal: controller.signal
        });
        if (!response.ok) {
          throw new Error(`Failed to load reviews (${response.status})`);
        }
        const data = await response.json();
        setPayload({
          properties: Array.isArray(data.properties) ? data.properties : [],
          totalReviews: data.totalReviews ?? 0,
          totalProperties: data.totalProperties ?? 0,
          fetchedAt: data.fetchedAt ?? null,
          appliedFilters: data.appliedFilters ?? {}
        });
      } catch (err) {
        if (err.name !== 'AbortError') {
          setError(err.message || 'Unable to load data');
          setPayload(INITIAL_PAYLOAD);
        }
      } finally {
        setLoading(false);
      }
    }
    loadData();
    return () => controller.abort();
  }, [filters]);

  useEffect(() => {
    if (!payload.properties.length) {
      setSelectedListingId('');
      return;
    }
    if (!selectedListingId) {
      setSelectedListingId(payload.properties[0].listingId);
      return;
    }
    const stillExists = payload.properties.some((property) => property.listingId === selectedListingId);
    if (!stillExists) {
      setSelectedListingId(payload.properties[0].listingId);
    }
  }, [payload.properties, selectedListingId]);

  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }
    try {
      const stored = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || '{}');
      setApprovalState(stored);
    } catch {
      setApprovalState({});
    } finally {
      setApprovalsHydrated(true);
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    async function loadGoogleReviews() {
      setGoogleLoading(true);
      setGoogleError(null);
      try {
        const data = await fetchGoogleReviews();
        if (!mounted) {
          return;
        }
        setGoogleReviews(data);
      } catch (err) {
        if (!mounted) {
          return;
        }
        setGoogleError(err?.message ?? 'Unable to fetch Google reviews.');
      } finally {
        if (mounted) {
          setGoogleLoading(false);
        }
      }
    }
    loadGoogleReviews();
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!approvalsHydrated || typeof window === 'undefined') {
      return;
    }
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(approvalState));
  }, [approvalState, approvalsHydrated]);

  const availableCategories = useMemo(() => {
    const set = new Set();
    payload.properties.forEach((property) => {
      property.reviews.forEach((review) => {
        Object.keys(review.categories).forEach((category) => set.add(category));
      });
    });
    return Array.from(set).sort();
  }, [payload.properties]);

  const selectedProperty = useMemo(
    () => payload.properties.find((property) => property.listingId === selectedListingId) ?? null,
    [payload.properties, selectedListingId]
  );

  const hostawayReviews = useMemo(() => {
    const baseReviews =
      selectedProperty?.reviews ?? payload.properties.flatMap((property) => property.reviews);
    return baseReviews.map((review) => ({ ...review, source: 'hostaway' }));
  }, [payload.properties, selectedProperty]);

  const mappedGoogleReviews = useMemo(() => {
    if (!googleReviews?.reviews?.length) {
      return [];
    }
    return googleReviews.reviews.map((review, index) => ({
      id: `google-${index}-${review.time ?? index}`,
      listingId: selectedProperty?.listingId ?? 'google',
      listingName: googleReviews.name ?? 'Google Reviews',
      guest: review.author ?? 'Google reviewer',
      review: review.text ?? '',
      rating: typeof review.rating === 'number' ? review.rating : null,
      categories: {},
      submittedAt:
        typeof review.time === 'number'
          ? new Date(review.time * 1000).toISOString()
          : new Date().toISOString(),
      source: 'google',
      approved: true
    }));
  }, [googleReviews, selectedProperty?.listingId]);

  const combinedReviews = useMemo(() => {
    if (!includeGoogle) {
      return hostawayReviews;
    }
    return [...hostawayReviews, ...mappedGoogleReviews];
  }, [hostawayReviews, mappedGoogleReviews, includeGoogle]);

  const sortedReviews = useMemo(() => {
    const reviewsCopy = [...combinedReviews];
    if (sortBy === 'rating-desc') {
      return reviewsCopy.sort((a, b) => (b.rating ?? -1) - (a.rating ?? -1));
    }
    if (sortBy === 'rating-asc') {
      return reviewsCopy.sort((a, b) => (a.rating ?? Number.MAX_SAFE_INTEGER) - (b.rating ?? Number.MAX_SAFE_INTEGER));
    }
    if (sortBy === 'category-desc') {
      const category = filters.category || availableCategories[0];
      if (!category) {
        return reviewsCopy;
      }
      const getScore = (review) => review.categories[category] ?? -1;
      return reviewsCopy.sort((a, b) => getScore(b) - getScore(a));
    }
    if (sortBy === 'oldest') {
      return reviewsCopy.sort(
        (a, b) => new Date(a.submittedAt).getTime() - new Date(b.submittedAt).getTime()
      );
    }
    return reviewsCopy.sort(
      (a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime()
    );
  }, [combinedReviews, sortBy, filters.category, availableCategories]);

  const propertyPerformance = useMemo(() => {
    if (!selectedProperty) {
      return null;
    }
    const categories = computeCategoryAverages(selectedProperty.reviews);
    return {
      listingName: selectedProperty.listingName,
      reviewCount: selectedProperty.reviewCount,
      averageRating: selectedProperty.averageRating ?? null,
      categories
    };
  }, [selectedProperty]);

  const ratingTrend = useMemo(() => {
    const map = new Map();
    sortedReviews.forEach((review) => {
      if (typeof review.rating !== 'number') {
        return;
      }
      const day = review.submittedAt.slice(0, 10);
      if (!map.has(day)) {
        map.set(day, []);
      }
      map.get(day).push(review.rating);
    });
    return Array.from(map.entries())
      .map(([day, ratings]) => ({
        day,
        average: ratings.reduce((sum, value) => sum + value, 0) / ratings.length
      }))
      .sort((a, b) => new Date(a.day).getTime() - new Date(b.day).getTime());
  }, [sortedReviews]);

  const ratingSparkline = useMemo(() => {
    if (!ratingTrend.length) {
      return null;
    }
    const values = ratingTrend.map((point) => point.average);
    const maxValue = Math.max(...values);
    const minValue = Math.min(...values);
    const range = maxValue - minValue || 1;
    const coordinates = ratingTrend.map((point, index) => {
      const x =
        ratingTrend.length === 1 ? 50 : (index / (ratingTrend.length - 1)) * 100;
      const y = 60 - ((point.average - minValue) / range) * 60;
      return {
        x,
        y,
        label: point.day,
        value: point.average
      };
    });
    return {
      coordinates,
      polyline: coordinates.map((coord) => `${coord.x},${coord.y}`).join(' '),
      min: minValue,
      max: maxValue
    };
  }, [ratingTrend]);

  const handleFilterChange = (field, value) => {
    setFilters((current) => ({ ...current, [field]: value }));
  };

  const handleResetFilters = () => {
    setFilters(DEFAULT_FILTERS);
  };

  const toggleApproval = (review) => {
    const key = buildReviewKey(review);
    setApprovalState((current) => ({ ...current, [key]: !current[key] }));
  };

  return (
    <section className="flex min-h-screen flex-col gap-8 p-8">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs uppercase text-brand-600">Flex Living</p>
          <h1 className="text-3xl font-semibold">Reviews Dashboard</h1>
          <p className="text-gray-600">
            Live Hostaway reviews with filters, trends, and approval workflow.
          </p>
        </div>
        <div className="text-right text-sm text-gray-500">
          <p>Fetched: {formatDate(payload.fetchedAt)}</p>
          {error && <p className="text-red-600">Error: {error}</p>}
        </div>
      </header>

      <section className="rounded-lg border border-dashed border-gray-200 p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
          <h2 className="text-lg font-semibold">Property selector</h2>
          <button
            type="button"
            className="rounded border border-brand-500 px-4 py-2 text-sm font-medium text-brand-700"
            onClick={() => {
              setSelectedListingId('');
              setApprovalState({});
            }}
          >
            Reset selection
          </button>
        </div>
        <select
          className="w-full rounded border border-gray-300 p-3"
          disabled={loading || !payload.properties.length}
          value={selectedListingId}
          onChange={(event) => setSelectedListingId(event.target.value)}
        >
          {!payload.properties.length && <option>Loading properties...</option>}
          {payload.properties.map((property) => (
            <option key={property.listingId} value={property.listingId}>
              {property.listingName} ({property.reviewCount} reviews)
            </option>
          ))}
        </select>
      </section>

      <section className="rounded-lg border border-dashed border-gray-200 p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
          <h2 className="text-lg font-semibold">Filters</h2>
          <button
            type="button"
            className="text-sm text-brand-700 underline-offset-4 hover:underline"
            onClick={handleResetFilters}
          >
            Reset filters
          </button>
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          <label className="flex flex-col gap-1 text-sm text-gray-600">
            Date from
            <input
              type="date"
              className="rounded border border-gray-300 p-2"
              value={filters.dateFrom}
              onChange={(event) => handleFilterChange('dateFrom', event.target.value)}
            />
          </label>
          <label className="flex flex-col gap-1 text-sm text-gray-600">
            Date to
            <input
              type="date"
              className="rounded border border-gray-300 p-2"
              value={filters.dateTo}
              onChange={(event) => handleFilterChange('dateTo', event.target.value)}
            />
          </label>
          <label className="flex flex-col gap-1 text-sm text-gray-600">
            Channel
            <select
              className="rounded border border-gray-300 p-2"
              value={filters.channel}
              onChange={(event) => handleFilterChange('channel', event.target.value)}
            >
              <option value="">All</option>
              <option value="hostaway">Hostaway</option>
            </select>
          </label>
          <label className="flex flex-col gap-1 text-sm text-gray-600">
            Category
            <select
              className="rounded border border-gray-300 p-2 capitalize"
              value={filters.category}
              onChange={(event) => handleFilterChange('category', event.target.value)}
            >
              <option value="">All</option>
              {(availableCategories.length ? availableCategories : ['cleanliness', 'communication', 'location']).map(
                (category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                )
              )}
            </select>
          </label>
          <label className="flex flex-col gap-2 text-sm text-gray-600">
            Minimum rating: <span className="font-semibold">{filters.minRating}</span>
            <input
              type="range"
              min="0"
              max="10"
              step="1"
              value={filters.minRating}
              onChange={(event) => handleFilterChange('minRating', event.target.value)}
            />
          </label>
          <div className="flex items-center gap-3 rounded border border-gray-200 p-3 text-sm text-gray-600">
            <label htmlFor="include-google" className="flex flex-1 flex-col gap-0.5">
              Include Google Reviews
              <span className="text-xs text-gray-500">
                Merge Google public reviews into the table view
              </span>
            </label>
            <input
              id="include-google"
              type="checkbox"
              className="h-4 w-4"
              disabled={googleLoading || !!googleError || !googleReviews?.reviews?.length}
              checked={includeGoogle}
              onChange={(event) => setIncludeGoogle(event.target.checked)}
            />
          </div>
        </div>
        {googleError && (
          <p className="mt-3 text-xs text-red-600">Google reviews unavailable: {googleError}</p>
        )}
      </section>

      <section className="rounded-lg border border-dashed border-gray-200 p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold">Property performance</h2>
            <p className="text-sm text-gray-500">
              {selectedProperty
                ? `Focusing on ${selectedProperty.listingName}`
                : 'Select a property to inspect averages'}
            </p>
          </div>
          <div className="text-right text-sm text-gray-500">
            <p>Reviews captured: {selectedProperty?.reviewCount ?? payload.totalReviews}</p>
            <p>Avg rating: {selectedProperty?.averageRating ?? '—'}</p>
          </div>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          <div className="rounded-lg border border-gray-100 bg-white p-4 shadow-sm">
            <p className="text-xs uppercase text-gray-500">Total reviews</p>
            <p className="text-2xl font-semibold">{payload.totalReviews}</p>
          </div>
          <div className="rounded-lg border border-gray-100 bg-white p-4 shadow-sm">
            <p className="text-xs uppercase text-gray-500">Tracked properties</p>
            <p className="text-2xl font-semibold">{payload.totalProperties}</p>
          </div>
          <div className="rounded-lg border border-gray-100 bg-white p-4 shadow-sm">
            <p className="text-xs uppercase text-gray-500">Selection avg rating</p>
            <p className="text-2xl font-semibold">{propertyPerformance?.averageRating ?? '—'}</p>
          </div>
        </div>
        <div className="mt-6">
          <p className="mb-2 text-xs uppercase text-gray-500">Category averages</p>
          <div className="space-y-3">
            {propertyPerformance?.categories?.length ? (
              propertyPerformance.categories.map((category) => (
                <div key={category.category} className="flex items-center gap-3">
                  <span className="w-32 text-sm font-medium capitalize">{category.category}</span>
                  <div className="h-2 flex-1 rounded-full bg-gray-200">
                    <div
                      className="h-full rounded-full bg-brand-500"
                      style={{ width: `${(category.average / 10) * 100}%` }}
                    />
                  </div>
                  <span className="w-10 text-right text-sm font-semibold">{category.average}</span>
                </div>
              ))
            ) : (
              <p className="text-sm text-gray-500">No category data yet.</p>
            )}
          </div>
        </div>
        {googleReviews && (
          <div className="mt-6 rounded-lg border border-gray-100 bg-white p-4 shadow-sm">
            <p className="text-xs uppercase text-gray-500">Google rating summary</p>
            {googleLoading ? (
              <p className="text-sm text-gray-500">Loading Google data…</p>
            ) : googleError ? (
              <p className="text-sm text-red-600">Unable to load Google reviews.</p>
            ) : (
              <div className="mt-3 flex items-center gap-4 text-sm text-gray-700">
                <span className="text-2xl font-semibold text-[#112211]">
                  {googleReviews?.averageRating ?? '—'}
                </span>
                <span className="text-gray-500">
                  Based on {googleReviews?.reviews?.length ?? 0} Google public reviews
                </span>
              </div>
            )}
          </div>
        )}
      </section>

      <section className="rounded-lg border border-dashed border-gray-200 p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Trends</h2>
          <p className="text-sm text-gray-500">
            Based on {selectedProperty ? selectedProperty.listingName : 'all listings'}
          </p>
        </div>
        <div className="grid gap-6 md:grid-cols-2">
          <div className="rounded-lg border border-gray-100 bg-white p-4 shadow-sm">
            <p className="text-xs uppercase text-gray-500">Rating over time</p>
            {ratingSparkline ? (
              <div className="mt-4 space-y-3">
                <svg
                  viewBox="0 0 100 60"
                  preserveAspectRatio="none"
                  className="h-32 w-full text-brand-500"
                >
                  <polyline
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    points={ratingSparkline.polyline}
                  />
                  {ratingSparkline.coordinates.map((coord) => (
                    <circle
                      key={coord.label}
                      cx={coord.x}
                      cy={coord.y}
                      r="1.5"
                      fill="currentColor"
                    >
                      <title>{`${formatDate(coord.label, false)} · ${coord.value.toFixed(2)}`}</title>
                    </circle>
                  ))}
                </svg>
                <div className="flex items-center justify-between text-xs text-gray-500">
                  <span>{formatDate(ratingTrend[0].day, false)}</span>
                  <span>Min {ratingSparkline.min.toFixed(1)}</span>
                  <span>Max {ratingSparkline.max.toFixed(1)}</span>
                  <span>{formatDate(ratingTrend[ratingTrend.length - 1].day, false)}</span>
                </div>
              </div>
            ) : (
              <p className="mt-4 text-sm text-gray-500">Not enough data.</p>
            )}
          </div>
          <div className="rounded-lg border border-gray-100 bg-white p-4 shadow-sm">
            <p className="text-xs uppercase text-gray-500">Category scores</p>
            <div className="mt-4 space-y-3">
              {(propertyPerformance?.categories ?? []).slice(0, 5).map((category) => (
                <div key={category.category} className="flex items-center justify-between text-sm">
                  <span className="capitalize text-gray-600">{category.category}</span>
                  <div className="flex items-center gap-2 text-gray-900">
                    <div className="h-2 w-24 rounded-full bg-gray-200">
                      <div
                        className="h-full rounded-full bg-brand-400"
                        style={{ width: `${(category.average / 10) * 100}%` }}
                      />
                    </div>
                    <span className="font-semibold">{category.average}</span>
                  </div>
                </div>
              ))}
              {!propertyPerformance?.categories?.length && (
                <p className="text-sm text-gray-500">Select a property to see category scores.</p>
              )}
            </div>
          </div>
        </div>
      </section>

      <section className="rounded-lg border border-dashed border-gray-200 p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold">Reviews table</h2>
            <p className="text-sm text-gray-500">
              Showing {sortedReviews.length} review{sortedReviews.length === 1 ? '' : 's'}{' '}
              {selectedProperty ? `for ${selectedProperty.listingName}` : 'across all properties'}.
            </p>
          </div>
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <span>Sort by</span>
            <select
              className="rounded border border-gray-300 p-2"
              value={sortBy}
              onChange={(event) => setSortBy(event.target.value)}
            >
              {SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead>
              <tr className="bg-gray-50 text-xs uppercase text-gray-500">
                <th className="px-4 py-3">Guest</th>
                <th className="px-4 py-3">Review</th>
                <th className="px-4 py-3">Rating</th>
                <th className="px-4 py-3">Categories</th>
                <th className="px-4 py-3">Submitted</th>
                <th className="px-4 py-3 text-center">Approve</th>
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr>
                  <td className="px-4 py-6 text-center text-gray-500" colSpan={6}>
                    Loading reviews...
                  </td>
                </tr>
              )}
              {!loading && sortedReviews.length === 0 && (
                <tr>
                  <td className="px-4 py-6 text-center text-gray-500" colSpan={6}>
                    No reviews match the current filters.
                  </td>
                </tr>
              )}
              {!loading &&
                sortedReviews.map((review) => {
                  const key = review.source === 'google' ? review.id : buildReviewKey(review);
                  const isGoogleReview = review.source === 'google';
                  const approved = isGoogleReview ? true : approvalState[key] ?? false;
                  return (
                    <tr key={key} className="border-t">
                      <td className="px-4 py-3 font-medium text-gray-900">
                        <div className="flex flex-col">
                          <span>{review.guest}</span>
                          <span className="text-xs text-gray-500">{review.listingName}</span>
                          <span
                            className={`mt-1 w-fit rounded-full border px-2 text-[10px] uppercase ${
                              isGoogleReview
                                ? 'border-yellow-500 text-yellow-700'
                                : 'border-brand-500 text-brand-700'
                            }`}
                          >
                            {isGoogleReview ? 'Google' : 'Hostaway'}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-gray-600">{review.review}</td>
                      <td className="px-4 py-3 font-semibold">{review.rating ?? '—'}</td>
                      <td className="px-4 py-3 text-xs text-gray-500">
                        {Object.entries(review.categories)
                          .map(([category, rating]) => `${category}: ${rating}`)
                          .join(' · ') || '—'}
                      </td>
                      <td className="px-4 py-3 text-gray-500">{formatDate(review.submittedAt)}</td>
                      <td className="px-4 py-3 text-center">
                        <button
                          type="button"
                          role="switch"
                          aria-checked={approved}
                          disabled={isGoogleReview}
                          className={`inline-flex h-6 w-12 items-center rounded-full border transition ${
                            approved
                              ? 'border-brand-600 bg-brand-500'
                              : 'border-gray-300 bg-gray-200'
                          }`}
                          onClick={() => toggleApproval(review)}
                        >
                          <span
                            className={`inline-block h-5 w-5 transform rounded-full bg-white transition ${
                              approved ? 'translate-x-6' : 'translate-x-1'
                            }`}
                          />
                        </button>
                        <p className="mt-1 text-xs text-gray-500">
                          {isGoogleReview ? 'Source: Google' : `approved: ${approved ? 'true' : 'false'}`}
                        </p>
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>
      </section>
    </section>
  );
}

