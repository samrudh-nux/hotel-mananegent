import React, { useMemo, useState } from 'react';
import { CalendarSearch, CheckCircle2, Plus, Receipt, XCircle } from 'lucide-react';
import {
  Booking,
  DoubleRoom,
  Guest,
  Hotel,
  HotelException,
  RoomKind,
  SingleRoom,
  SuiteRoom,
  diffDays,
} from '../engine/hotelOopEngine';

interface FrontDeskWorkspaceProps {
  hotel: Hotel;
  version: number;
  onHotelMutated: () => void;
}

export const FrontDeskWorkspace: React.FC<FrontDeskWorkspaceProps> = ({
  hotel,
  version,
  onHotelMutated,
}) => {
  const [checkIn, setCheckIn] = useState('2026-12-08');
  const [checkOut, setCheckOut] = useState('2026-12-12');
  const [roomFilter, setRoomFilter] = useState<'ALL' | RoomKind>('ALL');
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  // Add Room Form
  const [newRoomKind, setNewRoomKind] = useState<RoomKind>('Single');
  const [newRoomNumber, setNewRoomNumber] = useState('103');
  const [newRoomPrice, setNewRoomPrice] = useState('135');
  const [newRoomFloor, setNewRoomFloor] = useState('1');
  const [optionFlag1, setOptionFlag1] = useState(true);
  const [optionFlag2, setOptionFlag2] = useState(true);
  const [bedSize, setBedSize] = useState('Queen');

  // Booking Modal / Inline Drawer
  const [bookingRoomNum, setBookingRoomNum] = useState<number | null>(null);
  const [guestName, setGuestName] = useState('');
  const [guestEmail, setGuestEmail] = useState('');
  const [guestPhone, setGuestPhone] = useState('');
  const [guestGovId, setGuestGovId] = useState('');

  // Check-Out & Billing Modal
  const [checkoutTarget, setCheckoutTarget] = useState<Booking | null>(null);
  const [extraDesc, setExtraDesc] = useState('Room Service Dinner');
  const [extraAmount, setExtraAmount] = useState('42.00');
  const [pendingExtras, setPendingExtras] = useState<Record<string, number>>({});
  const [displayedInvoice, setDisplayedInvoice] = useState<string | null>(null);

  const dateRangeValid = useMemo(() => {
    return checkIn < checkOut && /^\d{4}-\d{2}-\d{2}$/.test(checkIn) && /^\d{4}-\d{2}-\d{2}$/.test(checkOut);
  }, [checkIn, checkOut]);

  const nightsPreview = useMemo(() => {
    if (!dateRangeValid) return 1;
    return Math.max(1, diffDays(checkIn, checkOut));
  }, [checkIn, checkOut, dateRangeValid]);

  const rooms = useMemo(() => {
    const all = hotel.getAllRooms();
    return roomFilter === 'ALL' ? all : all.filter((r) => r.getRoomType() === roomFilter);
  }, [hotel, roomFilter, version]);

  const bookings = useMemo(() => hotel.getBookings(), [hotel, version]);

  const metrics = useMemo(() => {
    let active = 0;
    let realized = 0;
    let projected = 0;
    for (const b of bookings) {
      if (b.reservation.status === 'CONFIRMED') {
        active++;
        projected += b.calculateTotalBill();
      } else if (b.reservation.status === 'CHECKED_OUT') {
        realized += b.calculateTotalBill();
      }
    }
    return {
      totalRooms: hotel.getAllRooms().length,
      activeBookings: active,
      realizedRevenue: realized,
      projectedRevenue: projected,
    };
  }, [hotel, bookings]);

  const handleAddRoom = (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    try {
      const num = Number.parseInt(newRoomNumber, 10);
      const price = Number.parseFloat(newRoomPrice);
      const floor = Number.parseInt(newRoomFloor, 10);
      if (Number.isNaN(num) || Number.isNaN(price) || Number.isNaN(floor)) {
        throw new Error('Room number, nightly price, and floor must be valid numbers.');
      }
      const room =
        newRoomKind === 'Single'
          ? new SingleRoom(num, price, floor, optionFlag1, bedSize)
          : newRoomKind === 'Double'
            ? new DoubleRoom(num, price, floor, optionFlag1, optionFlag2)
            : new SuiteRoom(num, price, floor, optionFlag1, optionFlag2);
      hotel.addRoom(room);
      onHotelMutated();
      setFeedback({ kind: 'ok', text: `Added ${room.getRoomType()} Room #${room.roomNumber} to inventory.` });
      setNewRoomNumber(String(num + 1));
    } catch (err) {
      const msg =
        err instanceof HotelException
          ? `[${err.errorCode}] ${err.message}`
          : err instanceof Error
            ? err.message
            : 'Failed to add room.';
      setFeedback({ kind: 'err', text: msg });
    }
  };

  const handleConfirmBooking = (e: React.FormEvent) => {
    e.preventDefault();
    if (bookingRoomNum === null) return;
    setFeedback(null);
    try {
      const guest = new Guest(
        `G-${Math.floor(10000 + Math.random() * 89999)}`,
        guestName,
        guestEmail,
        guestPhone,
        guestGovId
      );
      const booking = hotel.bookRoom(bookingRoomNum, guest, checkIn, checkOut);
      onHotelMutated();
      setDisplayedInvoice(booking.generateFormattedBill());
      setFeedback({
        kind: 'ok',
        text: `Booking ${booking.bookingId} confirmed for Room #${bookingRoomNum} (${nightsPreview} nights).`,
      });
      setBookingRoomNum(null);
      setGuestName('');
      setGuestEmail('');
      setGuestPhone('');
      setGuestGovId('');
    } catch (err) {
      const msg =
        err instanceof HotelException
          ? `[${err.errorCode}] ${err.message}`
          : err instanceof Error
            ? err.message
            : 'Booking failed.';
      setFeedback({ kind: 'err', text: msg });
    }
  };

  const handleCancelBooking = (bookingId: string) => {
    setFeedback(null);
    try {
      hotel.cancelBooking(bookingId);
      onHotelMutated();
      setFeedback({ kind: 'ok', text: `Booking ${bookingId} cancelled and room dates released.` });
    } catch (err) {
      setFeedback({
        kind: 'err',
        text: err instanceof Error ? err.message : 'Unable to cancel booking.',
      });
    }
  };

  const handleAddPendingExtra = () => {
    const amt = Number.parseFloat(extraAmount);
    if (!extraDesc.trim() || Number.isNaN(amt) || amt <= 0) {
      setFeedback({ kind: 'err', text: 'Extra charge requires a description and positive amount.' });
      return;
    }
    setPendingExtras((prev) => ({
      ...prev,
      [extraDesc.trim()]: (prev[extraDesc.trim()] ?? 0) + amt,
    }));
  };

  const handleFinalizeCheckout = () => {
    if (!checkoutTarget) return;
    setFeedback(null);
    try {
      const invoice = hotel.checkOutGuest(checkoutTarget.bookingId, pendingExtras);
      onHotelMutated();
      setDisplayedInvoice(invoice);
      setFeedback({
        kind: 'ok',
        text: `Checked out ${checkoutTarget.bookingId} and generated final Billable invoice.`,
      });
      setCheckoutTarget(null);
      setPendingExtras({});
    } catch (err) {
      setFeedback({
        kind: 'err',
        text: err instanceof Error ? err.message : 'Check-out failed.',
      });
    }
  };

  return (
    <div className="space-y-6">
      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-xs text-slate-500">Total Inventory</div>
          <div className="mt-1 text-2xl font-semibold text-slate-900 tabular-nums">{metrics.totalRooms} Rooms</div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-xs text-slate-500">Confirmed Stays</div>
          <div className="mt-1 text-2xl font-semibold text-slate-900 tabular-nums">{metrics.activeBookings} Active</div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-xs text-slate-500">Realized Revenue (Incl. Tax)</div>
          <div className="mt-1 text-2xl font-semibold text-emerald-700 tabular-nums">
            ${metrics.realizedRevenue.toFixed(2)}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-xs text-slate-500">Projected Revenue</div>
          <div className="mt-1 text-2xl font-semibold text-blue-700 tabular-nums">
            ${metrics.projectedRevenue.toFixed(2)}
          </div>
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
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-xs font-medium underline ml-4 whitespace-nowrap"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Availability Checker & Room Table */}
      <div className="rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 px-5 py-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Room Availability & Polymorphic Pricing</h2>
            <p className="text-xs text-slate-500">
              Checks <span className="font-mono text-slate-700">Hotel.isRoomAvailable()</span> and computes dynamic stay totals via <span className="font-mono text-slate-700">Room.calculatePrice({nightsPreview})</span>.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 text-xs">
              <CalendarSearch className="h-4 w-4 text-slate-400" />
              <label className="text-slate-600" htmlFor="fd-checkin">Check-In</label>
              <input
                id="fd-checkin"
                type="date"
                value={checkIn}
                onChange={(e) => setCheckIn(e.target.value)}
                className="rounded-md border border-slate-300 px-2.5 py-1.5 font-mono text-xs text-slate-900"
              />
              <label className="text-slate-600" htmlFor="fd-checkout">Check-Out</label>
              <input
                id="fd-checkout"
                type="date"
                value={checkOut}
                onChange={(e) => setCheckOut(e.target.value)}
                className="rounded-md border border-slate-300 px-2.5 py-1.5 font-mono text-xs text-slate-900"
              />
            </div>

            <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
              {(['ALL', 'Single', 'Double', 'Suite'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setRoomFilter(tab)}
                  className={`rounded-md px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    roomFilter === tab
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab === 'ALL' ? 'All Types' : tab}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-600">
              <tr>
                <th className="px-5 py-3">Room #</th>
                <th className="px-4 py-3">Subclass</th>
                <th className="px-4 py-3">Amenities & Polymorphic Rule</th>
                <th className="px-4 py-3 text-right">Base / Night</th>
                <th className="px-4 py-3 text-right">{nightsPreview}-Night Quote</th>
                <th className="px-4 py-3">Availability</th>
                <th className="px-5 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rooms.map((room) => {
                const available = dateRangeValid
                  ? hotel.isRoomAvailable(room.roomNumber, checkIn, checkOut)
                  : false;
                const quote = room.calculatePrice(nightsPreview);
                return (
                  <tr key={room.roomNumber} className="hover:bg-slate-50/70 transition-colors">
                    <td className="px-5 py-3 font-mono font-semibold text-slate-900 tabular-nums">
                      #{room.roomNumber}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900">{room.getRoomType()}Room</div>
                      <div className="text-xs text-slate-500">Floor {room.floor} · Max {room.maxOccupancy}</div>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600 max-w-md">
                      {room.getAmenitiesSummary()}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-slate-700 tabular-nums">
                      ${room.basePricePerNight.toFixed(2)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-semibold text-slate-900 tabular-nums">
                      ${quote.toFixed(2)}
                    </td>
                    <td className="px-4 py-3">
                      {!dateRangeValid ? (
                        <span className="text-xs font-medium text-amber-700">Invalid Dates</span>
                      ) : available ? (
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Available
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-red-600">
                          <XCircle className="h-3.5 w-3.5" />
                          Booked / Conflict
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3 text-right">
                      <button
                        type="button"
                        disabled={!dateRangeValid}
                        onClick={() => setBookingRoomNum(room.roomNumber)}
                        className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                          available
                            ? 'bg-blue-600 text-white hover:bg-blue-700'
                            : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {available ? 'Book Room' : 'Test Conflict'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Two-Column: Add Room + Booking Ledger */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Add Room Form */}
        <form
          onSubmit={handleAddRoom}
          className="lg:col-span-4 rounded-xl border border-slate-200 bg-white p-5 space-y-4"
        >
          <div className="flex items-center gap-2">
            <Plus className="h-4 w-4 text-blue-600" />
            <h3 className="text-sm font-semibold text-slate-900">Register New Room</h3>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Room Subclass</label>
              <select
                value={newRoomKind}
                onChange={(e) => setNewRoomKind(e.target.value as RoomKind)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
              >
                <option value="Single">SingleRoom</option>
                <option value="Double">DoubleRoom</option>
                <option value="Suite">SuiteRoom</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Room Number</label>
              <input
                type="number"
                value={newRoomNumber}
                onChange={(e) => setNewRoomNumber(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs text-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Nightly Rate ($)</label>
              <input
                type="number"
                step="0.01"
                value={newRoomPrice}
                onChange={(e) => setNewRoomPrice(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs text-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Floor (1-100)</label>
              <input
                type="number"
                value={newRoomFloor}
                onChange={(e) => setNewRoomFloor(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs text-slate-900"
              />
            </div>
          </div>

          {newRoomKind === 'Single' && (
            <div className="space-y-2 pt-1">
              <label className="flex items-center gap-2 text-xs text-slate-700">
                <input
                  type="checkbox"
                  checked={optionFlag1}
                  onChange={(e) => setOptionFlag1(e.target.checked)}
                />
                Includes ergonomic work desk
              </label>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Bed Size</label>
                <input
                  type="text"
                  value={bedSize}
                  onChange={(e) => setBedSize(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900"
                />
              </div>
            </div>
          )}

          {newRoomKind === 'Double' && (
            <div className="space-y-2 pt-1">
              <label className="flex items-center gap-2 text-xs text-slate-700">
                <input
                  type="checkbox"
                  checked={optionFlag1}
                  onChange={(e) => setOptionFlag1(e.target.checked)}
                />
                Extra rollaway bed (+$25/night)
              </label>
              <label className="flex items-center gap-2 text-xs text-slate-700">
                <input
                  type="checkbox"
                  checked={optionFlag2}
                  onChange={(e) => setOptionFlag2(e.target.checked)}
                />
                Private balcony
              </label>
            </div>
          )}

          {newRoomKind === 'Suite' && (
            <div className="space-y-2 pt-1">
              <label className="flex items-center gap-2 text-xs text-slate-700">
                <input
                  type="checkbox"
                  checked={optionFlag1}
                  onChange={(e) => setOptionFlag1(e.target.checked)}
                />
                Hydro-spa jacuzzi
              </label>
              <label className="flex items-center gap-2 text-xs text-slate-700">
                <input
                  type="checkbox"
                  checked={optionFlag2}
                  onChange={(e) => setOptionFlag2(e.target.checked)}
                />
                Executive club lounge access
              </label>
            </div>
          )}

          <button
            type="submit"
            className="w-full rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 transition-colors"
          >
            Add Room to Hotel
          </button>
        </form>

        {/* Bookings Table */}
        <div className="lg:col-span-8 rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="border-b border-slate-200 px-5 py-4">
            <h3 className="text-sm font-semibold text-slate-900">Bookings & Billing Ledger</h3>
            <p className="text-xs text-slate-500">
              Manage cancellations, check-outs, incidentals, and formatted <span className="font-mono">Billable</span> receipts.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 font-medium text-slate-600">
                <tr>
                  <th className="px-4 py-3">Booking</th>
                  <th className="px-4 py-3">Guest</th>
                  <th className="px-4 py-3">Stay Dates</th>
                  <th className="px-4 py-3 text-right">Total (Incl. 12% VAT)</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {bookings.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-8 text-center text-slate-500">
                      No bookings yet. Select an available room above to create a reservation.
                    </td>
                  </tr>
                ) : (
                  bookings.map((b) => (
                    <tr key={b.bookingId} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-mono font-medium text-slate-900">
                        <div>{b.bookingId}</div>
                        <div className="text-[11px] text-slate-500">
                          Room #{b.reservation.room.roomNumber} · {b.reservation.room.getRoomType()}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-slate-900">{b.reservation.guest.fullName}</div>
                        <div className="text-slate-500">{b.reservation.guest.email}</div>
                      </td>
                      <td className="px-4 py-3 font-mono text-slate-700 tabular-nums">
                        <div>{b.reservation.checkInDate} → {b.reservation.checkOutDate}</div>
                        <div className="text-[11px] text-slate-500">{b.reservation.getNights()} nights</div>
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-semibold text-slate-900 tabular-nums">
                        ${b.calculateTotalBill().toFixed(2)}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`font-medium ${
                            b.reservation.status === 'CONFIRMED'
                              ? 'text-blue-700'
                              : b.reservation.status === 'CHECKED_OUT'
                                ? 'text-emerald-700'
                                : 'text-red-600'
                          }`}
                        >
                          {b.reservation.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setDisplayedInvoice(b.generateFormattedBill())}
                            className="inline-flex items-center gap-1 rounded border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                          >
                            <Receipt className="h-3 w-3" />
                            Bill
                          </button>
                          {b.reservation.status === 'CONFIRMED' && (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  setCheckoutTarget(b);
                                  setPendingExtras({});
                                }}
                                className="rounded bg-emerald-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-emerald-700 whitespace-nowrap"
                              >
                                Check-Out
                              </button>
                              <button
                                type="button"
                                onClick={() => handleCancelBooking(b.bookingId)}
                                className="rounded border border-red-200 bg-white px-2.5 py-1 text-xs font-medium text-red-600 hover:bg-red-50 whitespace-nowrap"
                              >
                                Cancel
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Book Room Modal */}
      {bookingRoomNum !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form
            onSubmit={handleConfirmBooking}
            className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-slate-900">
                Book Room #{bookingRoomNum}
              </h3>
              <button
                type="button"
                onClick={() => setBookingRoomNum(null)}
                className="text-xs text-slate-500 hover:text-slate-900"
              >
                Close
              </button>
            </div>
            <p className="text-xs text-slate-600 font-mono">
              Stay: {checkIn} to {checkOut} ({nightsPreview} nights)
            </p>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Guest Full Name</label>
                <input
                  required
                  type="text"
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  placeholder="Aria Montgomery"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Email Address</label>
                <input
                  required
                  type="text"
                  value={guestEmail}
                  onChange={(e) => setGuestEmail(e.target.value)}
                  placeholder="aria@example.com"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Phone</label>
                  <input
                    required
                    type="text"
                    value={guestPhone}
                    onChange={(e) => setGuestPhone(e.target.value)}
                    placeholder="+1-555-0199"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Passport / Gov ID</label>
                  <input
                    required
                    type="text"
                    value={guestGovId}
                    onChange={(e) => setGuestGovId(e.target.value)}
                    placeholder="P842190"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setBookingRoomNum(null)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700"
              >
                Confirm Reservation
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Check-Out Modal */}
      {checkoutTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-slate-900">
                Check-Out {checkoutTarget.bookingId}
              </h3>
              <button
                type="button"
                onClick={() => setCheckoutTarget(null)}
                className="text-xs text-slate-500 hover:text-slate-900"
              >
                Close
              </button>
            </div>
            <p className="text-xs text-slate-600">
              Guest: <span className="font-medium text-slate-900">{checkoutTarget.reservation.guest.fullName}</span> · Room #{checkoutTarget.reservation.room.roomNumber}
            </p>

            <div className="space-y-2 border-t border-slate-100 pt-3">
              <div className="text-xs font-medium text-slate-700">Attach Extra Charges (Optional)</div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={extraDesc}
                  onChange={(e) => setExtraDesc(e.target.value)}
                  placeholder="Description"
                  className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                />
                <input
                  type="number"
                  step="0.01"
                  value={extraAmount}
                  onChange={(e) => setExtraAmount(e.target.value)}
                  placeholder="Amount"
                  className="w-24 rounded-lg border border-slate-300 px-2.5 py-1.5 font-mono text-xs"
                />
                <button
                  type="button"
                  onClick={handleAddPendingExtra}
                  className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
                >
                  Add
                </button>
              </div>
              {Object.keys(pendingExtras).length > 0 && (
                <ul className="mt-2 space-y-1 text-xs text-slate-600 font-mono">
                  {Object.entries(pendingExtras).map(([k, v]) => (
                    <li key={k} className="flex justify-between">
                      <span>+ {k}</span>
                      <span>${v.toFixed(2)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCheckoutTarget(null)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-slate-700"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleFinalizeCheckout}
                className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-medium text-white hover:bg-emerald-700"
              >
                Settle & Print Bill
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Invoice Viewer Modal */}
      {displayedInvoice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-xl rounded-xl border border-slate-200 bg-white p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-slate-900">Billable Invoice Receipt</h3>
              <button
                type="button"
                onClick={() => setDisplayedInvoice(null)}
                className="rounded-md bg-slate-900 px-3 py-1.5 text-xs font-medium text-white"
              >
                Done
              </button>
            </div>
            <pre className="overflow-x-auto rounded-lg border border-slate-200 bg-slate-50 p-4 font-mono text-xs leading-relaxed text-slate-900">
              {displayedInvoice}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
};
