'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';

const STORAGE_KEY = 'flex-living-approvals';

const formatDate = (value) => {
  if (!value) return '—';
  return new Intl.DateTimeFormat('en-GB', {
    dateStyle: 'medium'
  }).format(new Date(value));
};

const buildReviewKey = (review) =>
  `${review.listingId}-${review.guest}-${review.submittedAt}-${review.review.slice(0, 12)}`;

const computeCategoryAverages = (reviews = []) => {
  const totals = new Map();
  reviews.forEach((review) => {
    Object.entries(review.categories).forEach(([category, rating]) => {
      if (typeof rating !== 'number') return;
      const existing = totals.get(category) ?? { sum: 0, count: 0 };
      totals.set(category, {
        sum: existing.sum + rating,
        count: existing.count + 1
      });
    });
  });
  return Array.from(totals.entries())
    .map(([category, { sum, count }]) => ({
      category,
      average: Number((sum / count).toFixed(2))
    }))
    .sort((a, b) => b.average - a.average);
};

export default function PropertyReviewsPage({ params }) {
  const listingId = decodeURIComponent(params.id);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [propertyMeta, setPropertyMeta] = useState(null);
  const [approvals, setApprovals] = useState({});

  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }
    try {
      const stored = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || '{}');
      setApprovals(stored);
    } catch {
      setApprovals({});
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    async function loadPropertyReviews() {
      setLoading(true);
      setError(null);
      try {
        const response = await fetch(`/api/reviews/hostaway?listingId=${listingId}`, {
          cache: 'no-store',
          signal: controller.signal
        });
        if (!response.ok) {
          throw new Error(`Unable to fetch reviews (${response.status})`);
        }
        const data = await response.json();
        const property = (data.properties || []).find((entry) => entry.listingId === listingId) ?? null;
        setPropertyMeta(property);
        setReviews(property?.reviews ?? []);
      } catch (err) {
        if (err.name !== 'AbortError') {
          setError(err.message || 'Something went wrong');
        }
      } finally {
        setLoading(false);
      }
    }
    loadPropertyReviews();
    return () => controller.abort();
  }, [listingId]);

  const approvedReviews = useMemo(
    () => reviews.filter((review) => approvals[buildReviewKey(review)]),
    [reviews, approvals]
  );

  const categoryAverages = useMemo(() => computeCategoryAverages(approvedReviews), [approvedReviews]);

  return (
    <section className="flex min-h-screen flex-col gap-8 bg-gray-50 p-8">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs uppercase text-brand-600">Flex Living</p>
          <h1 className="text-3xl font-semibold">{propertyMeta?.listingName ?? 'Property Reviews'}</h1>
          <p className="text-gray-600">
            Curated guest feedback surfaced for prospective bookings. Only approved reviews appear here.
          </p>
        </div>
        <Link href="/dashboard" className="text-sm text-brand-700 underline-offset-4 hover:underline">
          Back to dashboard
        </Link>
      </header>

      {error && (
        <div className="rounded border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>
      )}

      <section className="rounded-2xl bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs uppercase text-gray-500">Average rating</p>
            <p className="text-4xl font-semibold">
              {propertyMeta?.averageRating ? Number(propertyMeta.averageRating).toFixed(1) : '—'}
            </p>
          </div>
          <div>
            <p className="text-xs uppercase text-gray-500">Approved reviews</p>
            <p className="text-4xl font-semibold">{approvedReviews.length}</p>
          </div>
          <div>
            <p className="text-xs uppercase text-gray-500">Total submissions</p>
            <p className="text-4xl font-semibold">{propertyMeta?.reviewCount ?? 0}</p>
          </div>
        </div>
        <div className="mt-6 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {categoryAverages.length ? (
            categoryAverages.map((category) => (
              <div key={category.category} className="rounded-xl border border-gray-100 p-4">
                <p className="text-sm uppercase text-gray-500">{category.category}</p>
                <div className="mt-3 flex items-center gap-3">
                  <div className="h-2 flex-1 rounded-full bg-gray-200">
                    <div
                      className="h-2 rounded-full bg-brand-500"
                      style={{ width: `${(category.average / 10) * 100}%` }}
                    />
                  </div>
                  <span className="text-lg font-semibold">{category.average}</span>
                </div>
              </div>
            ))
          ) : (
            <p className="text-sm text-gray-500">No approved reviews yet. Approvals happen from the dashboard.</p>
          )}
        </div>
      </section>

      <section className="space-y-4">
        {loading && (
          <div className="rounded-2xl border border-dashed border-gray-200 bg-white p-6 text-gray-500">
            Loading reviews...
          </div>
        )}
        {!loading && !approvedReviews.length && (
          <div className="rounded-2xl border border-dashed border-gray-200 bg-white p-6 text-gray-600">
            No approved reviews yet. Approve reviews from the dashboard to feature them here.
          </div>
        )}
        {!loading &&
          approvedReviews.map((review) => (
            <article key={buildReviewKey(review)} className="rounded-2xl bg-white p-6 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-gray-100 pb-4">
                <div>
                  <p className="text-xs uppercase text-gray-500">Rating</p>
                  <p className="text-3xl font-semibold">{review.rating ?? '—'}</p>
                </div>
                <div className="text-right text-sm text-gray-500">
                  <p>{review.guest}</p>
                  <p>{formatDate(review.submittedAt)}</p>
                </div>
              </div>
              <div className="mt-4 flex flex-wrap gap-3 text-xs uppercase text-gray-500">
                {Object.entries(review.categories).map(([category, value]) => (
                  <span key={category} className="rounded-full bg-gray-100 px-3 py-1 capitalize">
                    {category}: <span className="text-gray-900">{value}</span>
                  </span>
                ))}
              </div>
              <p className="mt-4 text-lg text-gray-800">&ldquo;{review.review}&rdquo;</p>
            </article>
          ))}
      </section>
    </section>
  );
}

