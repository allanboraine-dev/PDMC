'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Camera,
  CheckCircle2,
  ChevronDown,
  CloudOff,
  CloudUpload,
  Crosshair,
  FileText,
  Hash,
  Loader2,
  Lock,
  MapPin,
  RefreshCw,
  Send,
  Shield,
  Trash2,
  Users,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { useAuth } from '@/components/auth/AuthProvider';
import { useOfflineQueue } from '@/hooks/useOfflineQueue';
import { SEED_DISTRICTS, formatZAR } from '@/lib/nc-data';
import {
  AssessmentSector,
  HazardType,
  IncidentSeverity,
  OfflineIncidentDraft,
} from '@/lib/types';
import { SafeImage } from '@/components/ui/safe-image';

/* ─── Northern Cape District-to-Municipality cascading map ─── */
const DISTRICT_MUNICIPALITIES: Record<string, string[]> = {};
SEED_DISTRICTS.forEach((d) => {
  DISTRICT_MUNICIPALITIES[d.id] = d.local_municipalities;
});

const HAZARD_OPTIONS: { value: HazardType; label: string }[] = [
  { value: 'FLOOD', label: '🌊 Flood / Inundation' },
  { value: 'VELDFIRE', label: '🔥 Veldfire / Wildfire' },
  { value: 'DROUGHT', label: '☀️ Drought / Water Crisis' },
  { value: 'INFRASTRUCTURE_COLLAPSE', label: '🏗️ Infrastructure Collapse' },
  { value: 'SEVERE_STORM', label: '⛈️ Severe Storm / Hail' },
  { value: 'HAZMAT', label: '☢️ HazMat / Chemical Spill' },
];

const SEVERITY_OPTIONS: { value: IncidentSeverity; label: string }[] = [
  { value: 'LOW', label: 'Low — Localised, no displacement' },
  { value: 'MODERATE', label: 'Moderate — Limited displacement' },
  { value: 'SEVERE', label: 'Severe — Significant impact' },
  { value: 'DISASTER_DECLARED', label: 'Disaster Declared — Provincial/National' },
];

const SECTOR_OPTIONS: { value: AssessmentSector; label: string }[] = [
  { value: 'ROADS_STORMWATER', label: 'Roads & Stormwater' },
  { value: 'WATER_SANITATION', label: 'Water & Sanitation' },
  { value: 'HUMAN_SETTLEMENTS', label: 'Human Settlements' },
  { value: 'AGRICULTURE', label: 'Agriculture' },
  { value: 'COMMUNITY_FACILITIES', label: 'Community Facilities' },
];

function generateRefCode(): string {
  const year = new Date().getFullYear();
  const seq = String(Math.floor(1000 + Math.random() * 9000));
  return `NC-PDMC-${year}-${seq}`;
}

type TabMode = 'OFFICER' | 'PUBLIC';

export default function FieldReporterPage() {
  const { canRespondField, profile } = useAuth();
  const { queue, queueCount, isOnline, isSyncing, enqueue, removeFromQueue, syncAll } =
    useOfflineQueue();

  const [tab, setTab] = useState<TabMode>('PUBLIC');
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);

  /* ─── Form State ─── */
  const [districtId, setDistrictId] = useState<string>('');
  const [municipality, setMunicipality] = useState<string>('');
  const [ward, setWard] = useState<string>('');
  const [hazardType, setHazardType] = useState<HazardType>('FLOOD');
  const [severity, setSeverity] = useState<IncidentSeverity>('MODERATE');
  const [sector, setSector] = useState<AssessmentSector>('ROADS_STORMWATER');
  const [title, setTitle] = useState<string>('');
  const [description, setDescription] = useState<string>('');
  const [affectedHouseholds, setAffectedHouseholds] = useState<number>(0);
  const [displacedPersons, setDisplacedPersons] = useState<number>(0);
  const [fatalities, setFatalities] = useState<number>(0);
  const [injuries, setInjuries] = useState<number>(0);
  const [estimatedCostZar, setEstimatedCostZar] = useState<number>(0);
  const [reporterName, setReporterName] = useState<string>('');
  const [latitude, setLatitude] = useState<number>(-28.7282);
  const [longitude, setLongitude] = useState<number>(24.7499);
  const [gpsLoading, setGpsLoading] = useState<boolean>(false);
  const [photos, setPhotos] = useState<string[]>([]);

  const availableMunicipalities = useMemo(() => {
    return DISTRICT_MUNICIPALITIES[districtId] || [];
  }, [districtId]);

  useEffect(() => {
    if (canRespondField) {
      setTab('OFFICER');
      if (profile?.full_name) {
        setReporterName((cur) =>
          cur || (profile.badge_number ? `${profile.full_name} (${profile.badge_number})` : profile.full_name)
        );
      }
    } else {
      setTab('PUBLIC');
    }
  }, [canRespondField, profile]);

  useEffect(() => {
    if (districtId) {
      const d = SEED_DISTRICTS.find((dd) => dd.id === districtId);
      if (d) {
        setLatitude(d.center_lat);
        setLongitude(d.center_lng);
      }
      setMunicipality('');
    }
  }, [districtId]);

  const captureGPS = useCallback(() => {
    if (!navigator.geolocation) return;
    setGpsLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLatitude(Number(pos.coords.latitude.toFixed(6)));
        setLongitude(Number(pos.coords.longitude.toFixed(6)));
        setGpsLoading(false);
      },
      () => {
        setGpsLoading(false);
      },
      { enableHighAccuracy: true, timeout: 15000 }
    );
  }, []);

  const handlePhotoCapture = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = e.target.files;
      if (!files) return;
      Array.from(files).forEach((file) => {
        const reader = new FileReader();
        reader.onload = () => {
          if (typeof reader.result === 'string') {
            setPhotos((prev) => [...prev, reader.result as string]);
          }
        };
        reader.readAsDataURL(file);
      });
      e.target.value = '';
    },
    []
  );

  const resetForm = useCallback(() => {
    setTitle('');
    setDescription('');
    setAffectedHouseholds(0);
    setDisplacedPersons(0);
    setFatalities(0);
    setInjuries(0);
    setEstimatedCostZar(0);
    setPhotos([]);
    setWard('');
  }, []);

  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (!districtId || !municipality || !title || !description) return;

      const refCode = generateRefCode();
      const draft: OfflineIncidentDraft = {
        localId: crypto.randomUUID(),
        reference_code: refCode,
        title:
          tab === 'PUBLIC'
            ? `Public Report: ${title}`
            : title,
        hazard_type: hazardType,
        severity: tab === 'PUBLIC' ? 'MODERATE' : severity,
        district_id: districtId,
        municipality,
        ward,
        latitude,
        longitude,
        affected_households: affectedHouseholds,
        displaced_persons: displacedPersons,
        fatalities,
        injuries,
        estimated_damage_zar: estimatedCostZar,
        sector,
        description,
        evidence_urls: photos,
        reporter_name: reporterName || 'Public Reporter',
        mode: tab,
        queued_at: new Date().toISOString(),
      };

      await enqueue(draft);
      setSubmitSuccess(refCode);
      resetForm();
      setTimeout(() => setSubmitSuccess(null), 5000);
    },
    [
      districtId,
      municipality,
      title,
      description,
      tab,
      hazardType,
      severity,
      sector,
      ward,
      latitude,
      longitude,
      affectedHouseholds,
      displacedPersons,
      fatalities,
      injuries,
      estimatedCostZar,
      photos,
      reporterName,
      enqueue,
      resetForm,
    ]
  );

  const handleSyncNow = useCallback(async () => {
    const count = await syncAll();
    if (count && count > 0) {
      setSubmitSuccess(`${count} report(s) synced successfully to Provincial JOC`);
      setTimeout(() => setSubmitSuccess(null), 4000);
    }
  }, [syncAll]);

  return (
    <div className="space-y-5">
      {/* Success Toast */}
      {submitSuccess && (
        <div className="fixed bottom-5 right-5 z-50 max-w-sm px-4 py-3 rounded-lg bg-emerald-600 border border-emerald-400 text-white text-xs font-semibold shadow-xl flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{submitSuccess}</span>
        </div>
      )}

      {/* Top Status Bar: Online/Offline + Sync Queue */}
      <section className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-4 rounded-xl border border-slate-800 bg-[#0F172A]">
        <div className="flex items-center gap-3">
          <div
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-full text-xs font-bold border ${
              isOnline
                ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                : 'bg-red-500/20 text-red-300 border-red-500/40'
            }`}
          >
            {isOnline ? <Wifi className="w-4 h-4" /> : <WifiOff className="w-4 h-4" />}
            {isOnline ? 'ONLINE — Live Supabase Sync' : 'OFFLINE PWA — IndexedDB Queuing'}
          </div>
          <div className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs font-semibold text-slate-300">
            <CloudOff className="w-3.5 h-3.5 text-amber-400" />
            Pending Sync: <span className="font-mono font-bold text-amber-300">{queueCount}</span>
          </div>
        </div>
        <button
          type="button"
          onClick={handleSyncNow}
          disabled={isSyncing || queueCount === 0}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#1E3A8A] hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-bold transition-colors"
        >
          {isSyncing ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <RefreshCw className="w-4 h-4" />
          )}
          {isSyncing ? 'Syncing...' : 'Sync Now'}
        </button>
      </section>

      {/* Tab Toggle: Officer vs Public Citizen */}
      <div className="flex flex-wrap items-center justify-between border-b border-slate-800 gap-2">
        <div className="flex">
          <button
            type="button"
            disabled={!canRespondField}
            onClick={() => canRespondField && setTab('OFFICER')}
            className={`flex items-center gap-2 px-5 py-2.5 text-sm font-semibold border-b-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
              tab === 'OFFICER'
                ? 'border-blue-500 text-blue-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            {canRespondField ? <Shield className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
            District Officer / Responder
          </button>
          <button
            type="button"
            onClick={() => setTab('PUBLIC')}
            className={`flex items-center gap-2 px-5 py-2.5 text-sm font-semibold border-b-2 transition-colors ${
              tab === 'PUBLIC'
                ? 'border-amber-500 text-amber-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Users className="w-4 h-4" />
            Public Citizen / Ward Councillor
          </button>
        </div>
        {!canRespondField && (
          <Link
            href="/login"
            className="text-xs text-blue-400 hover:text-blue-300 font-semibold px-3 py-1.5"
          >
            Officer Sign In required for Responder mode →
          </Link>
        )}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        {/* Main Form */}
        <form
          onSubmit={handleSubmit}
          className="xl:col-span-2 rounded-xl border border-slate-800 bg-[#0F172A] p-5 space-y-5"
        >
          <h2 className="flex items-center gap-2 text-sm font-bold text-white uppercase tracking-wide">
            <FileText className="w-4 h-4 text-blue-400" />
            {tab === 'OFFICER'
              ? 'Rapid Field Assessment Intake'
              : 'Emergency Quick Report'}
          </h2>

          {/* Location Block */}
          <fieldset className="space-y-3">
            <legend className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
              Location
            </legend>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* District */}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-300">
                  District Municipality <span className="text-red-400">*</span>
                </label>
                <div className="relative">
                  <select
                    value={districtId}
                    onChange={(e) => setDistrictId(e.target.value)}
                    required
                    className="w-full appearance-none bg-slate-900 border border-slate-700 rounded-lg px-3 py-2.5 text-sm text-white focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none pr-8"
                  >
                    <option value="">Select District...</option>
                    {SEED_DISTRICTS.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name} ({d.code})
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="absolute right-2.5 top-3 w-4 h-4 text-slate-400 pointer-events-none" />
                </div>
              </div>

              {/* Local Municipality */}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-300">
                  Local Municipality <span className="text-red-400">*</span>
                </label>
                <div className="relative">
                  <select
                    value={municipality}
                    onChange={(e) => setMunicipality(e.target.value)}
                    required
                    disabled={!districtId}
                    className="w-full appearance-none bg-slate-900 border border-slate-700 rounded-lg px-3 py-2.5 text-sm text-white disabled:text-slate-500 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none pr-8"
                  >
                    <option value="">
                      {districtId ? 'Select Municipality...' : 'Select district first'}
                    </option>
                    {availableMunicipalities.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="absolute right-2.5 top-3 w-4 h-4 text-slate-400 pointer-events-none" />
                </div>
              </div>
            </div>

            {/* Ward + GPS */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-300">Ward</label>
                <input
                  type="text"
                  value={ward}
                  onChange={(e) => setWard(e.target.value)}
                  placeholder="e.g. Ward 7"
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-blue-500 outline-none"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-300">Latitude</label>
                <input
                  type="number"
                  step="any"
                  value={latitude}
                  onChange={(e) => setLatitude(Number(e.target.value))}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2.5 text-sm font-mono text-white focus:border-blue-500 outline-none"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-300">Longitude</label>
                <input
                  type="number"
                  step="any"
                  value={longitude}
                  onChange={(e) => setLongitude(Number(e.target.value))}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2.5 text-sm font-mono text-white focus:border-blue-500 outline-none"
                />
              </div>
            </div>

            <button
              type="button"
              onClick={captureGPS}
              disabled={gpsLoading}
              className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-600 disabled:opacity-60 text-white text-xs font-semibold"
            >
              {gpsLoading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Crosshair className="w-3.5 h-3.5" />
              )}
              Capture Current GPS
            </button>
          </fieldset>

          {/* Hazard Block */}
          <fieldset className="space-y-3">
            <legend className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
              Hazard Classification
            </legend>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-300">
                  Hazard Type <span className="text-red-400">*</span>
                </label>
                <div className="relative">
                  <select
                    value={hazardType}
                    onChange={(e) => setHazardType(e.target.value as HazardType)}
                    className="w-full appearance-none bg-slate-900 border border-slate-700 rounded-lg px-3 py-2.5 text-sm text-white focus:border-blue-500 outline-none pr-8"
                  >
                    {HAZARD_OPTIONS.map((h) => (
                      <option key={h.value} value={h.value}>
                        {h.label}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="absolute right-2.5 top-3 w-4 h-4 text-slate-400 pointer-events-none" />
                </div>
              </div>

              {tab === 'OFFICER' && (
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-300">Severity</label>
                  <div className="relative">
                    <select
                      value={severity}
                      onChange={(e) =>
                        setSeverity(e.target.value as IncidentSeverity)
                      }
                      className="w-full appearance-none bg-slate-900 border border-slate-700 rounded-lg px-3 py-2.5 text-sm text-white focus:border-blue-500 outline-none pr-8"
                    >
                      {SEVERITY_OPTIONS.map((s) => (
                        <option key={s.value} value={s.value}>
                          {s.label}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="absolute right-2.5 top-3 w-4 h-4 text-slate-400 pointer-events-none" />
                  </div>
                </div>
              )}
            </div>
          </fieldset>

          {/* Title & Description */}
          <div className="space-y-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-300">
                Incident Title / Summary <span className="text-red-400">*</span>
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                placeholder="Brief incident headline..."
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-blue-500 outline-none"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-300">
                Description <span className="text-red-400">*</span>
              </label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                required
                rows={3}
                placeholder="Describe the nature, extent, and immediate needs..."
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-blue-500 outline-none resize-y"
              />
            </div>
          </div>

          {/* Impact Metrics (Officer Mode) */}
          {tab === 'OFFICER' && (
            <fieldset className="space-y-3">
              <legend className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                Impact Metrics & Damage Estimate
              </legend>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-slate-400">
                    Affected Households
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={affectedHouseholds}
                    onChange={(e) => setAffectedHouseholds(Number(e.target.value))}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm font-mono text-white focus:border-blue-500 outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-slate-400">
                    Displaced Persons
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={displacedPersons}
                    onChange={(e) => setDisplacedPersons(Number(e.target.value))}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm font-mono text-white focus:border-blue-500 outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-slate-400">Fatalities</label>
                  <input
                    type="number"
                    min={0}
                    value={fatalities}
                    onChange={(e) => setFatalities(Number(e.target.value))}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm font-mono text-white focus:border-blue-500 outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-slate-400">Injuries</label>
                  <input
                    type="number"
                    min={0}
                    value={injuries}
                    onChange={(e) => setInjuries(Number(e.target.value))}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm font-mono text-white focus:border-blue-500 outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-slate-400">
                    Est. Repair (ZAR)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={1000}
                    value={estimatedCostZar}
                    onChange={(e) => setEstimatedCostZar(Number(e.target.value))}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm font-mono text-white focus:border-blue-500 outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-300">
                    Infrastructure Sector
                  </label>
                  <div className="relative">
                    <select
                      value={sector}
                      onChange={(e) =>
                        setSector(e.target.value as AssessmentSector)
                      }
                      className="w-full appearance-none bg-slate-900 border border-slate-700 rounded-lg px-3 py-2.5 text-sm text-white focus:border-blue-500 outline-none pr-8"
                    >
                      {SECTOR_OPTIONS.map((s) => (
                        <option key={s.value} value={s.value}>
                          {s.label}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="absolute right-2.5 top-3 w-4 h-4 text-slate-400 pointer-events-none" />
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-300">Reporter Name / Badge</label>
                  <input
                    type="text"
                    value={reporterName}
                    onChange={(e) => setReporterName(e.target.value)}
                    placeholder="Officer name or badge number"
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-blue-500 outline-none"
                  />
                </div>
              </div>
            </fieldset>
          )}

          {/* Public Mode: simpler reporter */}
          {tab === 'PUBLIC' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-300">Your Name</label>
                <input
                  type="text"
                  value={reporterName}
                  onChange={(e) => setReporterName(e.target.value)}
                  placeholder="Name or ward councillor title"
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-blue-500 outline-none"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-400">
                  Affected Households (estimate)
                </label>
                <input
                  type="number"
                  min={0}
                  value={affectedHouseholds}
                  onChange={(e) => setAffectedHouseholds(Number(e.target.value))}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm font-mono text-white focus:border-blue-500 outline-none"
                />
              </div>
            </div>
          )}

          {/* Photo Evidence Capture */}
          <fieldset className="space-y-3">
            <legend className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
              Photo Evidence
            </legend>
            <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-slate-800 border border-slate-700 hover:bg-slate-700 cursor-pointer text-xs font-semibold text-slate-200 transition-colors">
              <Camera className="w-4 h-4 text-blue-400" />
              Capture / Upload Photos
              <input
                type="file"
                accept="image/*"
                capture="environment"
                multiple
                className="hidden"
                onChange={handlePhotoCapture}
              />
            </label>
            {photos.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {photos.map((url, idx) => (
                  <div key={idx} className="relative group">
                    <SafeImage
                      src={url}
                      alt={`Evidence photo ${idx + 1}`}
                      incidentType={hazardType}
                      coordinates={`${latitude.toFixed(4)}, ${longitude.toFixed(4)}`}
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setPhotos((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="absolute top-1 right-1 p-1 rounded-md bg-red-600 text-white opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </fieldset>

          {/* Submit */}
          <button
            type="submit"
            className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[#1E3A8A] hover:bg-blue-700 text-white text-sm font-bold shadow-lg transition-colors"
          >
            {isOnline ? (
              <CloudUpload className="w-4.5 h-4.5" />
            ) : (
              <Send className="w-4.5 h-4.5" />
            )}
            {isOnline
              ? 'Submit & Sync to Provincial JOC'
              : 'Queue for Offline Sync (IndexedDB)'}
          </button>
        </form>

        {/* Right Column: Offline Queue Viewer */}
        <aside className="rounded-xl border border-slate-800 bg-[#0F172A] p-4 flex flex-col max-h-[800px]">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-800">
            <Hash className="w-4 h-4 text-amber-400" />
            <h2 className="text-sm font-bold text-white uppercase tracking-wide">
              Offline Sync Queue
            </h2>
            <span className="ml-auto px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-300 text-[11px] font-bold">
              {queueCount}
            </span>
          </div>

          <div className="mt-3 space-y-2.5 overflow-y-auto flex-1 pr-1">
            {queue.length === 0 ? (
              <div className="text-center py-10 text-sm text-slate-500">
                <MapPin className="w-8 h-8 mx-auto mb-2 text-slate-700" />
                No pending reports.
                <br />
                <span className="text-xs">
                  Submissions queued here when network is unavailable.
                </span>
              </div>
            ) : (
              queue.map((item) => (
                <div
                  key={item.localId}
                  className="rounded-lg border border-slate-800 bg-slate-900/70 p-3 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] font-bold text-blue-400">
                      {item.reference_code}
                    </span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40 font-bold">
                      {item.mode === 'PUBLIC' ? 'PUBLIC' : 'OFFICER'}
                    </span>
                  </div>
                  <p className="text-xs font-semibold text-white truncate">{item.title}</p>
                  <p className="text-[11px] text-slate-400 truncate">
                    {item.municipality} · {item.hazard_type}
                  </p>
                  <div className="flex items-center justify-between pt-1">
                    <span className="text-[10px] font-mono text-slate-500">
                      Queued{' '}
                      {new Date(item.queued_at).toLocaleTimeString('en-ZA', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeFromQueue(item.localId)}
                      className="text-red-400 hover:text-red-300 text-[11px] font-semibold"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
