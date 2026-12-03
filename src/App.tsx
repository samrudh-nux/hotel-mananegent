import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertTriangle,
  Building2,
  Calendar,
  CheckCircle2,
  Compass,
  CreditCard,
  LogOut,
  Mail,
  MapPin,
  Phone,
  Search,
  ShieldCheck,
  Star,
  User as UserIcon,
} from 'lucide-react';
import { AdminDashboard } from './components/AdminDashboard';
import { AuthModal } from './components/AuthModal';
import { CustomerPortal } from './components/CustomerPortal';
import { HotelLocationMap } from './components/HotelLocationMap';
import {
  BookingRecord,
  HotelRecord,
  HotelWithAvailability,
  PaymentMethod,
  RoomRecord,
  RoomType,
  UserProfile,
} from './types/hms';
import { formatINR } from './utils/currency';

type ViewTab = 'home' | 'map' | 'portal' | 'admin';

function addDaysIso(baseIso: string, days: number): string {
  const d = new Date(`${baseIso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function diffDays(startIso: string, endIso: string): number {
  const s = new Date(`${startIso}T00:00:00Z`).getTime();
  const e = new Date(`${endIso}T00:00:00Z`).getTime();
  return Math.max(0, Math.round((e - s) / 86400000));
}

function computeClientQuote(room: RoomRecord, nights: number) {
  const safeNights = Math.max(1, nights);
  let subtotal = room.pricePerNight * safeNights;
  let discountLabel: string | null = null;
  if (room.roomType === 'Single' && safeNights >= 5) {
    subtotal *= 0.95;
    discountLabel = '5% Extended Single Stay';
  } else if (room.roomType === 'Suite' && safeNights >= 4) {
    subtotal *= 0.9;
    discountLabel = '10% Long-Stay Suite Privilege';
  }
  subtotal = Math.round(subtotal * 100) / 100;
  const tax = Math.round(subtotal * 0.12 * 100) / 100;
  const total = Math.round((subtotal + tax) * 100) / 100;
  return { nights: safeNights, subtotal, tax, total, discountLabel };
}

const SafeImage: React.FC<{
  src: string;
  alt: string;
  className?: string;
}> = ({ src, alt, className = '' }) => {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#EFECE5] text-slate-500 ${className}`}
      >
        <Building2 className="h-7 w-7 text-[#B48A3E]" />
        <span className="mt-1.5 text-[11px] font-medium text-slate-600">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};

export default function App() {
  const todayIso = useMemo(() => new Date().toISOString().slice(0, 10), []);

  // Navigation & Auth (Bearer token kept strictly in React state memory)
  const [activeTab, setActiveTab] = useState<ViewTab>('home');
  const [portalSection, setPortalSection] = useState<'bookings' | 'profile' | 'settings'>('bookings');
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authInitialMode, setAuthInitialMode] = useState<'login' | 'register' | 'claim-admin'>('login');
  const [adminConfigured, setAdminConfigured] = useState(true);

  // Google Maps Quota Banner
  const [quotaExceeded, setQuotaExceeded] = useState(false);

  // Catalog & Search Filters
  const [hotels, setHotels] = useState<HotelWithAvailability[]>([]);
  const [loadingHotels, setLoadingHotels] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [checkInDate, setCheckInDate] = useState(() => addDaysIso(todayIso, 3));
  const [checkOutDate, setCheckOutDate] = useState(() => addDaysIso(todayIso, 6));
  const [roomTypeFilter, setRoomTypeFilter] = useState<'ALL' | RoomType>('ALL');
  const [maxPriceFilter, setMaxPriceFilter] = useState('');

  // Selected Hotel for Details & Map
  const [selectedHotel, setSelectedHotel] = useState<HotelWithAvailability | null>(null);
  const [mapHotelId, setMapHotelId] = useState<string>('HTL-1');

  // Booking Flow State
  const [selectedRoomId, setSelectedRoomId] = useState<string>('');
  const [guestName, setGuestName] = useState('');
  const [guestEmail, setGuestEmail] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('UPI');
  const [bookingError, setBookingError] = useState<string | null>(null);
  const [bookingSubmitting, setBookingSubmitting] = useState(false);
  const [confirmedReceipt, setConfirmedReceipt] = useState<BookingRecord | null>(null);

  useEffect(() => {
    const onQuota = () => setQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuota);
  }, []);

  useEffect(() => {
    fetch('/api/auth/status')
      .then((r) => r.json())
      .then((d) => setAdminConfigured(Boolean(d.adminConfigured)))
      .catch(() => setAdminConfigured(true));
  }, [user]);

  useEffect(() => {
    if (user) {
      setGuestName((prev) => prev || user.fullName);
      setGuestEmail((prev) => prev || user.email);
    }
  }, [user]);

  const fetchHotels = useCallback(async () => {
    setLoadingHotels(true);
    try {
      const params = new URLSearchParams();
      if (searchQuery.trim()) params.set('query', searchQuery.trim());
      if (roomTypeFilter !== 'ALL') params.set('roomType', roomTypeFilter);
      if (maxPriceFilter.trim()) params.set('maxPrice', maxPriceFilter.trim());
      if (checkInDate) params.set('checkIn', checkInDate);
      if (checkOutDate) params.set('checkOut', checkOutDate);

      const res = await fetch(`/api/hotels?${params.toString()}`);
      const json = await res.json();
      if (res.ok) {
        const list = ((json.hotels ?? []) as HotelWithAvailability[]).sort(
          (a, b) => (b.popularityScore ?? 0) - (a.popularityScore ?? 0) || b.rating - a.rating
        );
        setHotels(list);
        setSelectedHotel((prev) => {
          if (!prev) return null;
          return list.find((h) => h.hotelId === prev.hotelId) ?? prev;
        });
      }
    } finally {
      setLoadingHotels(false);
    }
  }, [searchQuery, roomTypeFilter, maxPriceFilter, checkInDate, checkOutDate]);

  useEffect(() => {
    fetchHotels();
  }, [fetchHotels]);

  const openHotelDetails = (hotel: HotelWithAvailability) => {
    setSelectedHotel(hotel);
    setBookingError(null);
    const firstAvail = hotel.rooms.find((r) => r.isAvailableForDates) ?? hotel.rooms[0];
    setSelectedRoomId(firstAvail ? firstAvail.roomId : '');
  };

  const handleOpenAuth = (mode: 'login' | 'register' | 'claim-admin' = 'login') => {
    setAuthInitialMode(mode);
    setAuthModalOpen(true);
  };

  const handleAuthSuccess = (newToken: string, loggedUser: UserProfile) => {
    setToken(newToken);
    setUser(loggedUser);
    setGuestName(loggedUser.fullName);
    setGuestEmail(loggedUser.email);
    setAuthModalOpen(false);
    setBookingError(null);
  };

  const handleSignOut = () => {
    setToken(null);
    setUser(null);
    if (activeTab === 'portal' || activeTab === 'admin') {
      setActiveTab('home');
    }
  };

  const handleConfirmBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    setBookingError(null);

    if (!token || !user) {
      setBookingError('Please sign in or create an account to confirm your reservation.');
      handleOpenAuth('login');
      return;
    }
    if (!selectedRoomId) {
      setBookingError('Please select an available room.');
      return;
    }
    if (!checkInDate || !checkOutDate || checkOutDate <= checkInDate) {
      setBookingError('Check-out date must be after check-in date.');
      return;
    }

    setBookingSubmitting(true);
    try {
      const res = await fetch('/api/bookings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          roomId: selectedRoomId,
          guestName: guestName.trim() || user.fullName,
          guestEmail: guestEmail.trim() || user.email,
          checkInDate,
          checkOutDate,
          paymentMethod,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not complete reservation.');
      }
      setConfirmedReceipt(data.booking as BookingRecord);
      setSelectedHotel(null);
      fetchHotels();
    } catch (err) {
      setBookingError(err instanceof Error ? err.message : 'Reservation failed.');
    } finally {
      setBookingSubmitting(false);
    }
  };

  const activeMapHotel: HotelRecord | undefined = useMemo(() => {
    return hotels.find((h) => h.hotelId === mapHotelId) ?? hotels[0];
  }, [hotels, mapHotelId]);

  const allReviews = useMemo(() => {
    return hotels.flatMap((h) =>
      h.reviews.map((r) => ({ ...r, hotelName: h.name, city: h.location.city }))
    );
  }, [hotels]);

  const selectedRoomObj = useMemo(() => {
    if (!selectedHotel) return null;
    return selectedHotel.rooms.find((r) => r.roomId === selectedRoomId) ?? null;
  }, [selectedHotel, selectedRoomId]);

  const stayQuote = useMemo(() => {
    if (!selectedRoomObj) return null;
    const nights = diffDays(checkInDate, checkOutDate);
    return computeClientQuote(selectedRoomObj, Math.max(1, nights));
  }, [selectedRoomObj, checkInDate, checkOutDate]);

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F5F0] text-slate-900">
      {/* Google Maps Quota Fallback Banner */}
      {quotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-amber-700 shrink-0" />
            <span>
              Interactive map tiles temporarily limited by Google Maps Platform demo quota. View full property addresses and landmarks below, or check{' '}
              <a
                href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold underline"
              >
                Google Maps Quota Guidance
              </a>
              .
            </span>
          </div>
          <button
            type="button"
            onClick={() => setQuotaExceeded(false)}
            className="text-xs font-medium underline shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* 3-Zone Top Navigation */}
      <header className="sticky top-0 z-40 border-b border-[#E5E0D8] bg-[#FFFFFF]/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 h-16">
          {/* Zone 1: Brand Wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('home')}
            className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 group"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0F172A] text-[#B48A3E] font-display text-lg font-bold transition-transform duration-300 group-hover:scale-105">
              A
            </div>
            <span className="font-display text-xl font-bold tracking-tight text-slate-900 font-hover-track">
              Aurelia Grand India
            </span>
          </button>

          {/* Zone 2: Single-Line Navigation Links */}
          <nav className="hidden md:flex items-center gap-1 overflow-x-auto">
            {(
              [
                ['home', 'Hotels'],
                ['map', 'Location & Map'],
                ['portal', 'My Bookings'],
                ['admin', 'Admin'],
              ] as const
            ).map(([tabId, label]) => (
              <button
                key={tabId}
                type="button"
                onClick={() => setActiveTab(tabId)}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === tabId
                    ? 'bg-[#0F172A] text-white'
                    : 'text-slate-600 hover:bg-[#F7F5F0] hover:text-slate-900'
                }`}
              >
                {label}
              </button>
            ))}
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="flex items-center gap-2 shrink-0">
            {user ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setPortalSection('profile');
                    setActiveTab('portal');
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E0D8] bg-white px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-50 whitespace-nowrap shrink-0"
                >
                  <UserIcon className="h-3.5 w-3.5 text-[#B48A3E]" />
                  {user.fullName}
                </button>
                <button
                  type="button"
                  onClick={handleSignOut}
                  title="Sign Out"
                  className="inline-flex items-center gap-1 rounded-lg bg-[#0F172A] px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800 whitespace-nowrap shrink-0"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign Out
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => handleOpenAuth('login')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F172A] px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
              >
                Sign In
              </button>
            )}
          </div>
        </div>

        {/* Mobile Compact Nav */}
        <div className="flex md:hidden items-center gap-1 overflow-x-auto border-t border-slate-100 px-4 py-2">
          {(
            [
              ['home', 'Hotels'],
              ['map', 'Map'],
              ['portal', 'My Bookings'],
              ['admin', 'Admin'],
            ] as const
          ).map(([tabId, label]) => (
            <button
              key={tabId}
              type="button"
              onClick={() => setActiveTab(tabId)}
              className={`rounded-md px-3 py-1 text-xs font-medium whitespace-nowrap shrink-0 ${
                activeTab === tabId ? 'bg-[#0F172A] text-white' : 'text-slate-600'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">
        {activeTab === 'home' && (
          <div>
            {/* Editorial Hero + Multi-Field Search Bar */}
            <section className="relative border-b border-[#E5E0D8] bg-[#0F172A] text-white overflow-hidden">
              <div className="absolute inset-0 opacity-45">
                <SafeImage
                  src="/src/assets/images/hero_aurelia_grand_1796229295278.jpg"
                  alt="Aurelia Grand India Flagship Hotel"
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="absolute inset-0 bg-gradient-to-b from-slate-950/60 via-slate-950/65 to-slate-950/90" />

              <div className="relative mx-auto max-w-7xl px-4 sm:px-6 py-16 sm:py-24 space-y-10">
                <div className="max-w-2xl space-y-4">
                  <motion.p
                    initial={{ opacity: 0, letterSpacing: '0.2em' }}
                    animate={{ opacity: 1, letterSpacing: '0.12em' }}
                    transition={{ duration: 0.7, ease: 'easeOut' }}
                    className="text-xs font-medium uppercase text-gold-shimmer"
                  >
                    India’s Most Celebrated Stays
                  </motion.p>
                  <motion.h1
                    initial={{ opacity: 0, y: 18 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.8, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
                    className="font-display font-semibold tracking-tight text-white"
                    style={{ fontSize: 'clamp(2.25rem, 4.2vw, 3.75rem)', lineHeight: 1.08, textWrap: 'balance' }}
                  >
                    Timeless Indian hospitality, ranked by guest love.
                  </motion.h1>
                  <motion.p
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.7, delay: 0.25, ease: 'easeOut' }}
                    className="text-sm sm:text-base text-slate-200 leading-relaxed max-w-xl"
                  >
                    Reserve palace suites and retreats across Udaipur, Mumbai, Shimla, and Jaipur in Indian Rupees with live room availability and instant confirmation.
                  </motion.p>
                </div>

                {/* Search & Availability Filter Bar */}
                <motion.form
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.7, delay: 0.35, ease: 'easeOut' }}
                  onSubmit={(e) => {
                    e.preventDefault();
                    fetchHotels();
                  }}
                  className="rounded-2xl border border-white/15 bg-white p-4 sm:p-5 text-slate-900 shadow-xl"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end">
                    <div className="lg:col-span-2">
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        Destination or Hotel in India
                      </label>
                      <div className="relative">
                        <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                        <input
                          type="text"
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          placeholder="Udaipur, Mumbai, Shimla, Jaipur..."
                          className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-2 text-xs text-slate-900"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        Check-In Date
                      </label>
                      <input
                        type="date"
                        min={todayIso}
                        value={checkInDate}
                        onChange={(e) => setCheckInDate(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 px-2.5 py-2 font-mono text-xs text-slate-900"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        Check-Out Date
                      </label>
                      <input
                        type="date"
                        min={checkInDate || todayIso}
                        value={checkOutDate}
                        onChange={(e) => setCheckOutDate(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 px-2.5 py-2 font-mono text-xs text-slate-900"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        Room Type & Max ₹
                      </label>
                      <div className="flex gap-1.5">
                        <select
                          value={roomTypeFilter}
                          onChange={(e) => setRoomTypeFilter(e.target.value as 'ALL' | RoomType)}
                          className="w-1/2 rounded-lg border border-slate-300 bg-white px-2 py-2 text-xs text-slate-900"
                        >
                          <option value="ALL">All Types</option>
                          <option value="Single">Single</option>
                          <option value="Double">Double</option>
                          <option value="Suite">Suite</option>
                        </select>
                        <input
                          type="number"
                          min="0"
                          value={maxPriceFilter}
                          onChange={(e) => setMaxPriceFilter(e.target.value)}
                          placeholder="Max ₹"
                          className="w-1/2 rounded-lg border border-slate-300 px-2 py-2 font-mono text-xs text-slate-900"
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#0F172A] px-4 py-2.5 text-xs font-medium text-white hover:bg-slate-800 transition-colors"
                    >
                      <Calendar className="h-3.5 w-3.5 text-[#D8B467]" />
                      Check Availability
                    </button>
                  </div>
                </motion.form>
              </div>
            </section>

            {/* Popular Indian Hotels Grid */}
            <section className="mx-auto max-w-7xl px-4 sm:px-6 py-14 space-y-8">
              <div className="border-b border-[#E5E0D8] pb-5">
                <p className="text-xs font-medium text-[#B48A3E]">Sorted by Popularity</p>
                <motion.h2
                  initial={{ opacity: 0, y: 12 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.4 }}
                  transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
                  className="mt-1 font-display text-3xl font-semibold text-slate-900"
                >
                  Most Popular Indian Hotels
                </motion.h2>
              </div>

              {loadingHotels ? (
                <div className="py-12 text-center text-sm text-slate-500">
                  Checking room availability...
                </div>
              ) : hotels.length === 0 ? (
                <div className="rounded-xl border border-[#E5E0D8] bg-white p-10 text-center space-y-3">
                  <p className="text-sm font-medium text-slate-900">
                    No Indian properties matched your selected city or rate filter.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setRoomTypeFilter('ALL');
                      setMaxPriceFilter('');
                    }}
                    className="rounded-lg bg-[#0F172A] px-4 py-2 text-xs font-medium text-white"
                  >
                    Reset Filters
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {hotels.map((hotel, index) => {
                    const availableCount = hotel.rooms.filter((r) => r.isAvailableForDates).length;
                    return (
                      <motion.article
                        key={hotel.hotelId}
                        initial={{ opacity: 0, y: 16 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true, amount: 0.2 }}
                        transition={{ duration: 0.5, delay: index * 0.07 }}
                        className="flex flex-col rounded-xl border border-[#E5E0D8] bg-white overflow-hidden transition-shadow hover:shadow-md"
                      >
                        <div className="aspect-[4/3] w-full overflow-hidden bg-[#EFECE5]">
                          <SafeImage
                            src={hotel.images[0] ?? ''}
                            alt={hotel.name}
                            className="h-full w-full object-cover transition-transform duration-500 hover:scale-105"
                          />
                        </div>

                        <div className="flex flex-1 flex-col justify-between p-5 space-y-4">
                          <div className="space-y-2">
                            <div className="text-xs text-slate-500 flex flex-wrap items-center gap-x-1.5">
                              <span className="font-semibold text-[#B48A3E]">
                                #{index + 1} Popular
                              </span>
                              <span>·</span>
                              <span>
                                {hotel.location.city}, {hotel.location.country}
                              </span>
                              <span>·</span>
                              <span className="font-medium text-slate-800">
                                {hotel.rating.toFixed(2)} ★
                              </span>
                            </div>

                            <h3 className="font-display text-2xl font-semibold text-slate-900 font-hover-track">
                              {hotel.name}
                            </h3>
                            <p className="text-xs leading-relaxed text-slate-600 line-clamp-3">
                              {hotel.description}
                            </p>
                            <p className="text-xs text-slate-500">
                              {hotel.facilities.slice(0, 3).join(' · ')}
                            </p>
                          </div>

                          <div className="border-t border-slate-100 pt-4 space-y-3">
                            <div className="flex items-baseline justify-between">
                              <div>
                                <span className="text-[11px] text-slate-500">From </span>
                                <span className="font-mono text-lg font-semibold text-slate-900 tabular-nums">
                                  {formatINR(hotel.startingPrice)}
                                </span>
                                <span className="text-xs text-slate-500"> / night</span>
                              </div>
                              <span className="text-xs font-medium text-emerald-700 tabular-nums">
                                {availableCount} of {hotel.rooms.length} rooms open
                              </span>
                            </div>

                            <div className="grid grid-cols-2 gap-2">
                              <button
                                type="button"
                                onClick={() => openHotelDetails(hotel)}
                                className="rounded-lg bg-[#0F172A] px-3 py-2 text-xs font-medium text-white hover:bg-slate-800 transition-colors"
                              >
                                View Rooms & Book
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setMapHotelId(hotel.hotelId);
                                  setActiveTab('map');
                                }}
                                className="inline-flex items-center justify-center gap-1 rounded-lg border border-[#E5E0D8] bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors"
                              >
                                <MapPin className="h-3.5 w-3.5 text-[#B48A3E]" />
                                Map
                              </button>
                            </div>
                          </div>
                        </div>
                      </motion.article>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Room Types & Signature Facilities */}
            <section className="border-y border-[#E5E0D8] bg-white py-14">
              <div className="mx-auto max-w-7xl px-4 sm:px-6 space-y-8">
                <div className="max-w-xl">
                  <p className="text-xs font-medium text-[#B48A3E]">Accommodations & Services</p>
                  <motion.h2
                    initial={{ opacity: 0, y: 12 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.4 }}
                    transition={{ duration: 0.65 }}
                    className="mt-1 font-display text-3xl font-semibold text-slate-900"
                  >
                    Room Categories & Facilities
                  </motion.h2>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="rounded-xl border border-[#E5E0D8] bg-[#F7F5F0] overflow-hidden">
                    <div className="aspect-[4/3]">
                      <SafeImage
                        src="/src/assets/images/room_deluxe_king_1796229296038.jpg"
                        alt="Single & Double Sanctuary Rooms"
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="p-5 space-y-1.5">
                      <div className="text-xs font-mono text-[#B48A3E]">Single & Double Rooms</div>
                      <h3 className="font-display text-xl font-semibold text-slate-900 font-hover-track">
                        Classic Courtyard & Lake Rooms
                      </h3>
                      <p className="text-xs leading-relaxed text-slate-600">
                        Handcrafted teak furnishings, rain showers, and 5% extended-stay savings on Single rooms booked for 5+ nights.
                      </p>
                    </div>
                  </div>

                  <div className="rounded-xl border border-[#E5E0D8] bg-[#F7F5F0] overflow-hidden">
                    <div className="aspect-[4/3]">
                      <SafeImage
                        src="/src/assets/images/room_presidential_suite_1796229295958.jpg"
                        alt="Presidential Suites"
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="p-5 space-y-1.5">
                      <div className="text-xs font-mono text-[#B48A3E]">Royal & Presidential Suites</div>
                      <h3 className="font-display text-xl font-semibold text-slate-900 font-hover-track">
                        Panoramic Parlor & Haveli Suites
                      </h3>
                      <p className="text-xs leading-relaxed text-slate-600">
                        Private dining verandas, butler service, and an automatic 10% privilege on stays of 4 nights or longer.
                      </p>
                    </div>
                  </div>

                  <div className="rounded-xl border border-[#E5E0D8] bg-[#F7F5F0] p-6 flex flex-col justify-between">
                    <div className="space-y-4">
                      <div className="text-xs font-mono text-[#B48A3E]">Signature Amenities</div>
                      <h3 className="font-display text-2xl font-semibold text-slate-900">
                        Indian Hospitality Refined
                      </h3>
                      <ul className="space-y-2.5 text-xs text-slate-700">
                        <li className="flex items-center gap-2">
                          <Compass className="h-4 w-4 text-[#B48A3E] shrink-0" />
                          <span>Ayurvedic Jiva spas, heated cedar pools, and lakefront dining</span>
                        </li>
                        <li className="flex items-center gap-2">
                          <ShieldCheck className="h-4 w-4 text-[#B48A3E] shrink-0" />
                          <span>24-hour royal butler service, private boat arrivals, and airport transfers</span>
                        </li>
                        <li className="flex items-center gap-2">
                          <CreditCard className="h-4 w-4 text-[#B48A3E] shrink-0" />
                          <span>Transparent INR pricing with UPI, cards, and instant booking receipts</span>
                        </li>
                      </ul>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveTab('map')}
                      className="mt-6 w-full rounded-lg border border-[#E5E0D8] bg-white px-4 py-2.5 text-xs font-medium text-slate-900 hover:bg-slate-50 transition-colors"
                    >
                      Explore Locations & Directions
                    </button>
                  </div>
                </div>
              </div>
            </section>

            {/* Customer Reviews */}
            <section className="mx-auto max-w-7xl px-4 sm:px-6 py-14 space-y-6">
              <div>
                <p className="text-xs font-medium text-[#B48A3E]">Guest Reflections</p>
                <motion.h2
                  initial={{ opacity: 0, y: 12 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.4 }}
                  transition={{ duration: 0.65 }}
                  className="mt-1 font-display text-3xl font-semibold text-slate-900"
                >
                  Verified Guest Reviews
                </motion.h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {allReviews.slice(0, 6).map((rev) => (
                  <div
                    key={rev.reviewId}
                    className="rounded-xl border border-[#E5E0D8] bg-white p-5 flex flex-col justify-between space-y-4"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center gap-1 text-[#B48A3E]">
                        {Array.from({ length: rev.rating }).map((_, idx) => (
                          <Star key={idx} className="h-3.5 w-3.5 fill-current" />
                        ))}
                      </div>
                      <p className="text-xs leading-relaxed text-slate-700">“{rev.comment}”</p>
                    </div>
                    <div className="border-t border-slate-100 pt-3 text-xs">
                      <div className="font-semibold text-slate-900">{rev.authorName}</div>
                      <div className="text-slate-500">
                        {rev.hotelName} · {rev.city}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}

        {activeTab === 'map' && activeMapHotel && (
          <section className="mx-auto max-w-7xl px-4 sm:px-6 py-10">
            <HotelLocationMap
              hotels={hotels}
              selectedHotel={activeMapHotel}
              onSelectHotel={(h) => setMapHotelId(h.hotelId)}
            />
          </section>
        )}

        {activeTab === 'portal' && (
          <section className="mx-auto max-w-7xl px-4 sm:px-6 py-10">
            {token && user ? (
              <CustomerPortal
                token={token}
                user={user}
                initialSection={portalSection}
                onUserUpdated={(updated) => setUser(updated)}
                onAccountRemoved={handleSignOut}
              />
            ) : (
              <div className="mx-auto max-w-lg rounded-2xl border border-[#E5E0D8] bg-white p-8 text-center space-y-4">
                <p className="text-xs font-medium text-[#B48A3E]">Guest Portal</p>
                <h2 className="font-display text-3xl font-semibold text-slate-900">
                  Check Booking Status & Profile
                </h2>
                <p className="text-sm text-slate-600">
                  Sign in to view your confirmed, past, and cancelled stays, update personal details, or manage account preferences.
                </p>
                <div className="flex justify-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => handleOpenAuth('login')}
                    className="rounded-lg bg-[#0F172A] px-5 py-2.5 text-xs font-medium text-white hover:bg-slate-800"
                  >
                    Sign In
                  </button>
                  <button
                    type="button"
                    onClick={() => handleOpenAuth('register')}
                    className="rounded-lg border border-[#E5E0D8] bg-white px-5 py-2.5 text-xs font-medium text-slate-800 hover:bg-slate-50"
                  >
                    Create Account
                  </button>
                </div>
              </div>
            )}
          </section>
        )}

        {activeTab === 'admin' && (
          <section className="mx-auto max-w-7xl px-4 sm:px-6 py-10">
            {token && user && (user.role === 'ADMIN' || user.role === 'STAFF') ? (
              <AdminDashboard token={token} onDataChanged={fetchHotels} />
            ) : (
              <div className="mx-auto max-w-lg rounded-2xl border border-[#E5E0D8] bg-white p-8 text-center space-y-4">
                <ShieldCheck className="mx-auto h-8 w-8 text-[#B48A3E]" />
                <h2 className="font-display text-3xl font-semibold text-slate-900">
                  Staff & Administrator Sign In
                </h2>
                <p className="text-sm text-slate-600">
                  Sign in with a Staff or Administrator account to manage properties, room inventory, INR pricing, and guest bookings.
                </p>
                <div className="flex flex-wrap justify-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => handleOpenAuth('login')}
                    className="rounded-lg bg-[#0F172A] px-5 py-2.5 text-xs font-medium text-white hover:bg-slate-800"
                  >
                    Staff / Admin Sign In
                  </button>
                  {!adminConfigured && (
                    <button
                      type="button"
                      onClick={() => handleOpenAuth('claim-admin')}
                      className="rounded-lg border border-[#B48A3E] bg-white px-5 py-2.5 text-xs font-medium text-[#8B6829] hover:bg-amber-50"
                    >
                      Claim Admin Setup
                    </button>
                  )}
                </div>
              </div>
            )}
          </section>
        )}
      </main>

      {/* Contact & Hospitality Footer */}
      <footer className="border-t border-[#E5E0D8] bg-[#0F172A] text-slate-300">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-12 grid grid-cols-1 md:grid-cols-3 gap-8 text-xs">
          <div className="space-y-2">
            <div className="font-display text-xl font-semibold text-white">Aurelia Grand India</div>
            <p className="leading-relaxed text-slate-400">
              Curated luxury palaces, coastal residences, and Himalayan sanctuaries across Udaipur, Mumbai, Shimla, and Jaipur.
            </p>
          </div>
          <div className="space-y-2">
            <div className="font-semibold text-white">Concierge & Contact</div>
            <div className="flex items-center gap-2">
              <MapPin className="h-3.5 w-3.5 text-[#D8B467]" />
              <span>Apollo Bunder, Colaba, Mumbai, Maharashtra 400001</span>
            </div>
            <div className="flex items-center gap-2">
              <Mail className="h-3.5 w-3.5 text-[#D8B467]" />
              <span>concierge@aureliagrand.in</span>
            </div>
            <div className="flex items-center gap-2">
              <Phone className="h-3.5 w-3.5 text-[#D8B467]" />
              <span className="font-mono">+91-22-5550-0100 · 24/7 Front Desk</span>
            </div>
          </div>
          <div className="space-y-2">
            <div className="font-semibold text-white">Explore</div>
            <div className="flex flex-col items-start gap-1.5">
              <button type="button" onClick={() => setActiveTab('home')} className="hover:text-white">
                Popular Indian Hotels
              </button>
              <button type="button" onClick={() => setActiveTab('map')} className="hover:text-white">
                Locations & Driving Directions
              </button>
              <button type="button" onClick={() => setActiveTab('portal')} className="hover:text-white">
                Check Booking Status
              </button>
            </div>
          </div>
        </div>
      </footer>

      {/* Hotel Details & Online Booking Modal */}
      {selectedHotel && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 overflow-y-auto">
          <div className="my-auto w-full max-w-4xl rounded-2xl border border-[#E5E0D8] bg-white shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <div>
                <div className="text-xs text-slate-500">
                  {selectedHotel.location.city}, {selectedHotel.location.country} · {selectedHotel.rating.toFixed(2)} ★
                </div>
                <h2 className="font-display text-2xl font-semibold text-slate-900">
                  {selectedHotel.name}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedHotel(null)}
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Close
              </button>
            </div>

            <div className="overflow-y-auto p-6 space-y-6">
              {/* Photo Strip */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {selectedHotel.images.slice(0, 3).map((img, i) => (
                  <div key={i} className="aspect-[4/3] rounded-xl overflow-hidden bg-[#EFECE5]">
                    <SafeImage src={img} alt={selectedHotel.name} className="h-full w-full object-cover" />
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Left: Description, Facilities, Room Selection */}
                <div className="lg:col-span-7 space-y-5">
                  <div>
                    <p className="text-sm leading-relaxed text-slate-700">{selectedHotel.description}</p>
                    <p className="mt-2 text-xs text-slate-500">
                      Address: {selectedHotel.location.address} · Facilities: {selectedHotel.facilities.join(' · ')}
                    </p>
                  </div>

                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-semibold text-slate-900">
                        Available Room Types ({checkInDate} → {checkOutDate})
                      </h3>
                    </div>

                    {selectedHotel.rooms.map((room) => {
                      const isPicked = selectedRoomId === room.roomId;
                      return (
                        <button
                          key={room.roomId}
                          type="button"
                          disabled={!room.isAvailableForDates}
                          onClick={() => setSelectedRoomId(room.roomId)}
                          className={`w-full text-left rounded-xl border p-4 transition-colors flex flex-wrap items-center justify-between gap-3 ${
                            !room.isAvailableForDates
                              ? 'border-slate-200 bg-slate-50 opacity-55 cursor-not-allowed'
                              : isPicked
                                ? 'border-[#0F172A] bg-[#F7F5F0]'
                                : 'border-[#E5E0D8] bg-white hover:bg-slate-50'
                          }`}
                        >
                          <div className="space-y-1">
                            <div className="text-sm font-semibold text-slate-900">
                              {room.roomType} · Room #{room.roomNumber}
                            </div>
                            <div className="text-xs text-slate-600">
                              Sleeps {room.capacity} · {room.facilities.join(' · ')}
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="font-mono text-base font-semibold text-slate-900 tabular-nums">
                              {formatINR(room.pricePerNight)}
                              <span className="text-xs font-normal text-slate-500">/night</span>
                            </div>
                            <div
                              className={`text-[11px] font-medium ${
                                room.isAvailableForDates ? 'text-emerald-700' : 'text-red-600'
                              }`}
                            >
                              {room.isAvailableForDates ? 'Available' : 'Booked for Dates'}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Right: Online Reservation & Price Quote Form */}
                <form
                  onSubmit={handleConfirmBooking}
                  className="lg:col-span-5 rounded-xl border border-[#E5E0D8] bg-[#F7F5F0] p-5 space-y-4"
                >
                  <h3 className="font-display text-xl font-semibold text-slate-900">
                    Reserve Your Stay
                  </h3>

                  {bookingError && (
                    <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
                      {bookingError}
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-medium text-slate-700 mb-1">Check-In</label>
                      <input
                        required
                        type="date"
                        min={todayIso}
                        value={checkInDate}
                        onChange={(e) => setCheckInDate(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 font-mono text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-slate-700 mb-1">Check-Out</label>
                      <input
                        required
                        type="date"
                        min={checkInDate || todayIso}
                        value={checkOutDate}
                        onChange={(e) => setCheckOutDate(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 font-mono text-xs"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium text-slate-700 mb-1">Guest Full Name</label>
                    <input
                      required
                      type="text"
                      value={guestName}
                      onChange={(e) => setGuestName(e.target.value)}
                      placeholder="Aarav Mehta"
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium text-slate-700 mb-1">Guest Email</label>
                    <input
                      required
                      type="email"
                      value={guestEmail}
                      onChange={(e) => setGuestEmail(e.target.value)}
                      placeholder="aarav.mehta@example.in"
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium text-slate-700 mb-1">Payment Method</label>
                    <select
                      value={paymentMethod}
                      onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                    >
                      <option value="UPI">Instant UPI</option>
                      <option value="CREDIT_CARD">Credit Card</option>
                      <option value="DEBIT_CARD">Debit Card</option>
                      <option value="BANK_TRANSFER">NetBanking / Transfer</option>
                    </select>
                  </div>

                  {stayQuote && selectedRoomObj && (
                    <div className="border-t border-[#E5E0D8] pt-3 space-y-1.5 text-xs">
                      <div className="flex justify-between text-slate-600">
                        <span>
                          {selectedRoomObj.roomType} #{selectedRoomObj.roomNumber} × {stayQuote.nights} nights
                        </span>
                        <span className="font-mono tabular-nums">{formatINR(stayQuote.subtotal, true)}</span>
                      </div>
                      {stayQuote.discountLabel && (
                        <div className="text-[11px] text-emerald-700">{stayQuote.discountLabel} applied</div>
                      )}
                      <div className="flex justify-between text-slate-600">
                        <span>Hospitality GST (12%)</span>
                        <span className="font-mono tabular-nums">{formatINR(stayQuote.tax, true)}</span>
                      </div>
                      <div className="flex justify-between border-t border-[#E5E0D8] pt-2 text-sm font-semibold text-slate-900">
                        <span>Total Stay Price</span>
                        <span className="font-mono tabular-nums">{formatINR(stayQuote.total, true)}</span>
                      </div>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={bookingSubmitting || !selectedRoomObj || !selectedRoomObj.isAvailableForDates}
                    className="w-full rounded-lg bg-[#0F172A] px-4 py-2.5 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-50 transition-colors"
                  >
                    {bookingSubmitting
                      ? 'Confirming Reservation...'
                      : user
                        ? 'Confirm Booking & Pay'
                        : 'Sign In & Confirm Booking'}
                  </button>
                </form>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Booking Confirmation Receipt Modal */}
      {confirmedReceipt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4">
          <div className="w-full max-w-md rounded-2xl border border-[#E5E0D8] bg-white p-7 shadow-2xl space-y-5">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="h-8 w-8 text-emerald-600 shrink-0" />
              <div>
                <p className="text-xs font-medium text-emerald-700">Reservation Confirmed</p>
                <h3 className="font-display text-2xl font-semibold text-slate-900">
                  Booking ID: <span className="font-mono">{confirmedReceipt.bookingId}</span>
                </h3>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-[#F7F5F0] p-4 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Property</span>
                <span className="font-medium text-slate-900">{confirmedReceipt.hotelName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Room</span>
                <span className="font-medium text-slate-900">
                  {confirmedReceipt.roomType} #{confirmedReceipt.roomNumber}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Dates</span>
                <span className="font-mono text-slate-900 tabular-nums">
                  {confirmedReceipt.checkInDate} → {confirmedReceipt.checkOutDate}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Payment Reference</span>
                <span className="font-mono text-slate-900">
                  {confirmedReceipt.payment.paymentId} ({confirmedReceipt.payment.paymentStatus})
                </span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-2 text-sm font-semibold text-slate-900">
                <span>Total Paid</span>
                <span className="font-mono tabular-nums">{formatINR(confirmedReceipt.totalPrice, true)}</span>
              </div>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setConfirmedReceipt(null);
                  setPortalSection('bookings');
                  setActiveTab('portal');
                }}
                className="flex-1 rounded-lg bg-[#0F172A] px-4 py-2.5 text-xs font-medium text-white hover:bg-slate-800"
              >
                Check Booking Status
              </button>
              <button
                type="button"
                onClick={() => setConfirmedReceipt(null)}
                className="rounded-lg border border-slate-300 px-4 py-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Auth Modal */}
      {authModalOpen && (
        <AuthModal
          initialMode={authInitialMode}
          onSuccess={handleAuthSuccess}
          onClose={() => setAuthModalOpen(false)}
        />
      )}
    </div>
  );
}
