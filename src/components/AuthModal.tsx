import React, { useEffect, useState } from 'react';
import { Lock, ShieldCheck, UserPlus } from 'lucide-react';
import { UserProfile } from '../types/hms';

interface AuthModalProps {
  onSuccess: (token: string, user: UserProfile) => void;
  onClose: () => void;
  initialMode?: 'login' | 'register' | 'claim-admin';
}

export const AuthModal: React.FC<AuthModalProps> = ({
  onSuccess,
  onClose,
  initialMode = 'login',
}) => {
  const [mode, setMode] = useState<'login' | 'register' | 'claim-admin'>(initialMode);
  const [adminConfigured, setAdminConfigured] = useState(true);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch('/api/auth/status')
      .then((r) => r.json())
      .then((d) => setAdminConfigured(Boolean(d.adminConfigured)))
      .catch(() => setAdminConfigured(true));
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const endpoint =
        mode === 'login'
          ? '/api/auth/login'
          : mode === 'register'
            ? '/api/auth/register'
            : '/api/auth/claim-admin';

      const payload =
        mode === 'login'
          ? { email, password }
          : mode === 'register'
            ? { fullName, email, password, phone, address }
            : { fullName, email, password, phone };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Authentication failed.');
      }
      onSuccess(data.token, data.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Request failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
      <div className="w-full max-w-md rounded-2xl border border-[#E5E0D8] bg-white p-7 shadow-2xl space-y-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#B48A3E]">Aurelia Grand Account</p>
            <h2 className="mt-1 font-display text-2xl font-semibold text-slate-900">
              {mode === 'login'
                ? 'Sign In to Your Stay'
                : mode === 'register'
                  ? 'Create Guest Account'
                  : 'First-Run Admin Setup'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-xs font-medium text-slate-500 hover:text-slate-900"
          >
            Close
          </button>
        </div>

        {/* Mode Switcher */}
        <div className="flex items-center gap-1 rounded-lg bg-[#F7F5F0] p-1 text-xs">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError(null);
            }}
            className={`flex-1 rounded-md py-1.5 font-medium transition-colors ${
              mode === 'login' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError(null);
            }}
            className={`flex-1 rounded-md py-1.5 font-medium transition-colors ${
              mode === 'register' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            Register
          </button>
        </div>

        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {mode !== 'login' && (
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Full Name</label>
              <input
                required
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Aarav Mehta"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Email Address</label>
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.in"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Password {mode !== 'login' && '(min 8 characters)'}
            </label>
            <input
              required
              type="password"
              minLength={mode === 'login' ? 1 : 8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
            />
          </div>

          {mode !== 'login' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Phone</label>
                <input
                  required
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91-98201-44510"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                />
              </div>
              {mode === 'register' && (
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Address</label>
                  <input
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="City, Country"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                  />
                </div>
              )}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#0F172A] px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50 transition-colors"
          >
            {mode === 'login' ? (
              <Lock className="h-4 w-4" />
            ) : mode === 'register' ? (
              <UserPlus className="h-4 w-4" />
            ) : (
              <ShieldCheck className="h-4 w-4" />
            )}
            {loading
              ? 'Verifying...'
              : mode === 'login'
                ? 'Sign In'
                : mode === 'register'
                  ? 'Create Account'
                  : 'Create Administrator Account'}
          </button>
        </form>

        {mode === 'login' && (
          <div className="border-t border-slate-100 pt-4 space-y-2">
            <div className="text-[11px] font-medium text-slate-500">Quick Sample Sign-In</div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setEmail('aarav.mehta@example.in');
                  setPassword('GuestPass2026!');
                }}
                className="rounded-lg border border-slate-200 px-2.5 py-2 text-left text-xs hover:bg-slate-50 transition-colors"
              >
                <div className="font-medium text-slate-900">Guest Demo</div>
                <div className="font-mono text-[10px] text-slate-500 truncate">aarav.mehta@example.in</div>
              </button>
              <button
                type="button"
                onClick={() => {
                  setEmail('staff@aureliagrand.in');
                  setPassword('StaffDesk2026!');
                }}
                className="rounded-lg border border-slate-200 px-2.5 py-2 text-left text-xs hover:bg-slate-50 transition-colors"
              >
                <div className="font-medium text-slate-900">Staff Desk</div>
                <div className="font-mono text-[10px] text-slate-500 truncate">staff@aureliagrand.in</div>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
