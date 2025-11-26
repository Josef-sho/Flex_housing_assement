'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { Star, TrendingUp, BarChart3, Filter, Calendar } from 'lucide-react';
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

const NAV_LINKS = [
  { label: 'Flex Living', href: '/' },
  { label: 'All listings', href: '/dashboard' },
  { label: 'About Us', href: '#' },
  { label: 'Contact Us', href: '#' }
];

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

function HeaderNav() {
  return (
    <header className="bg-white shadow-sm border-b border-gray-100">
      <div className="mx-auto flex w-full max-w-7xl items-center justify-between px-6 py-4">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-[#0C3D36] text-white font-semibold">
            FL
          </div>
          <span className="text-lg font-semibold text-[#0C3D36]">Flex Living</span>
        </div>
        <nav className="flex items-center gap-6 text-sm font-medium text-[#0C3D36]">
          {NAV_LINKS.map((link) => (
            <Link key={link.label} href={link.href} className="hover:text-[#1a4a40]">
              {link.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}

function StatCard({ icon: Icon, label, value, subtitle }) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between mb-3">
        <div className="p-2 bg-[#0C3D36]/10 rounded-lg">
          <Icon className="w-5 h-5 text-[#0C3D36]" />
        </div>
      </div>
      <p className="text-sm text-gray-600 mb-1">{label}</p>
      <p className="text-3xl font-semibold text-[#112211]">{value}</p>
      {subtitle && <p className="text-xs text-gray-500 mt-1">{subtitle}</p>}
    </div>
  );
}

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
    <div className="min-h-screen bg-white">
      <HeaderNav />
      
      <main className="max-w-7xl mx-auto px-6 py-8 space-y-8">
        {/* Page Header */}
        <div className="flex flex-wrap items-start justify-between gap-4 pb-6 border-b border-gray-200">
          <div>
            <h1 className="text-3xl font-semibold text-[#112211] mb-2">Reviews Dashboard</h1>
            <p className="text-gray-600">
              Live Hostaway reviews with filters, trends, and approval workflow.
            </p>
          </div>
          <div className="text-right text-sm text-gray-500">
            <p className="flex items-center gap-2">
              <Calendar className="w-4 h-4" />
              Fetched: {formatDate(payload.fetchedAt)}
            </p>
            {error && <p className="text-red-600 mt-1">Error: {error}</p>}
          </div>
        </div>

        {/* Property Selector */}
        <section className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
            <div className="flex items-center gap-3">
              <h2 className="text-xl font-semibold text-[#112211]">Property Selector</h2>
              {selectedListingId && (
                <Link
                  href={`/property/${selectedListingId}`}
                  target="_blank"
                  className="text-sm font-medium text-[#0C3D36] underline hover:no-underline"
                >
                  View public page
                </Link>
              )}
            </div>
            <button
              type="button"
              className="px-4 py-2 text-sm font-medium text-[#0C3D36] border border-[#0C3D36] rounded-lg hover:bg-[#0C3D36] hover:text-white transition-colors"
              onClick={() => {
                setSelectedListingId('');
                setApprovalState({});
              }}
            >
              Reset selection
            </button>
          </div>
          <select
            className="w-full rounded-lg border border-gray-300 px-4 py-3 text-[#112211] focus:outline-none focus:ring-2 focus:ring-[#0C3D36] focus:border-transparent"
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

        {/* Filters */}
        <section className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
            <div className="flex items-center gap-2">
              <Filter className="w-5 h-5 text-[#0C3D36]" />
              <h2 className="text-xl font-semibold text-[#112211]">Filters</h2>
            </div>
            <button
              type="button"
              className="text-sm font-semibold text-[#0C3D36] underline hover:no-underline"
              onClick={handleResetFilters}
            >
              Reset filters
            </button>
          </div>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            <label className="flex flex-col gap-2">
              <span className="text-sm font-medium text-gray-700">Date from</span>
              <input
                type="date"
                className="rounded-lg border border-gray-300 px-4 py-2 focus:outline-none focus:ring-2 focus:ring-[#0C3D36] focus:border-transparent"
                value={filters.dateFrom}
                onChange={(event) => handleFilterChange('dateFrom', event.target.value)}
              />
            </label>
            <label className="flex flex-col gap-2">
              <span className="text-sm font-medium text-gray-700">Date to</span>
              <input
                type="date"
                className="rounded-lg border border-gray-300 px-4 py-2 focus:outline-none focus:ring-2 focus:ring-[#0C3D36] focus:border-transparent"
                value={filters.dateTo}
                onChange={(event) => handleFilterChange('dateTo', event.target.value)}
              />
            </label>
            <label className="flex flex-col gap-2">
              <span className="text-sm font-medium text-gray-700">Channel</span>
              <select
                className="rounded-lg border border-gray-300 px-4 py-2 focus:outline-none focus:ring-2 focus:ring-[#0C3D36] focus:border-transparent"
                value={filters.channel}
                onChange={(event) => handleFilterChange('channel', event.target.value)}
              >
                <option value="">All</option>
                <option value="hostaway">Hostaway</option>
              </select>
            </label>
            <label className="flex flex-col gap-2">
              <span className="text-sm font-medium text-gray-700">Category</span>
              <select
                className="rounded-lg border border-gray-300 px-4 py-2 capitalize focus:outline-none focus:ring-2 focus:ring-[#0C3D36] focus:border-transparent"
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
            <label className="flex flex-col gap-2">
              <span className="text-sm font-medium text-gray-700">
                Minimum rating: <span className="font-semibold text-[#112211]">{filters.minRating}</span>
              </span>
              <input
                type="range"
                min="0"
                max="10"
                step="1"
                value={filters.minRating}
                onChange={(event) => handleFilterChange('minRating', event.target.value)}
                className="w-full accent-[#0C3D36]"
              />
            </label>
            <div className="flex items-center gap-3 rounded-lg border border-gray-200 p-4">
              <input
                id="include-google"
                type="checkbox"
                className="h-4 w-4 accent-[#0C3D36]"
                disabled={googleLoading || !!googleError || !googleReviews?.reviews?.length}
                checked={includeGoogle}
                onChange={(event) => setIncludeGoogle(event.target.checked)}
              />
              <label htmlFor="include-google" className="flex flex-1 flex-col gap-0.5 text-sm">
                <span className="font-medium text-gray-700">Include Google Reviews</span>
                <span className="text-xs text-gray-500">
                  Merge Google public reviews into the table view
                </span>
              </label>
            </div>
          </div>
          {googleError && (
            <p className="mt-3 text-sm text-red-600">Google reviews unavailable: {googleError}</p>
          )}
        </section>

        {/* Property Performance Stats */}
        <section>
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-xl font-semibold text-[#112211]">Property Performance</h2>
              <p className="text-sm text-gray-600 mt-1">
                {selectedProperty
                  ? `Focusing on ${selectedProperty.listingName}`
                  : 'Select a property to inspect averages'}
              </p>
            </div>
          </div>
          
          <div className="grid gap-6 md:grid-cols-3 mb-8">
            <StatCard
              icon={BarChart3}
              label="Total Reviews"
              value={payload.totalReviews}
              subtitle="Across all properties"
            />
            <StatCard
              icon={TrendingUp}
              label="Tracked Properties"
              value={payload.totalProperties}
              subtitle="Active listings"
            />
            <StatCard
              icon={Star}
              label="Average Rating"
              value={propertyPerformance?.averageRating ?? '—'}
              subtitle={selectedProperty ? selectedProperty.listingName : 'All properties'}
            />
          </div>

          {/* Category Averages */}
          <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
            <h3 className="text-lg font-semibold text-[#112211] mb-4">Category Averages</h3>
            <div className="space-y-4">
              {propertyPerformance?.categories?.length ? (
                propertyPerformance.categories.map((category) => (
                  <div key={category.category} className="flex items-center gap-4">
                    <span className="w-32 text-sm font-medium capitalize text-gray-700">{category.category}</span>
                    <div className="h-3 flex-1 rounded-full bg-gray-100">
                      <div
                        className="h-full rounded-full bg-[#0C3D36] transition-all"
                        style={{ width: `${(category.average / 10) * 100}%` }}
                      />
                    </div>
                    <span className="w-12 text-right text-sm font-semibold text-[#112211]">{category.average}</span>
                  </div>
                ))
              ) : (
                <p className="text-sm text-gray-500">No category data yet.</p>
              )}
            </div>
          </div>

          {/* Google Reviews Summary */}
          {googleReviews && (
            <div className="mt-6 bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
              <h3 className="text-lg font-semibold text-[#112211] mb-3">Google Rating Summary</h3>
              {googleLoading ? (
                <p className="text-sm text-gray-500">Loading Google data…</p>
              ) : googleError ? (
                <p className="text-sm text-red-600">Unable to load Google reviews.</p>
              ) : (
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-2">
                    <Star className="w-6 h-6 fill-[#FFB100] text-[#FFB100]" />
                    <span className="text-3xl font-semibold text-[#112211]">
                      {googleReviews?.averageRating ?? '—'}
                    </span>
                  </div>
                  <span className="text-gray-600">
                    Based on {googleReviews?.reviews?.length ?? 0} Google public reviews
                  </span>
                </div>
              )}
            </div>
          )}
        </section>

        {/* Trends */}
        <section className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-semibold text-[#112211]">Trends</h2>
            <p className="text-sm text-gray-600">
              Based on {selectedProperty ? selectedProperty.listingName : 'all listings'}
            </p>
          </div>
          <div className="grid gap-6 md:grid-cols-2">
            {/* Rating Over Time */}
            <div className="bg-gray-50 rounded-lg p-6">
              <h3 className="text-sm font-semibold text-gray-700 mb-4">Rating Over Time</h3>
              {ratingSparkline ? (
                <div className="space-y-4">
                  <svg
                    viewBox="0 0 100 60"
                    preserveAspectRatio="none"
                    className="h-32 w-full text-[#0C3D36]"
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
                        r="2"
                        fill="currentColor"
                      >
                        <title>{`${formatDate(coord.label, false)} · ${coord.value.toFixed(2)}`}</title>
                      </circle>
                    ))}
                  </svg>
                  <div className="flex items-center justify-between text-xs text-gray-600">
                    <span>{formatDate(ratingTrend[0].day, false)}</span>
                    <span>Min {ratingSparkline.min.toFixed(1)}</span>
                    <span>Max {ratingSparkline.max.toFixed(1)}</span>
                    <span>{formatDate(ratingTrend[ratingTrend.length - 1].day, false)}</span>
                  </div>
                </div>
              ) : (
                <p className="text-sm text-gray-500">Not enough data.</p>
              )}
            </div>

            {/* Category Scores */}
            <div className="bg-gray-50 rounded-lg p-6">
              <h3 className="text-sm font-semibold text-gray-700 mb-4">Category Scores</h3>
              <div className="space-y-3">
                {(propertyPerformance?.categories ?? []).slice(0, 5).map((category) => (
                  <div key={category.category} className="flex items-center justify-between">
                    <span className="capitalize text-sm text-gray-700">{category.category}</span>
                    <div className="flex items-center gap-2">
                      <div className="h-2 w-24 rounded-full bg-gray-200">
                        <div
                          className="h-full rounded-full bg-[#0C3D36]"
                          style={{ width: `${(category.average / 10) * 100}%` }}
                        />
                      </div>
                      <span className="font-semibold text-sm text-[#112211] w-8 text-right">{category.average}</span>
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

        {/* Reviews Table */}
        <section className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="p-6 border-b border-gray-200">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-semibold text-[#112211]">Reviews Table</h2>
                <p className="text-sm text-gray-600 mt-1">
                  Showing {sortedReviews.length} review{sortedReviews.length === 1 ? '' : 's'}{' '}
                  {selectedProperty ? `for ${selectedProperty.listingName}` : 'across all properties'}.
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-sm text-gray-600">Sort by</span>
                <select
                  className="rounded-lg border border-gray-300 px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#0C3D36] focus:border-transparent"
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
          </div>
          
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px]">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Guest</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Review</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Rating</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Categories</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Submitted</th>
                  <th className="px-6 py-4 text-center text-xs font-semibold text-gray-700 uppercase tracking-wider">Approve</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {loading && (
                  <tr>
                    <td className="px-6 py-8 text-center text-gray-500" colSpan={6}>
                      Loading reviews...
                    </td>
                  </tr>
                )}
                {!loading && sortedReviews.length === 0 && (
                  <tr>
                    <td className="px-6 py-8 text-center text-gray-500" colSpan={6}>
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
                      <tr key={key} className="hover:bg-gray-50 transition-colors">
                        <td className="px-6 py-4">
                          <div className="flex flex-col gap-1">
                            <span className="font-medium text-[#112211]">{review.guest}</span>
                            <span className="text-sm text-gray-600">{review.listingName}</span>
                            <span
                              className={`mt-1 w-fit rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                                isGoogleReview
                                  ? 'bg-yellow-100 text-yellow-700'
                                  : 'bg-[#0C3D36]/10 text-[#0C3D36]'
                              }`}
                            >
                              {isGoogleReview ? 'Google' : 'Hostaway'}
                            </span>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-700 max-w-md">
                          <div className="line-clamp-3">{review.review}</div>
                        </td>
                        <td className="px-6 py-4">
                          <span className="font-semibold text-[#112211]">{review.rating ?? '—'}</span>
                        </td>
                        <td className="px-6 py-4 text-xs text-gray-600">
                          <div className="max-w-xs">
                            {Object.entries(review.categories)
                              .map(([category, rating]) => `${category}: ${rating}`)
                              .join(' · ') || '—'}
                          </div>
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-600 whitespace-nowrap">
                          {formatDate(review.submittedAt)}
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex flex-col items-center gap-2">
                            <button
                              type="button"
                              role="switch"
                              aria-checked={approved}
                              disabled={isGoogleReview}
                              className={`inline-flex h-6 w-12 items-center rounded-full border transition ${
                                approved
                                  ? 'border-[#0C3D36] bg-[#0C3D36]'
                                  : 'border-gray-300 bg-gray-200'
                              } ${isGoogleReview ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
                              onClick={() => !isGoogleReview && toggleApproval(review)}
                            >
                              <span
                                className={`inline-block h-5 w-5 transform rounded-full bg-white transition ${
                                  approved ? 'translate-x-6' : 'translate-x-1'
                                }`}
                              />
                            </button>
                            <p className="text-[10px] text-gray-500">
                              {isGoogleReview ? 'Google' : approved ? 'Approved' : 'Pending'}
                            </p>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </div>
  );
}