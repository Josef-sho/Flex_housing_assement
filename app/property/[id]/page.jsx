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
  Grid3x3,
  Phone,
  Mail,
  Clock3,
  UserRound,
  Baby,
  PawPrint,
  PartyPopper,
  CigaretteOff,
  Info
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
  description: `This apartment in Acton sits close to shops, groceries, cafes, gyms, and bus routes. You reach Acton Town or Acton Central in a short walk, so travel to central London takes little time.

The unit offers strong space for one or two people. You get a clean living area, steady heating, and reliable hot water. The kitchen includes an oven, microwave, fridge, cookware, plates, and all basic tools you need for daily meals. The bedroom has firm bedding, fresh linens, and blackout curtains for solid sleep. The bathroom has a strong shower and enough storage for your items.

You get fast WiFi, a work desk, and multiple charging points. The building has secure entry and quiet hallways. Parking options and local delivery services are nearby.

The area fits short work trips or longer stays. You move fast across London without dealing with noise or crowds at home. The apartment gives you a steady place to rest, work, or plan your day`,
  images: [
    'https://www.sahararealestate.com.au/wp-content/uploads/2016/08/pexels-photo-279719-1.jpeg',
    'https://kitchensolvers.com/gulfcoast/wp-content/uploads/sites/29/2020/09/pexels-terry-magallanes-2635038.jpg',
    'https://images.unsplash.com/photo-1721149122657-7b5440f39160?fm=jpg&ixid=M3wxMjA3fDB8MHxzZWFyY2h8M3x8c3VidXJiYW4lMjBob3VzZXxlbnwwfHwwfHx8MA%3D%3D&ixlib=rb-4.1.0&q=60&w=3000',
    'https://www.thespruce.com/thmb/DslSmsriR4hhiPpF3jdtD2utMKc%3D/1500x0/filters%3Ano_upscale%28%29%3Amax_bytes%28150000%29%3Astrip_icc%28%29/pexels-burst-545012-2c99b8d2097c4fe4b990ffb1aa53a9fa.jpg',
    'https://plus.unsplash.com/premium_photo-1661926736128-f2b643f91d1e?fm=jpg&ixid=M3wxMjA3fDB8MHxzZWFyY2h8MXx8bW9kZXJuJTIwbGl2aW5nJTIwcm9vbXxlbnwwfHwwfHx8MA%3D%3D&ixlib=rb-4.1.0&q=60&w=3000'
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

const ALL_AMENITIES = {
  heading: 'General',
  items: [
    'Free WiFi',
    'Internet',
    'Private living room',
    'Essentials',
    'Towels',
    'Washing Machine',
    'Iron',
    'Hair Dryer',
    'Wireless',
    'Elevator',
    'Heating',
    'Shampoo',
    'Hangers',
    'TV',
    'Iron board',
    'Linens',
    'Hot water'
  ]
};

const HOUSE_RULES = [
  { icon: Clock3, label: 'Check-in', value: '3:00 pm' },
  { icon: Clock3, label: 'Check-out', value: '10:00 am' },
  { icon: UserRound, label: 'Children', value: 'Allowed' },
  { icon: Baby, label: 'Infants', value: 'Allowed' },
  { icon: PawPrint, label: 'Pets', value: 'Not allowed' },
  { icon: PartyPopper, label: 'Parties & events', value: 'Not allowed' },
  { icon: CigaretteOff, label: 'Smoking inside', value: 'Not allowed' }
];
const HOUSE_RULES_NOTE = 'Quiet hours from 11:00 pm to 8:00 am. Please respect the neighbors and building policies.';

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
          className={`${sizeClass} ${i < stars ? 'fill-[#112211] text-[#112211]' : 'fill-none text-gray-300'}`}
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

function Calendar2025() {
  const MIN_STAY_NIGHTS = 3;
  const initialMonth = useMemo(() => new Date(2026, 0, 1), []);
  const [startMonth, setStartMonth] = useState(initialMonth);
  const [selection, setSelection] = useState({ checkIn: null, checkOut: null });
  const [infoMessage, setInfoMessage] = useState('');

  const addMonths = (date, increment) => {
    const clone = new Date(date.getFullYear(), date.getMonth(), 1);
    clone.setMonth(clone.getMonth() + increment);
    return clone;
  };

  const formatMonthLabel = (date) =>
    date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

  const formatDayLabel = (date) =>
    date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

  const differenceInDays = (end, start) =>
    Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));

  const buildMonthCells = (date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1);
    const totalDays = new Date(year, month + 1, 0).getDate();
    const cells = [];

    for (let i = 0; i < firstDay.getDay(); i++) {
      cells.push(null);
    }

    for (let day = 1; day <= totalDays; day++) {
      cells.push(new Date(year, month, day));
    }

    return cells;
  };

  const visibleMonths = useMemo(() => [startMonth, addMonths(startMonth, 1)], [startMonth]);

  const isSameDay = (a, b) =>
    a && b && a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

  const isInRange = (date) => {
    if (!selection.checkIn || !selection.checkOut) {
      return false;
    }
    return date > selection.checkIn && date < selection.checkOut;
  };

  const handleDayClick = (date) => {
    if (!selection.checkIn || selection.checkOut) {
      setSelection({ checkIn: date, checkOut: null });
      setInfoMessage(`Minimum stay is ${MIN_STAY_NIGHTS} nights`);
      return;
    }

    if (date <= selection.checkIn) {
      setSelection({ checkIn: date, checkOut: null });
      setInfoMessage(`Minimum stay is ${MIN_STAY_NIGHTS} nights`);
      return;
    }

    const nights = differenceInDays(date, selection.checkIn);
    if (nights < MIN_STAY_NIGHTS) {
      setInfoMessage(`Minimum stay is ${MIN_STAY_NIGHTS} nights`);
      return;
    }

    setSelection({ ...selection, checkOut: date });
    setInfoMessage('');
  };

  const clearSelection = () => {
    setSelection({ checkIn: null, checkOut: null });
    setInfoMessage('');
  };

  return (
    <section className="rounded-[32px] border border-gray-200/50 bg-white p-6 shadow-sm">
      <div className="flex items-center justify-between">
        <button
          type="button"
          className="flex h-12 w-12 items-center justify-center rounded-full border border-gray-200 text-[#0C3D36] disabled:opacity-40"
          onClick={() => setStartMonth(addMonths(startMonth, -1))}
          disabled={startMonth.getMonth() <= 0 && startMonth.getFullYear() <= 2026}
        >
          <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
        </button>
        <button
          type="button"
          className="flex h-12 w-12 items-center justify-center rounded-full border border-gray-200 text-[#0C3D36]"
          onClick={() => setStartMonth(addMonths(startMonth, 1))}
        >
          <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
          </svg>
        </button>
      </div>

      <div className="mt-6 grid gap-8 md:grid-cols-2">
        {visibleMonths.map((monthDate) => (
          <div key={monthDate.toISOString()}>
            <h3 className="mb-4 text-center text-2xl font-semibold text-[#0C3D36]">
              {formatMonthLabel(monthDate)}
            </h3>
            <div className="grid grid-cols-7 gap-2 text-center text-sm font-semibold text-[#70867B]">
              {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((day) => (
                <span key={day}>{day}</span>
              ))}
            </div>

            <div className="mt-2 grid grid-cols-7 gap-2">
              {buildMonthCells(monthDate).map((cell, index) =>
                cell ? (
                  <button
                    key={cell.toISOString()}
                    type="button"
                    onClick={() => handleDayClick(cell)}
                    className={`relative flex aspect-square items-center justify-center rounded-full text-sm font-semibold transition
                      ${isSameDay(cell, selection.checkIn) || isSameDay(cell, selection.checkOut)
                        ? 'bg-[#0C3D36] text-white'
                        : isInRange(cell)
                        ? 'bg-[#0C3D36]/10 text-[#0C3D36]'
                        : 'text-[#0C3D36] hover:bg-[#0C3D36]/5'}
                    `}
                  >
                    {cell.getDate()}
                  </button>
                ) : (
                  <span key={`empty-${index}`} />
                )
              )}
            </div>
          </div>
        ))}
      </div>

  {selection.checkIn && !selection.checkOut && (
        <div className="mt-6 inline-flex items-center rounded-full bg-[#0C3D36] px-6 py-2 text-sm font-medium text-white">
          {infoMessage}
        </div>
      )}

      <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-gray-200 pt-4 text-[#0C3D36]">
        <div className="text-sm font-semibold">
          {selection.checkIn
            ? `Check-in: ${formatDayLabel(selection.checkIn)}${
                selection.checkOut ? ` • Check-out: ${formatDayLabel(selection.checkOut)}` : ''
              }`
            : 'Select check-in and check-out dates'}
        </div>
        <button
          type="button"
          onClick={clearSelection}
          className="rounded-full border border-gray-200/70 px-6 py-2 text-sm font-semibold text-[#0C3D36] hover:border-gray-300"
        >
          Clear dates
        </button>
      </div>
    </section>
  );
}

function BookingCard() {
  const [guests, setGuests] = useState(1);
  const [showCalendar, setShowCalendar] = useState(false);
  
    return (
      <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-lg sticky top-6">
        <p className="text-center text-xs text-gray-600 mb-4">
        Select dates and number of guests to see the total price per night
      </p>
      
        <div className="mb-6 flex items-center gap-4">
          {/* Date Picker */}
          <button
            onClick={() => setShowCalendar(!showCalendar)}
            className="flex w-1/2 items-center gap-3 rounded-full border border-[#e1e8e4] bg-white px-5 py-2 text-left text-[#0C3D36]/80 shadow-sm transition hover:border-[#0C3D36]"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#f5f8f6]/70">
              <Calendar className="w-5 h-5" strokeWidth={1.5} />
            </span>
            <span className="text-base font-medium text-[#0C3D36]/80">Select Dates</span>
          </button>

          {/* Guest Selector */}
          <div className="flex w-1/2 items-center gap-3 rounded-full border border-[#e1e8e4] bg-white px-5 py-2 shadow-sm">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#f5f8f6]/70 text-[#0C3D36]/80">
              <Users className="w-5 h-5" strokeWidth={1.5} />
            </span>
            <input
              type="number"
              min="1"
              value={guests}
              onChange={(e) => setGuests(e.target.value)}
              className="flex-1 border-none bg-transparent text-base font-medium text-[#0C3D36]/80 outline-none"
            />
          </div>
      </div>
      
       <button className="w-full rounded-full border border-[#dbe4df] bg-white py-3 text-base font-semibold text-[#0C3D36] transition hover:border-[#0C3D36]">
        Send Inquiry
      </button>
      
      {/* Calendar Modal/Dropdown */}
      {showCalendar && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-8 max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-semibold text-[#112211]">Select dates</h2>
              <button
                onClick={() => setShowCalendar(false)}
                className="p-2 hover:bg-gray-100 rounded-full"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <Calendar2025 />
          </div>
        </div>
      )}
    </div>
  );
}

function PropertyReviews({ reviews, onShowAll }) {
  const [expanded, setExpanded] = useState({});
  const handleShowAll = typeof onShowAll === 'function' ? onShowAll : () => {};

  const toggle = (id) => {
    setExpanded((current) => ({ ...current, [id]: !current[id] }));
  };

  const renderReviewCard = (rev) => {
    const isLong = rev.text.length > 200;
    const isExpanded = !!expanded[rev.id];
    const text = !isLong || isExpanded ? rev.text : `${rev.text.slice(0, 200).trim()}…`;

    return (
      <div key={rev.id} className="space-y-2">
        <div className="flex items-center gap-3">
          <StarRating rating={rev.rating} />
          <span className="text-gray-400">•</span>
          <span className="font-medium text-[#112211]">{rev.guestName}</span>
          <span className="text-gray-400">•</span>
          <span className="text-gray-600">{rev.date}</span>
        </div>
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
  };

  const displayedReviews = reviews.items.slice(0, 5);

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
          <div className="grid gap-8">{displayedReviews.map(renderReviewCard)}</div>
          
          {reviews.count > 5 && (
            <button
              onClick={handleShowAll}
              className="mt-8 rounded-full border border-gray-200/80 px-6 py-2 text-sm font-semibold text-[#0C3D36]/80 hover:border-gray-300"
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
  const [googleReviews, setGoogleReviews] = useState(null);
  const [googleError, setGoogleError] = useState(null);
  const [googleLoading, setGoogleLoading] = useState(true);
  const [isDescriptionModalOpen, setIsDescriptionModalOpen] = useState(false);
  const [isAmenitiesModalOpen, setIsAmenitiesModalOpen] = useState(false);
  const [isHouseRulesModalOpen, setIsHouseRulesModalOpen] = useState(false);
  const [showAllModal, setShowAllModal] = useState(false);
  const [modalExpanded, setModalExpanded] = useState({});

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
  const descriptionPreview = property.description.slice(0, 220);
  const hasMoreDescription = property.description.length > 180;
  const previewText = hasMoreDescription ? `${descriptionPreview}…` : property.description;

  const toggleModalReview = (id) => {
    setModalExpanded((current) => ({ ...current, [id]: !current[id] }));
  };

  const renderModalReviewCard = (review) => {
    const isLong = review.text.length > 200;
    const isExpanded = !!modalExpanded[review.id];
    const text = !isLong || isExpanded ? review.text : `${review.text.slice(0, 200).trim()}…`;

    return (
      <div key={review.id} className="rounded-3xl border border-gray-100/70 p-5 shadow-[0_4px_20px_rgba(12,61,54,0.08)]">
        <div className="space-y-2">
          <div className="flex items-center gap-3">
            <StarRating rating={review.rating} />
            <span className="text-gray-400">•</span>
            <span className="font-medium text-[#112211]">{review.guestName}</span>
            <span className="text-gray-400">•</span>
            <span className="text-gray-600">{review.date}</span>
          </div>
          <p className="text-[#374151] leading-relaxed">{text}</p>
          {isLong && (
            <button
              type="button"
              className="text-[#112211] font-medium underline hover:no-underline"
              onClick={() => toggleModalReview(review.id)}
            >
              {isExpanded ? 'Show less' : 'Show more'}
            </button>
          )}
        </div>
      </div>
    );
  };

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
        <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          {/* Left Column - Property Details */}
          <div className="lg:col-span-1">
            {/* Property Header */}
            <div className="space-y-3">
              <h1 className="text-[26px] font-semibold leading-tight text-[#112211]">
                {property.title}
              </h1>
              
              <div className="flex items-center gap-2 text-base text-[#374151]">
                <span>{property.type}</span>
                <span>•</span>
                <span>{property.guests} guests</span>
                <span>•</span>
                <span>{property.bedrooms} bedrooms</span>
                <span>•</span>
                <span>{property.bathrooms} bathrooms</span>
              </div>
              
              <div className="flex items-center gap-2">
                <Star className="w-[18px] h-[18px] fill-[#112211] text-[#112211]" />
                <span className="font-semibold text-[#112211]">{summary.avgRating}</span>
                <span className="text-gray-400">•</span>
                <button className="text-[#112211] underline font-medium hover:no-underline">
                  {summary.count} reviews
                </button>
              </div>
            </div>
            
            {/* Description */}
            <div className="mt-6 max-w-[600px]">
              <p className="text-[#374151] text-base leading-relaxed">{previewText}</p>
              {hasMoreDescription && (
                <button
                  onClick={() => setIsDescriptionModalOpen(true)}
                  className="mt-4 inline-flex rounded-full border border-gray-200/80 px-6 py-2 text-sm font-semibold text-[#0C3D36]/80 hover:border-gray-300"
                >
                  Show more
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
              <button
                className="mt-6 rounded-full border border-gray-200/80 px-6 py-2 text-sm font-medium text-[#0C3D36]/80 hover:border-gray-300"
                onClick={() => setIsAmenitiesModalOpen(true)}
              >
                Show all {(property.amenities ?? []).length} amenities
              </button>
            </div>

            <div className="mt-12 border-t border-gray-200 pt-8">
              <h2 className="text-2xl font-semibold text-[#112211] mb-4">Available days</h2>
              <div className="rounded-3xl border border-transparent bg-white p-6">
                <div className="grid gap-6 sm:grid-cols-2">
                  {['November 2025', 'December 2025'].map((month, index) => (
                    <div key={month}>
                      <div className="mb-4 flex items-center justify-between text-xl font-semibold text-[#0C3D36]">
                        {index === 0 ? <span>←</span> : <span />}
                        <span>{month}</span>
                        {index === 1 ? <span>→</span> : <span />}
                      </div>
                      <table className="w-full text-center text-sm text-[#0C3D36]">
                        <thead className="text-xs uppercase text-gray-400">
                          <tr>
                            {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((day) => (
                              <th key={day} className="py-1 font-medium">
                                {day}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="text-gray-500">
                          {[0, 1, 2, 3, 4].map((row) => (
                            <tr key={row}>
                              {[0, 1, 2, 3, 4, 5, 6].map((col) => (
                                <td key={`${row}-${col}`} className="py-1 text-sm">
                                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-full">
                                    {index === 0 && row === 3 && col === 4 ? (
                                      <span className="font-semibold text-[#0C3D36]">26</span>
                                    ) : (
                                      <span className="text-gray-300">•</span>
                                    )}
                                  </span>
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ))}
                </div>
                <div className="mt-6 flex flex-wrap items-center justify-between gap-4 text-sm text-[#0C3D36]">
                  <p>Select check-in and check-out dates</p>
                  <button className="rounded-full border border-gray-200/80 px-6 py-2 font-semibold text-[#0C3D36]/80 hover:border-gray-300">
                    Clear dates
                  </button>
                </div>
              </div>
            </div>

            {/* Reviews */}
            <PropertyReviews reviews={reviewsPayload} onShowAll={() => setShowAllModal(true)} />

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

            <section className="mt-12 border-t border-gray-200 pt-8">
              <div className="rounded-3xl border border-gray-200 shadow-sm overflow-hidden">
                <iframe
                  title="Property location map"
                  src="https://www.openstreetmap.org/export/embed.html?bbox=-0.1051%2C51.509%2C-0.068%2C51.532&layer=mapnik&marker=51.522%2C-0.083"
                  className="h-80 w-full"
                  loading="lazy"
                />
                <div className="bg-gray-50 px-4 py-2 text-center text-xs text-gray-500">
                  Leaflet © OpenStreetMap contributors
                </div>
              </div>
            </section>

            <section className="mt-12 border-t border-gray-200 pt-8">
              <h2 className="text-2xl font-semibold text-[#112211]">Good to know</h2>
              <div className="mt-6 space-y-10">
                <div>
                  <h3 className="text-lg font-semibold text-[#0C3D36]">House Rules</h3>
                  <div className="mt-4 grid gap-6 text-[#112211] sm:grid-cols-2">
                    <div>
                      <p className="text-sm text-gray-500">Check-in</p>
                      <p className="text-lg font-medium">3:00 pm</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Check-out</p>
                      <p className="text-lg font-medium">10:00 am</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Pets</p>
                      <p className="text-lg font-medium">Not allowed</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Smoking</p>
                      <p className="text-lg font-medium">Not allowed indoors</p>
                    </div>
                  </div>
                  <button
                    className="mt-6 rounded-full border border-gray-300 px-6 py-2 text-sm font-semibold text-[#0C3D36] hover:border-gray-400"
                    onClick={() => setIsHouseRulesModalOpen(true)}
                  >
                    Show more
                  </button>
                </div>

                <div>
                  <h3 className="text-lg font-semibold text-[#0C3D36]">Cancellation policy</h3>
                  <p className="mt-3 text-base text-[#374151]">
                    100% refund when cancelled at least 14 days before arrival. 50% refund up to 7 days before arrival.
                  </p>
                </div>
              </div>
            </section>
          </div>
          
          {/* Right Column - Booking Card */}
          <div className="lg:col-span-1">
            <BookingCard />
          </div>
        </div>
      </div>
      <footer className="mt-16 border-t border-gray-200 bg-[#f8f9f8]">
        <div className="mx-auto flex max-w-7xl flex-col gap-8 px-6 py-10 text-[#112211] lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-xl bg-[#0C3D36] text-white text-2xl font-semibold">
              FL
            </div>
            <div className="flex flex-col gap-2 text-sm font-medium">
              <button className="text-left hover:underline">Privacy Policy</button>
              <button className="text-left hover:underline">Terms and conditions</button>
            </div>
          </div>
          <div className="flex flex-col gap-4 text-sm font-medium text-[#0C3D36] sm:flex-row sm:items-center sm:gap-8">
            <div className="flex items-center gap-2">
              <Phone className="h-5 w-5" strokeWidth={1.6} />
              <span>+44 7723 745646</span>
            </div>
            <div className="flex items-center gap-2">
              <Mail className="h-5 w-5" strokeWidth={1.6} />
              <span>info@theflexliving.com</span>
            </div>
          </div>
        </div>
      </footer>
      {isDescriptionModalOpen && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-[32px] bg-white p-6 shadow-[0_24px_80px_rgba(0,0,0,0.25)]">
            <div className="mb-4 flex items-start justify-between gap-4">
              <h3 className="text-2xl font-semibold text-[#0C3D36]">About this property</h3>
              <button
                type="button"
                className="text-2xl text-gray-400 hover:text-gray-600"
                onClick={() => setIsDescriptionModalOpen(false)}
              >
                ×
              </button>
            </div>
            <div className="max-h-[60vh] space-y-4 overflow-y-auto text-base leading-relaxed text-[#1F2D2B]">
              {property.description
                .split('\n')
                .filter((paragraph) => paragraph.trim().length > 0)
                .map((paragraph, index) => (
                  <p key={index}>{paragraph.trim()}</p>
              ))}
            </div>
          </div>
        </div>
      )}
      {isAmenitiesModalOpen && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-[32px] bg-white p-6 shadow-[0_24px_80px_rgba(0,0,0,0.25)]">
            <div className="mb-4 flex items-start justify-between gap-4">
              <h3 className="text-2xl font-semibold text-[#0C3D36]">Amenities</h3>
              <button
                type="button"
                className="text-2xl text-gray-400 hover:text-gray-600"
                onClick={() => setIsAmenitiesModalOpen(false)}
              >
                ×
              </button>
            </div>
            <div className="max-h-[60vh] space-y-4 overflow-y-auto text-[#112211]">
              <div>
                <p className="text-sm font-semibold uppercase text-gray-500">{ALL_AMENITIES.heading}</p>
                <ul className="mt-3 space-y-2">
                  {ALL_AMENITIES.items.map((item) => (
                    <li key={item} className="text-base">
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}
      {isHouseRulesModalOpen && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-[32px] bg-white p-6 shadow-[0_24px_80px_rgba(0,0,0,0.25)]">
            <div className="mb-4 flex items-start justify-between gap-4">
              <h3 className="text-2xl font-semibold text-[#0C3D36]">House Rules</h3>
              <button
                type="button"
                className="text-2xl text-gray-400 hover:text-gray-600"
                onClick={() => setIsHouseRulesModalOpen(false)}
              >
                ×
              </button>
            </div>
            <div className="max-h-[65vh] space-y-4 overflow-y-auto">
              {HOUSE_RULES.map(({ icon: Icon, label, value }) => (
                <div key={label} className="flex items-center justify-between gap-4 rounded-2xl border border-gray-100 px-4 py-3">
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#f1f5f3] text-[#0C3D36]">
                      <Icon className="h-5 w-5" strokeWidth={1.6} />
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-[#0C3D36]">{label}</p>
                      <p className="text-base text-[#1f2d2b]">{value}</p>
                    </div>
                  </div>
                </div>
              ))}
              <div className="flex items-start gap-3 rounded-2xl bg-[#f8f9f8] p-4 text-sm text-[#0C3D36]">
                <span className="mt-0.5">
                  <Info className="h-4 w-4" />
                </span>
                <p>{HOUSE_RULES_NOTE}</p>
              </div>
            </div>
          </div>
        </div>
      )}
      {showAllModal && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-2xl rounded-[32px] bg-white p-6 shadow-[0_24px_80px_rgba(0,0,0,0.25)]">
            <div className="mb-4 flex items-start justify-between gap-4">
              <h3 className="text-2xl font-semibold text-[#0C3D36]">Reviews</h3>
              <button
                type="button"
                className="text-2xl text-gray-400 hover:text-gray-600"
                onClick={() => setShowAllModal(false)}
              >
                ×
              </button>
            </div>
            <div className="max-h-[70vh] space-y-4 overflow-y-auto pr-2">
              {(reviewsPayload.items || []).map((review) => renderModalReviewCard(review))}
            </div>
          </div>
        </div>
      )}
    </main>
  );
}