'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import {
  Bath,
  Home,
  ShoppingBag,
  Soup,
  Star,
  Utensils,
  Wifi,
  Calendar,
  Users,
  Grid3x3
} from 'lucide-react';
import { fetchGoogleReviews } from '@/lib/googleReviews';

const STORAGE_KEY = 'flex-living-approvals';
const NAV_LINKS = [
  { label: 'Flex Living', href: '/' },
  { label: 'All listings', href: '/dashboard' },
  { label: 'About Us', href: '#' },
  { label: 'Contact Us', href: '#' }
];

const AMENITY_ICONS = {
  wifi: Wifi,
  internet: Wifi,
  livingRoom: Home,
  essentials: ShoppingBag,
  towels: Bath,
  kitchen: Utensils,
  dining: Soup
};

// Mock property data - in real app this would come from API
const MOCK_PROPERTY = {
  title: 'Sophisticated 2 Bed Garden Flat in Acton - The Flex London',
  type: 'Apartment',
  guests: 5,
  bedrooms: 2,
  bathrooms: 2,
  description: `This apartment in Acton is in a great location, with plenty of local shops, cafes, and good transport links. It's a spacious unit with all the amenities you need for a comfortable stay. I've made sure everything is top quality, so you can relax and enjoy your time here. The area is perfect for both business and leisure travelers, offering easy access to central London while maintaining a peaceful residential atmosphere. The apartment features modern furnishings, a fully equipped kitchen, comfortable bedding, and high-speed WiFi throughout.`,
  images: [
    'https://picsum.photos/800/600?random=1',
    'https://picsum.photos/400/300?random=2',
    'https://picsum.photos/400/300?random=3',
    'https://picsum.photos/400/300?random=4',
    'https://picsum.photos/400/300?random=5'
  ],
  totalPhotos: 18,
  amenities: [
    { label: 'Free WiFi', icon: 'wifi' },
    { label: 'Internet', icon: 'internet' },
    { label: 'Private living room', icon: 'livingRoom' },
    { label: 'Essentials', icon: 'essentials' },
    { label: 'Towels', icon: 'towels' },
    { label: 'Kitchen', icon: 'kitchen' },
    { label: 'Chef-friendly space', icon: 'dining' }
  ]
};

const formatReviewDate = (value) => {
  if (!value) return '—';
  return new Intl.DateTimeFormat('en-US', {
    month: 'long',
    year: 'numeric'
  }).format(new Date(value));
};

const buildReviewKey = (review) =>
  `${review.listingId}-${review.guest}-${review.submittedAt}-${review.review.slice(0, 12)}`;

const deriveStars = (rating) => {
  const maxStars = 5;
  const normalized = Math.round(((rating ?? 0) / 10) * maxStars);
  return Math.min(maxStars, Math.max(1, normalized));
};

const formatGoogleStarString = (rating) => {
  const total = 5;
  if (typeof rating !== 'number') {
    return '☆☆☆☆☆';
  }
  const filled = Math.min(total, Math.max(0, Math.round(rating)));
  return '★'.repeat(filled).padEnd(total, '☆');
};

function StarRating({ rating, showNumber = false, size = 'sm' }) {
  const stars = deriveStars(rating);
  const sizeClass = size === 'sm' ? 'w-3 h-3' : 'w-4 h-4';
  
  return (
    <div className="flex items-center gap-0.5">
      {[...Array(5)].map((_, i) => (
        <Star
          key={i}
          className={`${sizeClass} ${i < stars ? 'fill-[#FFB100] text-[#FFB100]' : 'fill-none text-gray-300'}`}
        />
      ))}
      {showNumber && <span className="ml-1 text-sm font-medium">{rating ? (rating / 2).toFixed(2) : '—'}</span>}
    </div>
  );
}

function ImageGallery({ images, totalPhotos, propertyName }) {
  const [mainImage, ...gridImages] = images;
  
  return (
    <div className="relative">
      {/* All Listings Button */}
      <button className="absolute top-4 left-4 z-10 rounded-full bg-[#C11919] px-4 py-1.5 text-sm font-semibold text-white shadow-md transition-colors hover:bg-[#a51414]">
        All listings
      </button>
      
      <div className="grid grid-cols-4 gap-2 rounded-xl overflow-hidden">
        {/* Main Image */}
        <div className="col-span-2 row-span-2 relative">
          <img 
            src={mainImage} 
            alt={propertyName}
            className="w-full h-full rounded-3xl object-cover"
          />
        </div>
        
        {/* Grid Images */}
        {gridImages.slice(0, 4).map((img, idx) => (
          <div key={idx} className="relative aspect-[4/3]">
            <img 
              src={img} 
              alt={`${propertyName} - ${idx + 2}`}
              className="w-full h-full rounded-3xl object-cover"
            />
            {/* Photo count overlay on last image */}
            {idx === 3 && (
              <button className="absolute inset-0 bg-black/40 hover:bg-black/50 transition-colors flex items-center justify-center gap-2 text-white">
                <Grid3x3 className="w-5 h-5" />
                <span className="font-medium">+ {totalPhotos - 5} photos</span>
              </button>
            )}
          </div>
        ))}
      </div>
      
      {/* Rating Badge */}
      <div className="absolute top-4 right-4 bg-[#0C3D36] text-white px-3 py-1.5 rounded-lg flex items-center gap-1 shadow-lg">
        <Star className="w-4 h-4 fill-white" />
        <span className="font-semibold">4.85</span>
      </div>
    </div>
  );
}

function HeaderNav() {
  return (
    <header className="bg-white shadow-[0_8px_18px_rgba(12,61,54,0.08)]">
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

function BookingCard() {
  const [guests, setGuests] = useState(1);
  
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-lg sticky top-6">
      <p className="text-sm text-gray-600 mb-4">
        Select dates and number of guests to see the total price per night
      </p>
      
      <div className="space-y-3 mb-6">
        {/* Date Picker */}
        <button className="w-full flex items-center gap-3 px-4 py-3 border border-gray-300 rounded-lg hover:border-gray-400 transition-colors">
          <Calendar className="w-5 h-5 text-gray-500" />
          <span className="text-gray-500">Select Dates</span>
        </button>
        
        {/* Guest Selector */}
        <div className="flex items-center gap-3 px-4 py-3 border border-gray-300 rounded-lg">
          <Users className="w-5 h-5 text-gray-500" />
          <input 
            type="number" 
            min="1" 
            value={guests}
            onChange={(e) => setGuests(e.target.value)}
            className="flex-1 outline-none text-gray-700"
          />
        </div>
      </div>
      
      <button className="w-full bg-[#112211] hover:bg-[#1a3329] text-white py-3 rounded-lg font-medium transition-colors">
        Send Inquiry
      </button>
    </div>
  );
}

function PropertyReviews({ reviews }) {
  const [expanded, setExpanded] = useState({});
  const [showAll, setShowAll] = useState(false);

  const toggle = (id) => {
    setExpanded((current) => ({ ...current, [id]: !current[id] }));
  };

  const displayedReviews = showAll ? reviews.items : reviews.items.slice(0, 5);

  return (
    <section className="mt-12 pt-8 border-t border-gray-200">
      <h2 className="text-2xl font-semibold text-[#112211] mb-6 flex items-center gap-3">
        <span>Reviews</span>
        <div className="flex items-center gap-1">
          <Star className="w-5 h-5 fill-[#FFB100] text-[#FFB100]" />
          <span className="text-xl">{reviews.avgRating}</span>
          <span className="text-gray-600">({reviews.count})</span>
        </div>
      </h2>
      
      {reviews.items.length === 0 ? (
        <p className="text-sm text-gray-500">
          No approved reviews yet. Approve reviews from the dashboard to showcase them here.
        </p>
      ) : (
        <>
          <div className="grid gap-8">
            {displayedReviews.map((rev) => {
              const isLong = rev.text.length > 200;
              const isExpanded = !!expanded[rev.id];
              const text = !isLong || isExpanded ? rev.text : `${rev.text.slice(0, 200).trim()}…`;

              return (
                <div key={rev.id} className="space-y-3">
              <div className="flex items-center gap-3">
                    <StarRating rating={rev.rating} />
                    <span className="text-gray-400">•</span>
                    <span className="font-medium text-[#112211]">{rev.guestName}</span>
                    <span className="text-gray-400">•</span>
                    <span className="text-gray-600">{rev.date}</span>
                  </div>
                  
                  {rev.title && (
                    <h3 className="font-semibold text-[#112211]">{rev.title}</h3>
                  )}
                  
                  <p className="text-[#374151] leading-relaxed">{text}</p>
                  
                  {isLong && (
                    <button
                      type="button"
                      className="text-[#112211] font-medium underline hover:no-underline"
                      onClick={() => toggle(rev.id)}
                    >
                      {isExpanded ? 'Show less' : 'Show more'}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
          
          {reviews.count > 5 && !showAll && (
            <button
              onClick={() => setShowAll(true)}
              className="mt-8 px-6 py-3 border-2 border-[#112211] text-[#112211] rounded-lg font-medium hover:bg-[#112211] hover:text-white transition-colors"
            >
              Show all {reviews.count} reviews
            </button>
          )}
        </>
      )}
    </section>
  );
}

export default function PropertyPage({ params }) {
  const listingId = decodeURIComponent(params.id);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [propertyMeta, setPropertyMeta] = useState(null);
  const [approvals, setApprovals] = useState({});
  const [showFullDescription, setShowFullDescription] = useState(false);
  const [googleReviews, setGoogleReviews] = useState(null);
  const [googleError, setGoogleError] = useState(null);
  const [googleLoading, setGoogleLoading] = useState(true);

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

  useEffect(() => {
    let isMounted = true;
    async function loadGoogleReviews() {
      setGoogleLoading(true);
      setGoogleError(null);
      try {
        const data = await fetchGoogleReviews();
        if (!isMounted) return;
        setGoogleReviews({
          ...data,
          total: Array.isArray(data.reviews) ? data.reviews.length : 0
        });
      } catch (err) {
        if (!isMounted) return;
        setGoogleError(err?.message ?? 'Unable to fetch Google reviews.');
      } finally {
        if (isMounted) {
          setGoogleLoading(false);
        }
      }
    }
    loadGoogleReviews();
    return () => {
      isMounted = false;
    };
  }, []);

  const approvedReviews = useMemo(
    () => reviews.filter((review) => approvals[buildReviewKey(review)]),
    [reviews, approvals]
  );

  const summary = useMemo(() => {
    const count = approvedReviews.length;
    if (!count) {
      return { avgRating: '—', count: 0 };
    }
    const numericRatings = approvedReviews
      .map((review) => review.rating)
      .filter((rating) => typeof rating === 'number');
    if (!numericRatings.length) {
      return { avgRating: '—', count };
    }
    const avgTenScale =
      numericRatings.reduce((sum, rating) => sum + rating, 0) / numericRatings.length;
    const avgFiveScale = Number((avgTenScale / 2).toFixed(2));
    return { avgRating: avgFiveScale, count };
  }, [approvedReviews]);

  const reviewItems = useMemo(
    () =>
      approvedReviews.map((review) => ({
        id: buildReviewKey(review),
        rating: review.rating ?? 0,
        guestName: review.guest,
        date: formatReviewDate(review.submittedAt),
        text: review.review?.trim() ?? '',
        title: review.review?.length > 50 ? review.review.split('.')[0] : ''
      })),
    [approvedReviews]
  );

  const reviewsPayload = useMemo(
    () => ({
      avgRating: summary.avgRating,
      count: summary.count,
      items: reviewItems
    }),
    [summary, reviewItems]
  );

  const property = {
    ...MOCK_PROPERTY,
    title: propertyMeta?.listingName ?? MOCK_PROPERTY.title
  };
  const descriptionPreview = property.description.slice(0, 180);
  const hasMoreDescription = property.description.length > 180;

  if (loading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <p className="text-gray-500">Loading property details…</p>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-white">
      <HeaderNav />
      <div className="max-w-7xl mx-auto px-6 py-8">
        {/* Image Gallery */}
        <ImageGallery 
          images={property.images} 
          totalPhotos={property.totalPhotos}
          propertyName={property.title}
        />
        
        {/* Main Content Grid */}
        <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-[2fr,1fr]">
          {/* Left Column - Property Details */}
          <div className="lg:col-span-1">
            {/* Property Header */}
            <div className="space-y-4">
              <div className="flex items-center gap-3 text-sm text-[#374151]">
                <span>Flex Living</span>
                <span className="text-gray-300">•</span>
                <span>Verified listing</span>
              </div>
              <h1 className="text-3xl font-semibold text-[#112211]">
                {property.title}
              </h1>
              
              <div className="flex items-center gap-2 text-[#374151]">
                <span>{property.type}</span>
                <span>•</span>
                <span>{property.guests} guests</span>
                <span>•</span>
                <span>{property.bedrooms} bedrooms</span>
                <span>•</span>
                <span>{property.bathrooms} bathrooms</span>
              </div>
              
              <div className="flex items-center gap-2">
                <Star className="w-5 h-5 fill-[#FFB100] text-[#FFB100]" />
                <span className="font-semibold text-[#112211]">{summary.avgRating}</span>
                <span className="text-gray-400">•</span>
                <button className="text-[#112211] underline font-medium hover:no-underline">
                  {summary.count} reviews
                </button>
              </div>
            </div>
            
            {/* Description */}
            <div className="mt-8 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
              <p className="text-[#374151] leading-relaxed text-lg">
                {showFullDescription || !hasMoreDescription 
                  ? property.description 
                  : `${descriptionPreview}…`}
              </p>
              {hasMoreDescription && (
                <button
                  onClick={() => setShowFullDescription(!showFullDescription)}
                  className="mt-2 text-[#112211] font-medium underline hover:no-underline"
                >
                  {showFullDescription ? 'Show less' : 'Show more'}
                </button>
              )}
            </div>

            <div className="mt-10 border-t border-gray-200 pt-8">
              <h2 className="text-2xl font-semibold text-[#112211] mb-4">Amenities</h2>
              <div className="grid gap-6 sm:grid-cols-2">
                {(property.amenities ?? []).slice(0, 6).map((amenity) => {
                  const Icon = AMENITY_ICONS[amenity.icon] ?? Home;
                  return (
                    <div key={amenity.label} className="flex items-center gap-3 text-lg text-[#0C3D36]">
                      <Icon className="h-5 w-5 text-[#0C3D36]" strokeWidth={1.5} />
                      <span>{amenity.label}</span>
                    </div>
                  );
                })}
              </div>
              <button className="mt-6 rounded-full border border-gray-300 px-6 py-2 text-sm font-medium text-[#0C3D36]">
                Show all {(property.amenities ?? []).length} amenities
              </button>
            </div>

            {/* Reviews */}
            <PropertyReviews reviews={reviewsPayload} />

            <section className="mt-12 border-t border-gray-200 pt-8">
              <h2 className="text-2xl font-semibold text-[#112211]">External Reviews (Google)</h2>
              {googleLoading && (
                <p className="mt-3 text-sm text-gray-500">Loading Google reviews…</p>
              )}
              {googleError && !googleLoading && (
                <p className="mt-3 text-sm text-red-600">{googleError}</p>
              )}
              {!googleLoading && !googleError && googleReviews && (
                <div className="mt-4 space-y-4">
                  <p className="text-sm text-gray-600">
                    <span className="font-semibold text-[#112211]">
                      {formatGoogleStarString(googleReviews.averageRating)}{' '}
                      {googleReviews.averageRating ?? '—'}
                    </span>
                    <span className="mx-2 text-gray-400">•</span>
                    Based on {googleReviews.total ?? 0} Google public reviews
                  </p>
                  <ul className="space-y-3 text-[15px] text-[#112211]">
                    {(googleReviews.reviews ?? []).slice(0, 3).map((review) => (
                      <li key={`${review.author}-${review.time}`} className="leading-relaxed">
                        <span className="font-medium">
                          – “{review.text?.trim() || 'No review text provided.'}”
                        </span>
                        <span className="ml-2 inline-flex items-center gap-1 text-sm text-[#112211]">
                          {formatGoogleStarString(review.rating)}{' '}
                          {typeof review.rating === 'number' ? review.rating.toFixed(1) : ''}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </section>
          </div>
          
          {/* Right Column - Booking Card */}
          <div className="lg:col-span-1">
            <BookingCard />
          </div>
        </div>
      </div>
    </main>
  );
}