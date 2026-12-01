'use client';

import React, { useEffect, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  MapPin,
  Radio,
  ShieldAlert,
  Users,
} from 'lucide-react';
import { District, Incident, IncidentStatus, JocStatus, ReliefResource } from '@/lib/types';
import {
  fetchDistricts,
  fetchIncidents,
  fetchReliefResources,
  getProvincialJocStatus,
  setProvincialJocStatus,
  updateDistrictJoc,
  updateIncidentStatus,
} from '@/lib/demo-store';
import { formatSAST, formatZAR } from '@/lib/nc-data';
import { SafeImage } from '@/components/ui/safe-image';
import { useAuth } from '@/components/auth/AuthProvider';

const NorthernCapeMap = dynamic(() => import('@/components/map/NorthernCapeMap'), {
  ssr: false,
  loading: () => (
    <div className="h-[520px] lg:h-[620px] w-full rounded-xl border border-slate-700 bg-slate-900 flex items-center justify-center text-sm text-slate-400">
      Initializing Northern Cape GIS Hazard Monitor...
    </div>
  ),
});

const JOC_BADGE: Record<JocStatus, { label: string; dot: string; style: string }> = {
  GREEN_NORMAL: {
    label: 'GREEN · NORMAL READINESS',
    dot: 'bg-emerald-400',
    style: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40',
  },
  AMBER_WATCH: {
    label: 'AMBER · ELEVATED WATCH',
    dot: 'bg-amber-400',
    style: 'bg-amber-500/15 text-amber-300 border-amber-500/40',
  },
  RED_ACTIVATED: {
    label: 'RED · CRITICAL JOC ACTIVATED',
    dot: 'bg-red-500 animate-pulse',
    style: 'bg-red-500/20 text-red-300 border-red-500/50',
  },
};

const STATUS_STYLE: Record<IncidentStatus, string> = {
  REPORTED: 'bg-slate-700 text-slate-200 border-slate-600',
  VERIFIED: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
  DISPATCHED: 'bg-red-500/20 text-red-300 border-red-500/40',
  CONTAINED: 'bg-blue-500/20 text-blue-300 border-blue-500/40',
  RECOVERY: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
};

export function ProvincialCommandCenter() {
  const { canRespondField, canManageJoc, isProvincialAdmin } = useAuth();
  const [districts, setDistricts] = useState<District[]>([]);
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [resources, setResources] = useState<ReliefResource[]>([]);
  const [provincialJoc, setProvincialJoc] = useState<JocStatus>('AMBER_WATCH');
  const [selectedDistrictId, setSelectedDistrictId] = useState<string>('ALL');
  const [sastClock, setSastClock] = useState<string>('--:--:-- SAST');
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([fetchDistricts(), fetchIncidents(), fetchReliefResources()]).then(
      ([d, inc, res]) => {
        setDistricts(d);
        setIncidents(inc);
        setResources(res);
      }
    );
    setProvincialJoc(getProvincialJocStatus());

    const updateClock = () => {
      const formatted = new Intl.DateTimeFormat('en-ZA', {
        timeZone: 'Africa/Johannesburg',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
      }).format(new Date());
      setSastClock(`${formatted} SAST`);
    };
    updateClock();
    const timer = setInterval(updateClock, 1000);
    return () => clearInterval(timer);
  }, []);

  const notify = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3500);
  };

  const handleProvincialJocChange = (status: JocStatus) => {
    setProvincialJoc(status);
    setProvincialJocStatus(status);
    notify(`Provincial JOC Posture updated to ${JOC_BADGE[status].label}`);
  };

  const handleDistrictJocCycle = async (district: District) => {
    const order: JocStatus[] = ['GREEN_NORMAL', 'AMBER_WATCH', 'RED_ACTIVATED'];
    const next = order[(order.indexOf(district.joc_status) + 1) % order.length];
    const updated = await updateDistrictJoc(district.id, next);
    setDistricts(updated);
    notify(`${district.name} JOC set to ${JOC_BADGE[next].label}`);
  };

  const handleEscalateIncident = async (incidentId: string, nextStatus: IncidentStatus) => {
    const updated = await updateIncidentStatus(incidentId, nextStatus);
    setIncidents(updated);
    notify(`Incident status updated to ${nextStatus}`);
  };

  const metrics = useMemo(() => {
    const active = incidents.filter((i) => i.status !== 'RECOVERY');
    const displaced = incidents.reduce((sum, i) => sum + (i.displaced_persons || 0), 0);
    const totalDamage = incidents.reduce((sum, i) => sum + (Number(i.estimated_damage_zar) || 0), 0);
    return {
      activeCount: active.length,
      displaced,
      totalDamage,
    };
  }, [incidents]);

  const visibleFeed = useMemo(() => {
    if (selectedDistrictId === 'ALL') return incidents;
    return incidents.filter((i) => i.district_id === selectedDistrictId);
  }, [incidents, selectedDistrictId]);

  return (
    <div className="space-y-5">
      {toastMsg && (
        <div className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-lg bg-[#1E3A8A] border border-blue-400 text-white text-xs font-semibold shadow-xl">
          {toastMsg}
        </div>
      )}

      {/* 1. Top JOC Telemetry Bar */}
      <section className="rounded-xl border border-slate-800 bg-[#0F172A] p-4 shadow-lg">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-400">
              <Radio className="w-4 h-4 text-red-400 animate-pulse" />
              <span>Provincial Joint Operations Centre (Kimberley)</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {(['GREEN_NORMAL', 'AMBER_WATCH', 'RED_ACTIVATED'] as JocStatus[]).map((status) => {
                const cfg = JOC_BADGE[status];
                const active = provincialJoc === status;
                return (
                  <button
                    key={status}
                    type="button"
                    disabled={!isProvincialAdmin}
                    onClick={() => handleProvincialJocChange(status)}
                    title={
                      isProvincialAdmin
                        ? 'Update Provincial JOC Posture'
                        : 'Provincial Admin sign-in required to change posture'
                    }
                    className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold border transition-all disabled:cursor-default ${
                      active
                        ? `${cfg.style} ring-1 ring-white/30`
                        : 'bg-slate-900/80 text-slate-400 border-slate-800 hover:text-slate-200 disabled:opacity-50'
                    }`}
                  >
                    <span className={`w-2 h-2 rounded-full ${cfg.dot}`} />
                    {cfg.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-lg bg-slate-900/90 border border-slate-800 px-3.5 py-2">
              <span className="text-[11px] uppercase tracking-wider text-slate-400 block">
                Active Incidents
              </span>
              <span className="text-xl font-bold font-mono text-white">{metrics.activeCount}</span>
            </div>
            <div className="rounded-lg bg-slate-900/90 border border-slate-800 px-3.5 py-2">
              <span className="text-[11px] uppercase tracking-wider text-slate-400 flex items-center gap-1">
                <Users className="w-3 h-3 text-amber-400" /> Displaced
              </span>
              <span className="text-xl font-bold font-mono text-amber-300">
                {metrics.displaced.toLocaleString('en-ZA')}
              </span>
            </div>
            <div className="rounded-lg bg-slate-900/90 border border-slate-800 px-3.5 py-2">
              <span className="text-[11px] uppercase tracking-wider text-slate-400 block">
                Est. Damage (ZAR)
              </span>
              <span className="text-lg font-bold font-mono text-red-300">
                {formatZAR(metrics.totalDamage)}
              </span>
            </div>
            <div className="rounded-lg bg-slate-900/90 border border-slate-800 px-3.5 py-2">
              <span className="text-[11px] uppercase tracking-wider text-slate-400 flex items-center gap-1">
                <Clock className="w-3 h-3 text-blue-400" /> Command Clock
              </span>
              <span className="text-sm font-bold font-mono text-blue-300">{sastClock}</span>
            </div>
          </div>
        </div>
      </section>

      {/* 2. District Readiness Strip (All 5 NC Districts) */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        {districts.map((d) => {
          const badge = JOC_BADGE[d.joc_status];
          const districtIncidents = incidents.filter((i) => i.district_id === d.id).length;
          return (
            <div
              key={d.id}
              className={`rounded-xl border p-3.5 bg-[#0F172A] transition-colors ${
                selectedDistrictId === d.id ? 'border-blue-500' : 'border-slate-800'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[10px] font-mono font-bold text-slate-400">{d.code}</span>
                  <h2 className="text-sm font-bold text-white">{d.name}</h2>
                </div>
                <button
                  type="button"
                  disabled={!canManageJoc}
                  onClick={() => handleDistrictJocCycle(d)}
                  title={
                    canManageJoc
                      ? 'Click to cycle District JOC Readiness'
                      : 'District Officer or Provincial Admin sign-in required'
                  }
                  className={`px-2 py-0.5 rounded text-[10px] font-bold border disabled:cursor-default ${badge.style}`}
                >
                  {d.joc_status.split('_')[0]}
                </button>
              </div>
              <p className="text-[11px] text-slate-400 mt-1.5 truncate">{d.head_of_centre}</p>
              <div className="mt-2.5 pt-2 border-t border-slate-800/80 flex items-center justify-between text-[11px]">
                <span className="text-slate-400">
                  Active Alerts: <strong className="text-slate-100">{districtIncidents}</strong>
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setSelectedDistrictId((cur) => (cur === d.id ? 'ALL' : d.id))
                  }
                  className="text-blue-400 hover:text-blue-300 font-semibold"
                >
                  {selectedDistrictId === d.id ? 'Show All' : 'Focus Map'}
                </button>
              </div>
            </div>
          );
        })}
      </section>

      {/* 3. Split View: 65% GIS Map + 35% Incident Triage Feed */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <div className="xl:col-span-8 rounded-xl border border-slate-800 bg-[#0F172A] p-4">
          <NorthernCapeMap
            incidents={incidents}
            districts={districts}
            resources={resources}
            selectedDistrictId={selectedDistrictId}
            canDispatch={canRespondField}
            onSelectDistrict={setSelectedDistrictId}
            onDispatchIncident={(id) => handleEscalateIncident(id, 'DISPATCHED')}
          />
        </div>

        <div className="xl:col-span-4 rounded-xl border border-slate-800 bg-[#0F172A] p-4 flex flex-col max-h-[700px]">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <div className="flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-amber-400" />
              <h2 className="text-sm font-bold text-white uppercase tracking-wide">
                Live Incident Triage Feed
              </h2>
            </div>
            <span className="text-xs font-mono text-slate-400">{visibleFeed.length} records</span>
          </div>

          <div className="mt-3 space-y-3 overflow-y-auto pr-1">
            {visibleFeed.map((inc) => (
              <article
                key={inc.id}
                className="rounded-lg border border-slate-800 bg-slate-900/70 p-3 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-bold text-blue-400">
                    {inc.reference_code}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                      STATUS_STYLE[inc.status]
                    }`}
                  >
                    {inc.status}
                  </span>
                </div>

                <h3 className="text-xs font-bold text-white leading-snug">{inc.title}</h3>

                {inc.evidence_urls?.[0] && (
                  <SafeImage
                    src={inc.evidence_urls[0]}
                    alt={inc.title}
                    incidentType={inc.hazard_type}
                    coordinates={`${inc.latitude.toFixed(3)}, ${inc.longitude.toFixed(3)}`}
                    timestamp={formatSAST(inc.created_at)}
                  />
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-slate-500" />
                    {inc.municipality}, {inc.district_name}
                  </span>
                  <span className="font-mono font-semibold text-amber-300">
                    {formatZAR(inc.estimated_damage_zar)}
                  </span>
                </div>

                {canRespondField && (
                  <div className="flex items-center gap-2 pt-1">
                    {inc.status === 'REPORTED' && (
                      <button
                        type="button"
                        onClick={() => handleEscalateIncident(inc.id, 'VERIFIED')}
                        className="flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded bg-amber-600 hover:bg-amber-500 text-white text-[11px] font-semibold"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Verify Incident
                      </button>
                    )}
                    {inc.status !== 'DISPATCHED' && inc.status !== 'CONTAINED' && (
                      <button
                        type="button"
                        onClick={() => handleEscalateIncident(inc.id, 'DISPATCHED')}
                        className="flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded bg-[#DC2626] hover:bg-red-500 text-white text-[11px] font-semibold"
                      >
                        <AlertTriangle className="w-3.5 h-3.5" />
                        Escalate to JOC
                      </button>
                    )}
                    {inc.status === 'DISPATCHED' && (
                      <button
                        type="button"
                        onClick={() => handleEscalateIncident(inc.id, 'CONTAINED')}
                        className="flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded bg-emerald-700 hover:bg-emerald-600 text-white text-[11px] font-semibold"
                      >
                        <ArrowUpRight className="w-3.5 h-3.5" />
                        Mark Contained
                      </button>
                    )}
                  </div>
                )}
              </article>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
