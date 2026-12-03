import React, { useEffect, useState } from 'react';
import { AdminOverviewData, BookingStatus, RoomType } from '../types/hms';
import { formatINR } from '../utils/currency';

interface AdminDashboardProps {
  token: string;
  onDataChanged: () => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({ token, onDataChanged }) => {
  const [data, setData] = useState<AdminOverviewData | null>(null);
  const [tab, setTab] = useState<'bookings' | 'hotels' | 'rooms' | 'customers'>('bookings');
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  // Add Hotel form
  const [hotelName, setHotelName] = useState('');
  const [hotelCity, setHotelCity] = useState('');
  const [hotelAddress, setHotelAddress] = useState('');
  const [hotelDesc, setHotelDesc] = useState('');
  const [hotelPopularity, setHotelPopularity] = useState('90');

  // Add Room form
  const [roomHotelId, setRoomHotelId] = useState('');
  const [roomNumber, setRoomNumber] = useState('');
  const [roomType, setRoomType] = useState<RoomType>('Double');
  const [roomPrice, setRoomPrice] = useState('9500');
  const [roomCap, setRoomCap] = useState('2');

  // Editable prices state
  const [priceEdits, setPriceEdits] = useState<Record<string, string>>({});

  const fetchOverview = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/overview', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json();
      if (res.ok) {
        setData(json);
        if (!roomHotelId && json.hotels?.length > 0) {
          setRoomHotelId(json.hotels[0].hotelId);
        }
      } else {
        setFeedback({ kind: 'err', text: json.error || 'Failed to load admin overview.' });
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOverview();
  }, [token]);

  const handleCreateHotel = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    const res = await fetch('/api/admin/hotels', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        name: hotelName,
        city: hotelCity,
        country: 'India',
        address: hotelAddress,
        description: hotelDesc,
        popularityScore: Number(hotelPopularity) || 88,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      setFeedback({ kind: 'err', text: json.error || 'Failed to create hotel.' });
      return;
    }
    setHotelName('');
    setHotelCity('');
    setHotelAddress('');
    setHotelDesc('');
    setFeedback({ kind: 'ok', text: `Added property: ${json.hotel.name}` });
    fetchOverview();
    onDataChanged();
  };

  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    const res = await fetch('/api/admin/rooms', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        hotelId: roomHotelId,
        roomNumber,
        roomType,
        pricePerNight: Number(roomPrice),
        capacity: Number(roomCap),
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      setFeedback({ kind: 'err', text: json.error || 'Failed to add room.' });
      return;
    }
    setRoomNumber('');
    setFeedback({ kind: 'ok', text: `Added Room #${json.room.roomNumber}` });
    fetchOverview();
    onDataChanged();
  };

  const handleUpdateRoom = async (roomId: string, defaultPrice: number, available: boolean) => {
    setFeedback(null);
    const priceVal = Number(priceEdits[roomId] ?? defaultPrice);
    const res = await fetch(`/api/admin/rooms/${roomId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ pricePerNight: priceVal, available }),
    });
    const json = await res.json();
    if (!res.ok) {
      setFeedback({ kind: 'err', text: json.error || 'Update failed.' });
      return;
    }
    setFeedback({
      kind: 'ok',
      text: `Updated Room #${json.room.roomNumber} (${formatINR(json.room.pricePerNight)}/night)`,
    });
    fetchOverview();
    onDataChanged();
  };

  const handleBookingStatus = async (bookingId: string, status: BookingStatus) => {
    setFeedback(null);
    const res = await fetch(`/api/admin/bookings/${bookingId}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      setFeedback({ kind: 'ok', text: `Booking ${bookingId} updated to ${status}.` });
      fetchOverview();
      onDataChanged();
    }
  };

  if (loading && !data) {
    return <div className="py-16 text-center text-sm text-slate-500">Loading administrator telemetry...</div>;
  }

  if (!data) {
    return <div className="py-16 text-center text-sm text-red-600">{feedback?.text || 'Access denied.'}</div>;
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E5E0D8] pb-5">
        <div>
          <p className="text-xs font-medium text-[#B48A3E]">Operations & Reporting</p>
          <h2 className="mt-1 font-display text-3xl font-semibold text-slate-900">
            Hotel Administration Console
          </h2>
        </div>
      </div>

      {/* 4 KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-[#E5E0D8] bg-white p-5">
          <div className="text-xs text-slate-500">Total Bookings</div>
          <div className="mt-1 text-2xl font-semibold text-slate-900 tabular-nums">{data.stats.totalBookings}</div>
        </div>
        <div className="rounded-xl border border-[#E5E0D8] bg-white p-5">
          <div className="text-xs text-slate-500">Total Revenue (Incl. GST)</div>
          <div className="mt-1 text-2xl font-semibold text-emerald-700 tabular-nums">
            {formatINR(data.stats.totalRevenue, true)}
          </div>
        </div>
        <div className="rounded-xl border border-[#E5E0D8] bg-white p-5">
          <div className="text-xs text-slate-500">Occupied Rooms</div>
          <div className="mt-1 text-2xl font-semibold text-slate-900 tabular-nums">{data.stats.occupiedRooms}</div>
        </div>
        <div className="rounded-xl border border-[#E5E0D8] bg-white p-5">
          <div className="text-xs text-slate-500">Available Rooms</div>
          <div className="mt-1 text-2xl font-semibold text-blue-700 tabular-nums">{data.stats.availableRooms}</div>
        </div>
      </div>

      {feedback && (
        <div
          className={`flex items-center justify-between rounded-lg border px-4 py-3 text-sm ${
            feedback.kind === 'ok'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
              : 'border-red-200 bg-red-50 text-red-900'
          }`}
        >
          <span>{feedback.text}</span>
          <button type="button" onClick={() => setFeedback(null)} className="text-xs underline">
            Dismiss
          </button>
        </div>
      )}

      {/* Segmented Tabs */}
      <div className="flex items-center gap-1 rounded-lg bg-[#EFECE5] p-1 w-fit text-xs">
        {(
          [
            ['bookings', 'Bookings & Payments'],
            ['rooms', 'Rooms & Prices'],
            ['hotels', 'Hotels & Catalog'],
            ['customers', 'Customers'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`rounded-md px-3.5 py-2 font-medium transition-colors whitespace-nowrap shrink-0 ${
              tab === id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'bookings' && (
        <div className="rounded-xl border border-[#E5E0D8] bg-white overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 font-medium text-slate-600">
              <tr>
                <th className="px-5 py-3.5">Booking</th>
                <th className="px-4 py-3.5">Guest</th>
                <th className="px-4 py-3.5">Property & Room</th>
                <th className="px-4 py-3.5">Dates</th>
                <th className="px-4 py-3.5 text-right">Amount</th>
                <th className="px-4 py-3.5">Payment</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Workflow</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.bookings.map((b) => (
                <tr key={b.bookingId} className="hover:bg-slate-50/70">
                  <td className="px-5 py-3 font-mono font-semibold text-slate-900">{b.bookingId}</td>
                  <td className="px-4 py-3">
                    <div className="font-medium text-slate-900">{b.guestName}</div>
                    <div className="text-slate-500">{b.guestEmail}</div>
                  </td>
                  <td className="px-4 py-3">
                    <div>{b.hotelName}</div>
                    <div className="text-slate-500">
                      {b.roomType} #{b.roomNumber}
                    </div>
                  </td>
                  <td className="px-4 py-3 font-mono tabular-nums text-slate-700">
                    {b.checkInDate} → {b.checkOutDate}
                  </td>
                  <td className="px-4 py-3 text-right font-mono font-semibold tabular-nums">
                    {formatINR(b.totalPrice, true)}
                  </td>
                  <td className="px-4 py-3">
                    {b.payment.paymentStatus} · {b.payment.paymentMethod}
                  </td>
                  <td className="px-4 py-3 font-medium">{b.status}</td>
                  <td className="px-5 py-3 text-right space-x-2 whitespace-nowrap">
                    {b.status === 'CONFIRMED' && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleBookingStatus(b.bookingId, 'CHECKED_OUT')}
                          className="rounded bg-emerald-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-emerald-700"
                        >
                          Check-Out
                        </button>
                        <button
                          type="button"
                          onClick={() => handleBookingStatus(b.bookingId, 'CANCELLED')}
                          className="rounded border border-red-200 px-2.5 py-1 text-xs font-medium text-red-600 hover:bg-red-50"
                        >
                          Cancel
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'rooms' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleCreateRoom}
            className="lg:col-span-4 rounded-xl border border-[#E5E0D8] bg-white p-5 space-y-3"
          >
            <h3 className="text-sm font-semibold text-slate-900">Add Room</h3>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Property</label>
              <select
                value={roomHotelId}
                onChange={(e) => setRoomHotelId(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
              >
                {data.hotels.map((h) => (
                  <option key={h.hotelId} value={h.hotelId}>
                    {h.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Room #</label>
                <input
                  required
                  type="text"
                  value={roomNumber}
                  onChange={(e) => setRoomNumber(e.target.value)}
                  placeholder="309"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Type</label>
                <select
                  value={roomType}
                  onChange={(e) => setRoomType(e.target.value as RoomType)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                >
                  <option value="Single">Single</option>
                  <option value="Double">Double</option>
                  <option value="Suite">Suite</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Rate (₹)</label>
                <input
                  required
                  type="number"
                  min="1"
                  value={roomPrice}
                  onChange={(e) => setRoomPrice(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Capacity</label>
                <input
                  required
                  type="number"
                  min="1"
                  value={roomCap}
                  onChange={(e) => setRoomCap(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs"
                />
              </div>
            </div>
            <button
              type="submit"
              className="w-full rounded-lg bg-[#0F172A] px-4 py-2 text-xs font-medium text-white"
            >
              Add Room
            </button>
          </form>

          <div className="lg:col-span-8 rounded-xl border border-[#E5E0D8] bg-white overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 font-medium text-slate-600">
                <tr>
                  <th className="px-4 py-3">Property</th>
                  <th className="px-4 py-3">Room</th>
                  <th className="px-4 py-3">Nightly Rate (₹)</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Save</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.rooms.map((r) => (
                  <tr key={r.roomId}>
                    <td className="px-4 py-3 font-medium text-slate-900">{r.hotelName}</td>
                    <td className="px-4 py-3 font-mono">
                      #{r.roomNumber} · {r.roomType}
                    </td>
                    <td className="px-4 py-3">
                      <input
                        type="number"
                        step="1"
                        value={priceEdits[r.roomId] ?? String(r.pricePerNight)}
                        onChange={(e) =>
                          setPriceEdits((prev) => ({ ...prev, [r.roomId]: e.target.value }))
                        }
                        className="w-24 rounded border border-slate-300 px-2 py-1 font-mono text-xs tabular-nums"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => handleUpdateRoom(r.roomId, r.pricePerNight, !r.available)}
                        className={`text-xs font-medium underline ${
                          r.available ? 'text-emerald-700' : 'text-red-600'
                        }`}
                      >
                        {r.available ? 'Operational' : 'Blocked'}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => handleUpdateRoom(r.roomId, r.pricePerNight, r.available)}
                        className="rounded bg-[#0F172A] px-3 py-1 text-xs font-medium text-white"
                      >
                        Update
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'hotels' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleCreateHotel}
            className="lg:col-span-5 rounded-xl border border-[#E5E0D8] bg-white p-5 space-y-3"
          >
            <h3 className="text-sm font-semibold text-slate-900">Register Indian Property</h3>
            <input
              required
              type="text"
              value={hotelName}
              onChange={(e) => setHotelName(e.target.value)}
              placeholder="Hotel Name"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                required
                type="text"
                value={hotelCity}
                onChange={(e) => setHotelCity(e.target.value)}
                placeholder="City (e.g. Udaipur, Goa)"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
              <input
                required
                type="number"
                min="1"
                max="100"
                value={hotelPopularity}
                onChange={(e) => setHotelPopularity(e.target.value)}
                placeholder="Popularity (1-100)"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs"
              />
            </div>
            <input
              required
              type="text"
              value={hotelAddress}
              onChange={(e) => setHotelAddress(e.target.value)}
              placeholder="Street Address, India"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
            <textarea
              rows={2}
              value={hotelDesc}
              onChange={(e) => setHotelDesc(e.target.value)}
              placeholder="Description"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
            <button
              type="submit"
              className="w-full rounded-lg bg-[#0F172A] px-4 py-2 text-xs font-medium text-white"
            >
              Create Property
            </button>
          </form>

          <div className="lg:col-span-7 space-y-3">
            {[...data.hotels]
              .sort((a, b) => (b.popularityScore ?? 0) - (a.popularityScore ?? 0))
              .map((h) => (
                <div key={h.hotelId} className="rounded-xl border border-[#E5E0D8] bg-white p-4 flex justify-between gap-4">
                  <div>
                    <div className="text-xs text-slate-500">
                      {h.location.city}, {h.location.country} · Popularity {h.popularityScore ?? 90}/100
                    </div>
                    <div className="text-sm font-semibold text-slate-900">{h.name}</div>
                    <div className="mt-1 text-xs text-slate-600">{h.location.address}</div>
                  </div>
                  <div className="text-right font-mono text-xs text-slate-700 shrink-0 tabular-nums">
                    Rating {h.rating.toFixed(2)}
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}

      {tab === 'customers' && (
        <div className="rounded-xl border border-[#E5E0D8] bg-white overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 font-medium text-slate-600">
              <tr>
                <th className="px-5 py-3">User ID</th>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Phone</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-5 py-3">Account State</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.customers.map((c) => (
                <tr key={c.userId}>
                  <td className="px-5 py-3 font-mono">{c.userId}</td>
                  <td className="px-4 py-3 font-medium text-slate-900">{c.fullName}</td>
                  <td className="px-4 py-3 text-slate-600">{c.email}</td>
                  <td className="px-4 py-3 font-mono">{c.phone}</td>
                  <td className="px-4 py-3 font-medium">{c.role}</td>
                  <td className="px-5 py-3">{c.active ? 'Active' : 'Deactivated'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
