'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  Loader2,
  Lock,
  LogIn,
  Shield,
  UserPlus,
} from 'lucide-react';
import { useAuth } from '@/components/auth/AuthProvider';
import { PdmcEmblem } from '@/components/ui/emblems';
import { SEED_DISTRICTS } from '@/lib/nc-data';
import { UserRole } from '@/lib/types';

export default function LoginPage() {
  const router = useRouter();
  const { signIn, signUp } = useAuth();

  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState<UserRole>('district_officer');
  const [districtId, setDistrictId] = useState('');
  const [badgeNumber, setBadgeNumber] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setSubmitting(true);

    if (mode === 'signin') {
      const res = await signIn(email.trim(), password);
      setSubmitting(false);
      if (res.error) {
        setError(res.error);
        return;
      }
      router.push('/');
      return;
    }

    const res = await signUp({
      email: email.trim(),
      password,
      full_name: fullName.trim(),
      role,
      district_id: districtId || undefined,
      badge_number: badgeNumber.trim() || undefined,
    });
    setSubmitting(false);

    if (res.error) {
      setError(res.error);
      return;
    }

    if (res.needsConfirmation) {
      setNotice(
        'Officer account created. Please check your email to confirm your address before signing in.'
      );
      setMode('signin');
    } else {
      router.push('/');
    }
  };

  return (
    <div className="min-h-[75vh] flex items-center justify-center py-6">
      <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-[#0F172A] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-6 py-5 border-b border-slate-800 bg-gradient-to-r from-[#0F172A] via-[#1E3A8A]/40 to-[#0F172A] flex items-center gap-3.5">
          <PdmcEmblem className="w-11 h-11 shrink-0" />
          <div>
            <p className="text-[11px] font-bold uppercase tracking-widest text-blue-400">
              Northern Cape CoGHSTA PDMC
            </p>
            <h1 className="text-base font-bold text-white">
              JOC Officer Authentication
            </h1>
          </div>
        </div>

        {/* Mode Tabs */}
        <div className="grid grid-cols-2 border-b border-slate-800 bg-slate-900/60">
          <button
            type="button"
            onClick={() => {
              setMode('signin');
              setError(null);
            }}
            className={`flex items-center justify-center gap-2 py-3 text-xs font-bold border-b-2 transition-colors ${
              mode === 'signin'
                ? 'border-blue-500 text-white bg-slate-900'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <LogIn className="w-3.5 h-3.5" />
            Officer Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('signup');
              setError(null);
            }}
            className={`flex items-center justify-center gap-2 py-3 text-xs font-bold border-b-2 transition-colors ${
              mode === 'signup'
                ? 'border-amber-500 text-white bg-slate-900'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <UserPlus className="w-3.5 h-3.5" />
            Register Officer
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="flex items-start gap-2 rounded-lg border border-red-500/40 bg-red-500/15 p-3 text-xs text-red-300">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {notice && (
            <div className="flex items-start gap-2 rounded-lg border border-emerald-500/40 bg-emerald-500/15 p-3 text-xs text-emerald-300">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{notice}</span>
            </div>
          )}

          {mode === 'signup' && (
            <>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-300">
                  Full Name &amp; Rank
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Dir. M. Kgosi"
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-blue-500 outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-300">
                    PDMC Role
                  </label>
                  <div className="relative">
                    <select
                      value={role}
                      onChange={(e) => setRole(e.target.value as UserRole)}
                      className="w-full appearance-none bg-slate-900 border border-slate-700 rounded-lg px-3 py-2.5 text-xs text-white focus:border-blue-500 outline-none pr-7"
                    >
                      <option value="provincial_admin">Provincial Admin</option>
                      <option value="district_officer">District Officer</option>
                      <option value="field_responder">Field Responder</option>
                    </select>
                    <ChevronDown className="absolute right-2 top-3 w-3.5 h-3.5 text-slate-400 pointer-events-none" />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-300">
                    Badge / Persal No.
                  </label>
                  <input
                    type="text"
                    value={badgeNumber}
                    onChange={(e) => setBadgeNumber(e.target.value)}
                    placeholder="NC-PDMC-104"
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2.5 text-xs font-mono text-white placeholder:text-slate-500 focus:border-blue-500 outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-300">
                  Assigned District Centre
                </label>
                <div className="relative">
                  <select
                    value={districtId}
                    onChange={(e) => setDistrictId(e.target.value)}
                    className="w-full appearance-none bg-slate-900 border border-slate-700 rounded-lg px-3 py-2.5 text-sm text-white focus:border-blue-500 outline-none pr-8"
                  >
                    <option value="">Provincial HQ (Kimberley)</option>
                    {SEED_DISTRICTS.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name} ({d.code})
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="absolute right-2.5 top-3 w-4 h-4 text-slate-400 pointer-events-none" />
                </div>
              </div>
            </>
          )}

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-300">
              Official Email Address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="officer@coghsta.nc.gov.za"
              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-blue-500 outline-none"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-300">
              Password
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-blue-500 outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#1E3A8A] hover:bg-blue-700 disabled:opacity-60 text-white text-sm font-bold shadow-lg transition-colors"
          >
            {submitting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Lock className="w-4 h-4" />
            )}
            {mode === 'signin' ? 'Sign In to JOC Command' : 'Create Officer Account'}
          </button>

          <p className="text-[11px] text-slate-400 text-center flex items-center justify-center gap-1.5 pt-1">
            <Shield className="w-3.5 h-3.5 text-blue-400" />
            Protected by Supabase Auth &amp; DMA 57/2002 Role-Based RLS
          </p>
        </form>
      </div>
    </div>
  );
}
