'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BellRing,
  ChevronDown,
  Clock,
  MessageSquare,
  Phone,
  Radio,
  Send,
  CheckCircle2,
  Users,
  Globe,
} from 'lucide-react';
import {
  createEarlyWarning,
  fetchEarlyWarnings,
  fetchDistricts,
} from '@/lib/demo-store';
import { SEED_DISTRICTS, formatSAST } from '@/lib/nc-data';
import {
  District,
  EarlyWarning,
  HazardType,
  IncidentSeverity,
} from '@/lib/types';
import { useAuth } from '@/components/auth/AuthProvider';

const SEVERITY_COLORS: Record<IncidentSeverity, string> = {
  DISASTER_DECLARED: 'bg-red-500/20 text-red-300 border-red-500/40',
  SEVERE: 'bg-orange-500/20 text-orange-300 border-orange-500/40',
  MODERATE: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
  LOW: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
};

const CHANNEL_ICONS: Record<string, React.ReactNode> = {
  SMS: <Phone className="w-3 h-3" />,
  WhatsApp: <MessageSquare className="w-3 h-3" />,
  'Public Portal': <Globe className="w-3 h-3" />,
};

export default function AlertsPage() {
  const { canManageJoc } = useAuth();
  const [warnings, setWarnings] = useState<EarlyWarning[]>([]);
  const [districts, setDistricts] = useState<District[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [previewLang, setPreviewLang] = useState<'en' | 'af' | 'tn'>('en');
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  /* Form State */
  const [title, setTitle] = useState('');
  const [hazardType, setHazardType] = useState<HazardType>('FLOOD');
  const [severity, setSeverity] = useState<IncidentSeverity>('SEVERE');
  const [targetDistricts, setTargetDistricts] = useState<string[]>([]);
  const [channels, setChannels] = useState<string[]>(['SMS', 'WhatsApp', 'Public Portal']);
  const [messageBody, setMessageBody] = useState('');
  const [expiresHours, setExpiresHours] = useState<number>(24);

  useEffect(() => {
    fetchEarlyWarnings().then(setWarnings);
    fetchDistricts().then(setDistricts);
  }, []);

  const notify = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 4000);
  };

  const toggleDistrict = (name: string) => {
    setTargetDistricts((prev) =>
      prev.includes(name) ? prev.filter((d) => d !== name) : [...prev, name]
    );
  };

  const toggleChannel = (ch: string) => {
    setChannels((prev) =>
      prev.includes(ch) ? prev.filter((c) => c !== ch) : [...prev, ch]
    );
  };

  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (!title || !messageBody || targetDistricts.length === 0) return;
      const updated = await createEarlyWarning({
        title,
        hazard_type: hazardType,
        severity,
        target_districts: targetDistricts,
        channels: channels as EarlyWarning['channels'],
        message_body: messageBody,
        recipients_reached: Math.floor(5000 + Math.random() * 20000),
        wards_notified: Math.floor(4 + Math.random() * 16),
        issued_by: 'Provincial JOC — Kimberley',
        expires_at: new Date(Date.now() + expiresHours * 3600000).toISOString(),
      });
      setWarnings(updated);
      setShowForm(false);
      setTitle('');
      setMessageBody('');
      setTargetDistricts([]);
      notify('Early Warning issued & broadcasting to selected channels');
    },
    [title, messageBody, targetDistricts, hazardType, severity, channels, expiresHours]
  );

  const alertLocale = useMemo(() => {
    const body = messageBody || '[Alert message will appear here]';
    if (previewLang === 'af') {
      return {
        prefix: 'NK PDMC WAARSKUWING:',
        body,
        footer: 'Noodlyn: 0800 204 911',
      };
    }
    if (previewLang === 'tn') {
      return {
        prefix: 'NC PDMC TLHAGISO:',
        body,
        footer: 'Tshoganyetso: 0800 204 911',
      };
    }
    return {
      prefix: 'NC PDMC ALERT:',
      body,
      footer: 'Emergency: 0800 204 911',
    };
  }, [messageBody, previewLang]);

  const totalReached = warnings.reduce((sum, w) => sum + w.recipients_reached, 0);
  const totalWards = warnings.reduce((sum, w) => sum + w.wards_notified, 0);

  return (
    <div className="space-y-5">
      {toastMsg && (
        <div className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-lg bg-emerald-600 border border-emerald-400 text-white text-xs font-semibold shadow-xl flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" /> {toastMsg}
        </div>
      )}

      {/* Header & Metrics */}
      <section className="rounded-xl border border-slate-800 bg-[#0F172A] p-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-lg bg-red-500/15 border border-red-500/30">
              <BellRing className="w-5 h-5 text-red-400" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-white">
                24-Hour Early Warning & Multi-Channel Alert Center
              </h1>
              <p className="text-xs text-slate-400">
                NDMF Sec. 3.3 — Provincial Multi-Hazard Warning Dissemination
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="rounded-lg bg-slate-900 border border-slate-800 px-3.5 py-2">
              <span className="text-[11px] uppercase tracking-wider text-slate-400 block">
                Active Warnings
              </span>
              <span className="text-lg font-bold font-mono text-amber-300">{warnings.length}</span>
            </div>
            <div className="rounded-lg bg-slate-900 border border-slate-800 px-3.5 py-2">
              <span className="text-[11px] uppercase tracking-wider text-slate-400 flex items-center gap-1">
                <Users className="w-3 h-3" /> Recipients Reached
              </span>
              <span className="text-lg font-bold font-mono text-white">
                {totalReached.toLocaleString('en-ZA')}
              </span>
            </div>
            <div className="rounded-lg bg-slate-900 border border-slate-800 px-3.5 py-2">
              <span className="text-[11px] uppercase tracking-wider text-slate-400 block">
                Wards Notified
              </span>
              <span className="text-lg font-bold font-mono text-blue-300">{totalWards}</span>
            </div>
            {canManageJoc && (
              <button
                type="button"
                onClick={() => setShowForm(!showForm)}
                className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-bold"
              >
                {showForm ? 'Cancel' : '+ Issue New Warning'}
              </button>
            )}
          </div>
        </div>
      </section>

      {/* New Warning Form */}
      {canManageJoc && showForm && (
        <section className="grid grid-cols-1 xl:grid-cols-5 gap-5">
          <form
            onSubmit={handleSubmit}
            className="xl:col-span-3 rounded-xl border border-slate-800 bg-[#0F172A] p-5 space-y-4"
          >
            <h2 className="text-sm font-bold text-white uppercase tracking-wide flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-400" />
              Compose Multi-Channel Warning
            </h2>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-300">Warning Title</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                placeholder="e.g. ORANGE RIVER FLOOD WATCH — LEVEL 4"
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-blue-500 outline-none"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-300">Hazard Type</label>
                <div className="relative">
                  <select
                    value={hazardType}
                    onChange={(e) => setHazardType(e.target.value as HazardType)}
                    className="w-full appearance-none bg-slate-900 border border-slate-700 rounded-lg px-3 py-2.5 text-sm text-white focus:border-blue-500 outline-none pr-8"
                  >
                    <option value="FLOOD">Flood</option>
                    <option value="VELDFIRE">Veldfire</option>
                    <option value="DROUGHT">Drought</option>
                    <option value="SEVERE_STORM">Severe Storm</option>
                    <option value="INFRASTRUCTURE_COLLAPSE">Infrastructure</option>
                    <option value="HAZMAT">HazMat</option>
                  </select>
                  <ChevronDown className="absolute right-2.5 top-3 w-4 h-4 text-slate-400 pointer-events-none" />
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-300">Severity</label>
                <div className="relative">
                  <select
                    value={severity}
                    onChange={(e) => setSeverity(e.target.value as IncidentSeverity)}
                    className="w-full appearance-none bg-slate-900 border border-slate-700 rounded-lg px-3 py-2.5 text-sm text-white focus:border-blue-500 outline-none pr-8"
                  >
                    <option value="LOW">Low</option>
                    <option value="MODERATE">Moderate</option>
                    <option value="SEVERE">Severe</option>
                    <option value="DISASTER_DECLARED">Disaster Declared</option>
                  </select>
                  <ChevronDown className="absolute right-2.5 top-3 w-4 h-4 text-slate-400 pointer-events-none" />
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-300">Expires In (hours)</label>
                <input
                  type="number"
                  value={expiresHours}
                  min={1}
                  max={72}
                  onChange={(e) => setExpiresHours(Number(e.target.value))}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2.5 text-sm font-mono text-white focus:border-blue-500 outline-none"
                />
              </div>
            </div>

            {/* Target Districts */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-300">Target Districts</label>
              <div className="flex flex-wrap gap-2">
                {SEED_DISTRICTS.map((d) => (
                  <button
                    key={d.name}
                    type="button"
                    onClick={() => toggleDistrict(d.name)}
                    className={`px-2.5 py-1 rounded-full text-xs font-semibold border transition-colors ${
                      targetDistricts.includes(d.name)
                        ? 'bg-blue-600 text-white border-blue-400'
                        : 'bg-slate-900 text-slate-400 border-slate-700 hover:text-white'
                    }`}
                  >
                    {d.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Channels */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-300">Dissemination Channels</label>
              <div className="flex flex-wrap gap-2">
                {['SMS', 'WhatsApp', 'Public Portal'].map((ch) => (
                  <button
                    key={ch}
                    type="button"
                    onClick={() => toggleChannel(ch)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border transition-colors ${
                      channels.includes(ch)
                        ? 'bg-emerald-600 text-white border-emerald-400'
                        : 'bg-slate-900 text-slate-400 border-slate-700 hover:text-white'
                    }`}
                  >
                    {CHANNEL_ICONS[ch]}
                    {ch}
                  </button>
                ))}
              </div>
            </div>

            {/* Message Body */}
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-300">Alert Message Body</label>
              <textarea
                value={messageBody}
                onChange={(e) => setMessageBody(e.target.value)}
                required
                rows={3}
                placeholder="Localized public safety instruction..."
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-blue-500 outline-none resize-y"
              />
            </div>

            <button
              type="submit"
              className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-red-600 hover:bg-red-500 text-white text-sm font-bold"
            >
              <Send className="w-4 h-4" />
              Broadcast Warning to {channels.length} Channel(s)
            </button>
          </form>

          {/* Message Preview */}
          <div className="xl:col-span-2 rounded-xl border border-slate-800 bg-[#0F172A] p-5 space-y-4">
            <h2 className="text-sm font-bold text-white uppercase tracking-wide flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-emerald-400" />
              Multi-Language Preview
            </h2>
            <div className="flex gap-1.5">
              {([
                { key: 'en', label: 'English' },
                { key: 'af', label: 'Afrikaans' },
                { key: 'tn', label: 'Setswana' },
              ] as const).map((lang) => (
                <button
                  key={lang.key}
                  type="button"
                  onClick={() => setPreviewLang(lang.key)}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold border ${
                    previewLang === lang.key
                      ? 'bg-emerald-600 text-white border-emerald-400'
                      : 'bg-slate-900 text-slate-400 border-slate-700'
                  }`}
                >
                  {lang.label}
                </button>
              ))}
            </div>

            {/* SMS Preview */}
            <div className="rounded-lg border border-slate-700 bg-slate-900 p-3 space-y-2">
              <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                SMS Preview
              </span>
              <p className="text-xs text-white font-mono leading-relaxed">
                <span className="font-bold text-red-400">{alertLocale.prefix}</span>{' '}
                {alertLocale.body}{' '}
                <span className="text-emerald-400">{alertLocale.footer}</span>
              </p>
            </div>

            {/* WhatsApp Preview */}
            <div className="rounded-lg border border-emerald-800/50 bg-emerald-950/40 p-3 space-y-2">
              <span className="text-[10px] font-bold uppercase tracking-widest text-emerald-400">
                WhatsApp Preview
              </span>
              <div className="rounded-lg bg-emerald-900/50 p-2.5 text-xs text-white leading-relaxed">
                <p className="font-bold text-emerald-300">🚨 {alertLocale.prefix}</p>
                <p className="mt-1">{alertLocale.body}</p>
                <p className="mt-1.5 text-emerald-300 font-semibold">
                  📞 {alertLocale.footer}
                </p>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Active Warnings Ticker */}
      <section className="space-y-3">
        <h2 className="text-sm font-bold text-white uppercase tracking-wide flex items-center gap-2">
          <Radio className="w-4 h-4 text-red-400 animate-pulse" />
          Active Warning Bulletins
        </h2>
        <div className="space-y-3">
          {warnings.map((w) => (
            <article
              key={w.id}
              className="rounded-xl border border-slate-800 bg-[#0F172A] p-4 space-y-3"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-400" />
                  <h3 className="text-sm font-bold text-white">{w.title}</h3>
                </div>
                <span
                  className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold border ${
                    SEVERITY_COLORS[w.severity]
                  }`}
                >
                  {w.severity.replace('_', ' ')}
                </span>
              </div>

              <p className="text-xs text-slate-300 leading-relaxed">{w.message_body}</p>

              <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-400">
                <span className="flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  Issued: {formatSAST(w.created_at)}
                </span>
                <span className="flex items-center gap-1">
                  Expires: {formatSAST(w.expires_at)}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-3 text-[11px]">
                <span className="text-slate-400">
                  Districts:{' '}
                  {w.target_districts.map((d, i) => (
                    <span key={d} className="font-semibold text-white">
                      {d}
                      {i < w.target_districts.length - 1 ? ', ' : ''}
                    </span>
                  ))}
                </span>
                <span className="text-slate-400">•</span>
                <span className="inline-flex items-center gap-1.5">
                  {w.channels.map((ch) => (
                    <span
                      key={ch}
                      className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700 text-[10px] font-semibold text-slate-300"
                    >
                      {CHANNEL_ICONS[ch]}
                      {ch}
                    </span>
                  ))}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-3 pt-2 border-t border-slate-800">
                <div>
                  <span className="text-[10px] uppercase tracking-wider text-slate-500 block">
                    Recipients Reached
                  </span>
                  <span className="text-sm font-bold font-mono text-white">
                    {w.recipients_reached.toLocaleString('en-ZA')}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] uppercase tracking-wider text-slate-500 block">
                    Wards Notified
                  </span>
                  <span className="text-sm font-bold font-mono text-blue-300">
                    {w.wards_notified}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] uppercase tracking-wider text-slate-500 block">
                    Issued By
                  </span>
                  <span className="text-xs font-semibold text-slate-200">{w.issued_by}</span>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
