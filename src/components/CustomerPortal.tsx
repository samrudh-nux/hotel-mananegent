import React, { useEffect, useState } from 'react';
import { Bell, CheckCircle2, KeyRound, Settings, ShieldAlert, Star, User } from 'lucide-react';
import { BookingRecord, BookingStatus, UserProfile } from '../types/hms';
import { formatINR } from '../utils/currency';

interface CustomerPortalProps {
  token: string;
  user: UserProfile;
  onUserUpdated: (user: UserProfile) => void;
  onAccountRemoved: () => void;
  initialSection?: 'bookings' | 'profile' | 'settings';
}

export const CustomerPortal: React.FC<CustomerPortalProps> = ({
  token,
  user,
  onUserUpdated,
  onAccountRemoved,
  initialSection = 'bookings',
}) => {
  const [section, setSection] = useState<'bookings' | 'profile' | 'settings'>(initialSection);
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [statusFilter, setStatusFilter] = useState<'ALL' | BookingStatus>('ALL');
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  // Review state
  const [reviewBooking, setReviewBooking] = useState<BookingRecord | null>(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');

  // Profile form state
  const [fullName, setFullName] = useState(user.fullName);
  const [phone, setPhone] = useState(user.phone);
  const [address, setAddress] = useState(user.address);
  const [profilePhoto, setProfilePhoto] = useState(user.profilePhoto);

  // Password form state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');

  // Preferences
  const [notifyEmail, setNotifyEmail] = useState(user.preferences.notifyEmail);
  const [notifyPromo, setNotifyPromo] = useState(user.preferences.notifyPromo);
  const [profilePublic, setProfilePublic] = useState(user.preferences.profilePublic);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    setSection(initialSection);
  }, [initialSection]);

  useEffect(() => {
    setFullName(user.fullName);
    setPhone(user.phone);
    setAddress(user.address);
    setProfilePhoto(user.profilePhoto);
    setNotifyEmail(user.preferences.notifyEmail);
    setNotifyPromo(user.preferences.notifyPromo);
    setProfilePublic(user.preferences.profilePublic);
  }, [user]);

  const fetchMyBookings = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/bookings/me', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (res.ok) setBookings(data.bookings ?? []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMyBookings();
  }, [token]);

  const filteredBookings =
    statusFilter === 'ALL' ? bookings : bookings.filter((b) => b.status === statusFilter);

  const handleCancelBooking = async (bookingId: string) => {
    setMessage(null);
    try {
      const res = await fetch(`/api/bookings/${bookingId}/cancel`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not cancel booking.');
      setMessage({ kind: 'ok', text: `Booking ${bookingId} cancelled and payment marked REFUNDED.` });
      fetchMyBookings();
    } catch (err) {
      setMessage({ kind: 'err', text: err instanceof Error ? err.message : 'Cancellation failed.' });
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewBooking) return;
    setMessage(null);
    try {
      const res = await fetch(`/api/hotels/${reviewBooking.hotelId}/reviews`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ rating: reviewRating, comment: reviewComment }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not post review.');
      setMessage({ kind: 'ok', text: `Review published for ${reviewBooking.hotelName}.` });
      setReviewBooking(null);
      setReviewComment('');
    } catch (err) {
      setMessage({ kind: 'err', text: err instanceof Error ? err.message : 'Review failed.' });
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    try {
      const res = await fetch('/api/users/me', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ fullName, phone, address, profilePhoto }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Profile update failed.');
      onUserUpdated(data.user);
      setMessage({ kind: 'ok', text: 'Profile details updated.' });
    } catch (err) {
      setMessage({ kind: 'err', text: err instanceof Error ? err.message : 'Update failed.' });
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    try {
      const res = await fetch('/api/users/me/password', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Password change failed.');
      setCurrentPassword('');
      setNewPassword('');
      setMessage({ kind: 'ok', text: 'Password changed successfully.' });
    } catch (err) {
      setMessage({ kind: 'err', text: err instanceof Error ? err.message : 'Password change failed.' });
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    try {
      const res = await fetch('/api/users/me/settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ notifyEmail, notifyPromo, profilePublic }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save preferences.');
      onUserUpdated(data.user);
      setMessage({ kind: 'ok', text: 'Account preferences saved.' });
    } catch (err) {
      setMessage({ kind: 'err', text: err instanceof Error ? err.message : 'Failed to save.' });
    }
  };

  const handleDeactivate = async () => {
    const res = await fetch('/api/users/me/deactivate', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) onAccountRemoved();
  };

  const handleDelete = async () => {
    const res = await fetch('/api/users/me', {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) onAccountRemoved();
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E5E0D8] pb-5">
        <div>
          <p className="text-xs font-medium text-[#B48A3E]">Guest Portal</p>
          <h2 className="mt-1 font-display text-3xl font-semibold text-slate-900">
            Welcome back, {user.fullName}
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            {user.email} · {user.role}
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-lg bg-[#EFECE5] p-1 text-xs">
          <button
            type="button"
            onClick={() => setSection('bookings')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 font-medium transition-colors whitespace-nowrap shrink-0 ${
              section === 'bookings' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            Check Booking Status
          </button>
          <button
            type="button"
            onClick={() => setSection('profile')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 font-medium transition-colors whitespace-nowrap shrink-0 ${
              section === 'profile' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            <User className="h-3.5 w-3.5" />
            Profile Options
          </button>
          <button
            type="button"
            onClick={() => setSection('settings')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 font-medium transition-colors whitespace-nowrap shrink-0 ${
              section === 'settings' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            <Settings className="h-3.5 w-3.5" />
            Settings
          </button>
        </div>
      </div>

      {message && (
        <div
          className={`flex items-center justify-between rounded-lg border px-4 py-3 text-sm ${
            message.kind === 'ok'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
              : 'border-red-200 bg-red-50 text-red-900'
          }`}
        >
          <span>{message.text}</span>
          <button type="button" onClick={() => setMessage(null)} className="text-xs underline">
            Dismiss
          </button>
        </div>
      )}

      {section === 'bookings' && (
        <div className="rounded-xl border border-[#E5E0D8] bg-white overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 px-6 py-4">
            <h3 className="text-base font-semibold text-slate-900">Your Reservations</h3>
            <div className="flex items-center gap-1 rounded-lg bg-[#F7F5F0] p-1 text-xs">
              {(['ALL', 'CONFIRMED', 'CHECKED_OUT', 'CANCELLED'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setStatusFilter(tab)}
                  className={`rounded-md px-3 py-1 font-medium transition-colors whitespace-nowrap ${
                    statusFilter === tab ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                  }`}
                >
                  {tab === 'ALL' ? 'All Bookings' : tab}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 font-medium text-slate-600">
                <tr>
                  <th className="px-6 py-3.5">Booking ID</th>
                  <th className="px-4 py-3.5">Hotel & Room</th>
                  <th className="px-4 py-3.5">Stay Dates</th>
                  <th className="px-4 py-3.5 text-right">Total Amount</th>
                  <th className="px-4 py-3.5">Payment</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-6 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan={7} className="px-6 py-8 text-center text-slate-500">
                      Loading your reservations...
                    </td>
                  </tr>
                ) : filteredBookings.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-6 py-10 text-center text-slate-500">
                      No reservations found in this filter.
                    </td>
                  </tr>
                ) : (
                  filteredBookings.map((b) => (
                    <tr key={b.bookingId} className="hover:bg-slate-50/70">
                      <td className="px-6 py-3.5 font-mono font-semibold text-slate-900">
                        {b.bookingId}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="font-medium text-slate-900">{b.hotelName}</div>
                        <div className="text-slate-500">
                          {b.roomType} Room #{b.roomNumber} · {b.nights} nights
                        </div>
                      </td>
                      <td className="px-4 py-3.5 font-mono text-slate-700 tabular-nums">
                        {b.checkInDate} → {b.checkOutDate}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono font-semibold text-slate-900 tabular-nums">
                        {formatINR(b.totalPrice, true)}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="font-medium text-slate-800">{b.payment.paymentStatus}</div>
                        <div className="text-[11px] text-slate-500">{b.payment.paymentMethod}</div>
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`font-medium ${
                            b.status === 'CONFIRMED'
                              ? 'text-emerald-700'
                              : b.status === 'CHECKED_OUT'
                                ? 'text-slate-700'
                                : 'text-red-600'
                          }`}
                        >
                          {b.status}
                        </span>
                      </td>
                      <td className="px-6 py-3.5 text-right space-x-2 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setReviewBooking(b)}
                          className="inline-flex items-center gap-1 rounded border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          <Star className="h-3 w-3 text-[#B48A3E]" />
                          Review
                        </button>
                        {b.status === 'CONFIRMED' && (
                          <button
                            type="button"
                            onClick={() => handleCancelBooking(b.bookingId)}
                            className="rounded border border-red-200 bg-white px-2.5 py-1 text-xs font-medium text-red-600 hover:bg-red-50"
                          >
                            Cancel
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {section === 'profile' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleSaveProfile}
            className="lg:col-span-7 rounded-xl border border-[#E5E0D8] bg-white p-6 space-y-4"
          >
            <div className="flex items-center gap-4 border-b border-slate-100 pb-4">
              {profilePhoto ? (
                <img
                  src={profilePhoto}
                  alt={fullName}
                  referrerPolicy="no-referrer"
                  className="h-14 w-14 rounded-full object-cover border border-slate-200"
                />
              ) : (
                <div className="h-14 w-14 rounded-full bg-[#0F172A] text-white flex items-center justify-center font-display text-xl font-semibold">
                  {fullName.slice(0, 1).toUpperCase()}
                </div>
              )}
              <div>
                <h3 className="text-base font-semibold text-slate-900">Personal Details</h3>
                <p className="text-xs text-slate-500">Email: {user.email}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Full Name</label>
                <input
                  required
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Phone Number</label>
                <input
                  required
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Mailing Address</label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Profile Photo URL (https:// or /src/assets/...)
              </label>
              <input
                type="text"
                value={profilePhoto}
                onChange={(e) => setProfilePhoto(e.target.value)}
                placeholder="https://..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <button
              type="submit"
              className="rounded-lg bg-[#0F172A] px-5 py-2.5 text-xs font-medium text-white hover:bg-slate-800 transition-colors"
            >
              Save Profile Changes
            </button>
          </form>

          <form
            onSubmit={handleChangePassword}
            className="lg:col-span-5 rounded-xl border border-[#E5E0D8] bg-white p-6 space-y-4"
          >
            <div className="flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-[#B48A3E]" />
              <h3 className="text-base font-semibold text-slate-900">Change Password</h3>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Current Password</label>
              <input
                required
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">New Password (min 8 chars)</label>
              <input
                required
                minLength={8}
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <button
              type="submit"
              className="w-full rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-xs font-medium text-slate-900 hover:bg-slate-50 transition-colors"
            >
              Update Password
            </button>
          </form>
        </div>
      )}

      {section === 'settings' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleSaveSettings}
            className="lg:col-span-7 rounded-xl border border-[#E5E0D8] bg-white p-6 space-y-4"
          >
            <div className="flex items-center gap-2">
              <Bell className="h-4 w-4 text-[#B48A3E]" />
              <h3 className="text-base font-semibold text-slate-900">Notifications & Privacy</h3>
            </div>
            <label className="flex items-start gap-3 rounded-lg border border-slate-200 p-3.5 cursor-pointer">
              <input
                type="checkbox"
                checked={notifyEmail}
                onChange={(e) => setNotifyEmail(e.target.checked)}
                className="mt-0.5"
              />
              <div>
                <div className="text-sm font-medium text-slate-900">Reservation & Check-In Alerts</div>
                <div className="text-xs text-slate-500">Receive booking confirmations, receipts, and check-out summaries by email.</div>
              </div>
            </label>
            <label className="flex items-start gap-3 rounded-lg border border-slate-200 p-3.5 cursor-pointer">
              <input
                type="checkbox"
                checked={notifyPromo}
                onChange={(e) => setNotifyPromo(e.target.checked)}
                className="mt-0.5"
              />
              <div>
                <div className="text-sm font-medium text-slate-900">Seasonal Suite Offers</div>
                <div className="text-xs text-slate-500">Private seasonal rates and dining invitations from Aurelia properties.</div>
              </div>
            </label>
            <label className="flex items-start gap-3 rounded-lg border border-slate-200 p-3.5 cursor-pointer">
              <input
                type="checkbox"
                checked={profilePublic}
                onChange={(e) => setProfilePublic(e.target.checked)}
                className="mt-0.5"
              />
              <div>
                <div className="text-sm font-medium text-slate-900">Public Review Attribution</div>
                <div className="text-xs text-slate-500">Show your full name on published property reviews instead of initials.</div>
              </div>
            </label>
            <button
              type="submit"
              className="rounded-lg bg-[#0F172A] px-5 py-2.5 text-xs font-medium text-white hover:bg-slate-800 transition-colors"
            >
              Save Preferences
            </button>
          </form>

          <div className="lg:col-span-5 rounded-xl border border-red-200 bg-white p-6 space-y-4">
            <div className="flex items-center gap-2 text-red-700">
              <ShieldAlert className="h-4 w-4" />
              <h3 className="text-base font-semibold">Account Status & Deletion</h3>
            </div>
            <p className="text-xs leading-relaxed text-slate-600">
              Deactivating disables sign-in while preserving your booking archive. Permanent deletion removes your user record immediately.
            </p>
            <div className="space-y-2.5 pt-2">
              <button
                type="button"
                onClick={handleDeactivate}
                className="w-full rounded-lg border border-amber-300 bg-amber-50 px-4 py-2 text-xs font-medium text-amber-900 hover:bg-amber-100 transition-colors"
              >
                Deactivate Account
              </button>
              {!confirmDelete ? (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="w-full rounded-lg border border-red-200 bg-white px-4 py-2 text-xs font-medium text-red-600 hover:bg-red-50 transition-colors"
                >
                  Delete Account Permanently
                </button>
              ) : (
                <div className="rounded-lg border border-red-300 bg-red-50 p-3 space-y-2">
                  <div className="text-xs font-medium text-red-900">Confirm permanent deletion?</div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={handleDelete}
                      className="flex-1 rounded bg-red-600 px-3 py-1.5 text-xs font-medium text-white"
                    >
                      Yes, Delete
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      className="flex-1 rounded border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Review Modal */}
      {reviewBooking && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <form
            onSubmit={handleSubmitReview}
            className="w-full max-w-md rounded-xl border border-[#E5E0D8] bg-white p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-slate-900">Review {reviewBooking.hotelName}</h3>
              <button type="button" onClick={() => setReviewBooking(null)} className="text-xs text-slate-500">
                Close
              </button>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Rating (1–5)</label>
              <select
                value={reviewRating}
                onChange={(e) => setReviewRating(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                {[5, 4, 3, 2, 1].map((n) => (
                  <option key={n} value={n}>
                    {n} Stars
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Your Review</label>
              <textarea
                required
                rows={3}
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                placeholder="Share details of your room, hospitality, and stay..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <button
              type="submit"
              className="w-full rounded-lg bg-[#0F172A] px-4 py-2.5 text-xs font-medium text-white"
            >
              Publish Review
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
