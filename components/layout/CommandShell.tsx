'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Activity,
  BellRing,
  ClipboardCheck,
  FileSpreadsheet,
  LogIn,
  LogOut,
  Menu,
  Package,
  ShieldAlert,
  UserCheck,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { BoraineTechEmblem, PdmcEmblem } from '@/components/ui/emblems';
import { isDemoMode } from '@/lib/supabase';
import { useAuth } from '@/components/auth/AuthProvider';

const NAV_ITEMS = [
  { href: '/', label: 'Provincial Command', icon: Activity, short: 'JOC' },
  { href: '/field-reporter', label: 'Field Assessment PWA', icon: ClipboardCheck, short: 'Field' },
  { href: '/alerts', label: '24h Early Warning', icon: BellRing, short: 'Alerts' },
  { href: '/resources', label: 'Relief & Fleet Stock', icon: Package, short: 'Logistics' },
  { href: '/ledger', label: 'NDMC Loss Ledger', icon: FileSpreadsheet, short: 'Ledger' },
];

export function CommandShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { profile, loading, signOut } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isOnline, setIsOnline] = useState(true);

  useEffect(() => {
    setIsOnline(typeof navigator !== 'undefined' ? navigator.onLine : true);
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => undefined);
    }

    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-[#070D19] text-slate-100">
      {/* Top Government Command Header */}
      <header className="no-print sticky top-0 z-40 border-b border-slate-800 bg-[#0F172A]/95 backdrop-blur">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <PdmcEmblem className="w-9 h-9 shrink-0" />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold tracking-widest uppercase text-blue-400">
                  Northern Cape CoGHSTA
                </span>
                <span className="hidden sm:inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold bg-blue-950 text-blue-300 border border-blue-800">
                  DMA 57/2002
                </span>
              </div>
              <h1 className="text-sm sm:text-base font-bold text-white truncate">
                Provincial Disaster Management Centre (PDMC)
              </h1>
            </div>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden xl:flex items-center gap-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold transition-colors ${
                    active
                      ? 'bg-[#1E3A8A] text-white border border-blue-500/50 shadow-sm'
                      : 'text-slate-300 hover:text-white hover:bg-slate-800/80'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Status Badges & Mobile Trigger */}
          <div className="flex items-center gap-2 shrink-0">
            {isDemoMode && (
              <span
                title="Running with seeded Northern Cape PDMC data (no Supabase env configured)"
                className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-amber-500/15 text-amber-300 border border-amber-500/30"
              >
                <ShieldAlert className="w-3.5 h-3.5" />
                Demo Mode
              </span>
            )}
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border ${
                isOnline
                  ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                  : 'bg-red-500/20 text-red-300 border-red-500/40'
              }`}
            >
              {isOnline ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">{isOnline ? 'Online' : 'Offline PWA'}</span>
            </span>

            {!loading &&
              (profile ? (
                <div className="hidden sm:flex items-center gap-2 pl-1 border-l border-slate-800">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 text-[11px] font-semibold text-slate-200">
                    <UserCheck className="w-3.5 h-3.5 text-blue-400" />
                    <span className="max-w-[110px] truncate">{profile.full_name}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => signOut()}
                    title="Sign Out"
                    className="p-1.5 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <Link
                  href="/login"
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#1E3A8A] hover:bg-blue-700 text-white text-[11px] font-semibold border border-blue-500/40"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Officer Sign In</span>
                </Link>
              ))}

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="xl:hidden p-2 rounded-lg border border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700"
              aria-label="Toggle navigation"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile / Tablet Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="xl:hidden border-t border-slate-800 bg-[#0F172A] px-4 py-3 grid grid-cols-1 sm:grid-cols-2 gap-2">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-semibold ${
                    active
                      ? 'bg-[#1E3A8A] text-white border border-blue-500/50'
                      : 'text-slate-300 bg-slate-900/70 hover:bg-slate-800'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
            {!loading &&
              (profile ? (
                <button
                  type="button"
                  onClick={() => {
                    signOut();
                    setMobileMenuOpen(false);
                  }}
                  className="flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-semibold text-red-300 bg-slate-900/70 hover:bg-slate-800"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Sign Out ({profile.full_name})</span>
                </button>
              ) : (
                <Link
                  href="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-semibold text-blue-300 bg-slate-900/70 hover:bg-slate-800"
                >
                  <LogIn className="w-4 h-4" />
                  <span>Officer Sign In</span>
                </Link>
              ))}
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-[1600px] w-full mx-auto px-4 sm:px-6 py-5">{children}</main>

      {/* Official Footer Attribution */}
      <footer className="no-print border-t border-slate-800/80 bg-[#0F172A] py-4 px-4 sm:px-6 mt-auto">
        <div className="max-w-[1600px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-400">
          <div className="flex items-center gap-2">
            <BoraineTechEmblem className="w-5 h-5 shrink-0" />
            <span className="font-medium text-slate-300">
              Northern Cape CoGHSTA PDMC — Developed by Boraine Tech (Pty) Ltd (Kimberley)
            </span>
          </div>
          <div className="flex items-center gap-3 font-mono text-[11px] text-slate-500">
            <span>NDMF &amp; DMA 57 of 2002 Compliant</span>
            <span>•</span>
            <span>24/7 Provincial JOC: 0800 204 911</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
