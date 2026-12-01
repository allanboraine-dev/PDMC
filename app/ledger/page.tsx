'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  Download,
  FileSpreadsheet,
  Landmark,
  Printer,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  createAssessment,
  fetchAssessments,
  fetchIncidents,
} from '@/lib/demo-store';
import { formatSAST, formatZAR, SEED_DISTRICTS } from '@/lib/nc-data';
import {
  AssessmentSector,
  Incident,
  LossDamageAssessment,
} from '@/lib/types';
import { PdmcEmblem } from '@/components/ui/emblems';
import { useAuth } from '@/components/auth/AuthProvider';

const SECTOR_LABEL: Record<AssessmentSector, string> = {
  ROADS_STORMWATER: 'Roads & Stormwater',
  WATER_SANITATION: 'Water & Sanitation',
  HUMAN_SETTLEMENTS: 'Human Settlements',
  AGRICULTURE: 'Agriculture',
  COMMUNITY_FACILITIES: 'Community Facilities',
};

const ALL_SECTORS: AssessmentSector[] = [
  'ROADS_STORMWATER',
  'WATER_SANITATION',
  'HUMAN_SETTLEMENTS',
  'AGRICULTURE',
  'COMMUNITY_FACILITIES',
];

export default function LedgerPage() {
  const { canRespondField } = useAuth();
  const [assessments, setAssessments] = useState<LossDamageAssessment[]>([]);
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [showSitRep, setShowSitRep] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  /* Form state */
  const [formIncidentId, setFormIncidentId] = useState('');
  const [formSector, setFormSector] = useState<AssessmentSector>('ROADS_STORMWATER');
  const [formDescription, setFormDescription] = useState('');
  const [formUnitsDamaged, setFormUnitsDamaged] = useState(1);
  const [formCostZar, setFormCostZar] = useState(0);
  const [formGrantEligible, setFormGrantEligible] = useState(true);
  const [formVerifiedBy, setFormVerifiedBy] = useState('');

  useEffect(() => {
    fetchAssessments().then(setAssessments);
    fetchIncidents().then(setIncidents);
  }, []);

  const notify = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 4000);
  };

  /* ─── Sectoral Aggregation ─── */
  const sectorTotals = useMemo(() => {
    const map = new Map<
      AssessmentSector,
      { count: number; units: number; cost: number; grantEligible: number }
    >();
    for (const sector of ALL_SECTORS) {
      map.set(sector, { count: 0, units: 0, cost: 0, grantEligible: 0 });
    }
    for (const a of assessments) {
      const entry = map.get(a.sector);
      if (entry) {
        entry.count++;
        entry.units += a.units_damaged;
        entry.cost += Number(a.estimated_repair_cost_zar);
        if (a.ndmc_grant_eligible) entry.grantEligible++;
      }
    }
    return map;
  }, [assessments]);

  const grandTotal = useMemo(() => {
    return assessments.reduce((sum, a) => sum + Number(a.estimated_repair_cost_zar), 0);
  }, [assessments]);

  const grantEligibleTotal = useMemo(() => {
    return assessments
      .filter((a) => a.ndmc_grant_eligible)
      .reduce((sum, a) => sum + Number(a.estimated_repair_cost_zar), 0);
  }, [assessments]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formIncidentId || !formDescription || !formVerifiedBy) return;
    const inc = incidents.find((i) => i.id === formIncidentId);
    const dist = SEED_DISTRICTS.find((d) => d.id === inc?.district_id);
    const updated = await createAssessment({
      incident_id: formIncidentId,
      incident_ref: inc?.reference_code,
      district_name: dist?.name || inc?.district_name,
      sector: formSector,
      infrastructure_description: formDescription,
      units_damaged: formUnitsDamaged,
      estimated_repair_cost_zar: formCostZar,
      ndmc_grant_eligible: formGrantEligible,
      verified_by: formVerifiedBy,
    });
    setAssessments(updated);
    setShowForm(false);
    setFormDescription('');
    setFormUnitsDamaged(1);
    setFormCostZar(0);
    setFormVerifiedBy('');
    notify('Loss & Damage assessment recorded in NDMC-compliant ledger');
  };

  return (
    <div className="space-y-5">
      {toastMsg && (
        <div className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-lg bg-emerald-600 border border-emerald-400 text-white text-xs font-semibold shadow-xl flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" /> {toastMsg}
        </div>
      )}

      {/* Header */}
      <section className="rounded-xl border border-slate-800 bg-[#0F172A] p-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-lg bg-amber-500/15 border border-amber-500/30">
              <FileSpreadsheet className="w-5 h-5 text-amber-400" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-white">
                NDMC Loss, Damage & Grant Compliance Ledger
              </h1>
              <p className="text-xs text-slate-400">
                Post-Disaster Loss & Damage Reporting Template — National Treasury Emergency Grant Criteria
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="rounded-lg bg-slate-900 border border-slate-800 px-3.5 py-2 text-center">
              <span className="text-[10px] uppercase tracking-wider text-slate-400 block">
                Grand Total (ZAR)
              </span>
              <span className="text-lg font-bold font-mono text-red-300">
                {formatZAR(grandTotal)}
              </span>
            </div>
            <div className="rounded-lg bg-slate-900 border border-slate-800 px-3.5 py-2 text-center">
              <span className="text-[10px] uppercase tracking-wider text-slate-400 flex items-center justify-center gap-1">
                <ShieldCheck className="w-3 h-3 text-emerald-400" /> Grant Eligible
              </span>
              <span className="text-lg font-bold font-mono text-emerald-300">
                {formatZAR(grantEligibleTotal)}
              </span>
            </div>
            {canRespondField && (
              <button
                type="button"
                onClick={() => setShowForm(!showForm)}
                className="px-4 py-2 rounded-lg bg-[#1E3A8A] hover:bg-blue-700 text-white text-xs font-bold"
              >
                + Add Assessment
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowSitRep(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold"
            >
              <Printer className="w-3.5 h-3.5" />
              Executive SitRep
            </button>
          </div>
        </div>
      </section>

      {/* New Assessment Form */}
      {canRespondField && showForm && (
        <section className="rounded-xl border border-slate-800 bg-[#0F172A] p-5">
          <form onSubmit={handleSubmit} className="space-y-4 max-w-3xl">
            <h2 className="text-sm font-bold text-white uppercase tracking-wide flex items-center gap-2">
              <Landmark className="w-4 h-4 text-amber-400" />
              Record Loss & Damage Assessment
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-300">Linked Incident</label>
                <div className="relative">
                  <select
                    value={formIncidentId}
                    onChange={(e) => setFormIncidentId(e.target.value)}
                    required
                    className="w-full appearance-none bg-slate-900 border border-slate-700 rounded-lg px-3 py-2.5 text-sm text-white focus:border-blue-500 outline-none pr-8"
                  >
                    <option value="">Select incident...</option>
                    {incidents.map((inc) => (
                      <option key={inc.id} value={inc.id}>
                        {inc.reference_code} — {inc.municipality}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="absolute right-2.5 top-3 w-4 h-4 text-slate-400 pointer-events-none" />
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-300">Infrastructure Sector</label>
                <div className="relative">
                  <select
                    value={formSector}
                    onChange={(e) => setFormSector(e.target.value as AssessmentSector)}
                    className="w-full appearance-none bg-slate-900 border border-slate-700 rounded-lg px-3 py-2.5 text-sm text-white focus:border-blue-500 outline-none pr-8"
                  >
                    {ALL_SECTORS.map((s) => (
                      <option key={s} value={s}>
                        {SECTOR_LABEL[s]}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="absolute right-2.5 top-3 w-4 h-4 text-slate-400 pointer-events-none" />
                </div>
              </div>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-300">
                Infrastructure Description
              </label>
              <textarea
                value={formDescription}
                onChange={(e) => setFormDescription(e.target.value)}
                required
                rows={2}
                placeholder="Describe damaged infrastructure..."
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-blue-500 outline-none resize-y"
              />
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-400">Units Damaged</label>
                <input
                  type="number"
                  min={1}
                  value={formUnitsDamaged}
                  onChange={(e) => setFormUnitsDamaged(Number(e.target.value))}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm font-mono text-white focus:border-blue-500 outline-none"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-400">
                  Est. Repair Cost (ZAR)
                </label>
                <input
                  type="number"
                  min={0}
                  step={1000}
                  value={formCostZar}
                  onChange={(e) => setFormCostZar(Number(e.target.value))}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm font-mono text-white focus:border-blue-500 outline-none"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-400">NDMC Grant Eligible</label>
                <div className="relative">
                  <select
                    value={formGrantEligible ? 'yes' : 'no'}
                    onChange={(e) => setFormGrantEligible(e.target.value === 'yes')}
                    className="w-full appearance-none bg-slate-900 border border-slate-700 rounded-lg px-3 py-2.5 text-sm text-white focus:border-blue-500 outline-none pr-8"
                  >
                    <option value="yes">Yes — Eligible</option>
                    <option value="no">No — Private / Non-qualifying</option>
                  </select>
                  <ChevronDown className="absolute right-2.5 top-3 w-4 h-4 text-slate-400 pointer-events-none" />
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-400">Verified By</label>
                <input
                  type="text"
                  value={formVerifiedBy}
                  onChange={(e) => setFormVerifiedBy(e.target.value)}
                  required
                  placeholder="Pr. Eng. / Official"
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-blue-500 outline-none"
                />
              </div>
            </div>
            <button
              type="submit"
              className="px-6 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-sm font-bold"
            >
              Record Assessment
            </button>
          </form>
        </section>
      )}

      {/* Sectoral Breakdown Summary */}
      <section className="rounded-xl border border-slate-800 bg-[#0F172A] overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-800 bg-slate-900/60">
          <h2 className="text-sm font-bold text-white uppercase tracking-wide">
            NDMC Sectoral Breakdown Summary
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-slate-900/40 border-b border-slate-800">
                <th className="text-left px-4 py-2.5 font-semibold text-slate-400 uppercase tracking-wider">
                  Infrastructure Sector
                </th>
                <th className="text-right px-4 py-2.5 font-semibold text-slate-400 uppercase tracking-wider">
                  Assessments
                </th>
                <th className="text-right px-4 py-2.5 font-semibold text-slate-400 uppercase tracking-wider">
                  Total Units Damaged
                </th>
                <th className="text-right px-4 py-2.5 font-semibold text-slate-400 uppercase tracking-wider">
                  Est. Repair Cost (ZAR)
                </th>
                <th className="text-right px-4 py-2.5 font-semibold text-slate-400 uppercase tracking-wider">
                  Grant Eligible
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {ALL_SECTORS.map((sector) => {
                const data = sectorTotals.get(sector)!;
                return (
                  <tr key={sector} className="hover:bg-slate-800/30">
                    <td className="px-4 py-2.5 font-semibold text-white">
                      {SECTOR_LABEL[sector]}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono text-slate-300">
                      {data.count}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono text-slate-300">
                      {data.units}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono font-bold text-amber-300">
                      {formatZAR(data.cost)}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono text-emerald-400">
                      {data.grantEligible}
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-slate-700 bg-slate-900/50 font-bold">
                <td className="px-4 py-2.5 text-white">PROVINCIAL TOTAL</td>
                <td className="px-4 py-2.5 text-right font-mono text-white">
                  {assessments.length}
                </td>
                <td className="px-4 py-2.5 text-right font-mono text-white">
                  {assessments.reduce((s, a) => s + a.units_damaged, 0)}
                </td>
                <td className="px-4 py-2.5 text-right font-mono text-red-300">
                  {formatZAR(grandTotal)}
                </td>
                <td className="px-4 py-2.5 text-right font-mono text-emerald-300">
                  {assessments.filter((a) => a.ndmc_grant_eligible).length}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </section>

      {/* Detailed Assessment Records */}
      <section className="rounded-xl border border-slate-800 bg-[#0F172A] overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-800 bg-slate-900/60">
          <h2 className="text-sm font-bold text-white uppercase tracking-wide">
            Detailed Assessment Records
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-slate-900/40 border-b border-slate-800">
                <th className="text-left px-3 py-2 font-semibold text-slate-400 uppercase tracking-wider">
                  Incident Ref
                </th>
                <th className="text-left px-3 py-2 font-semibold text-slate-400 uppercase tracking-wider">
                  District
                </th>
                <th className="text-left px-3 py-2 font-semibold text-slate-400 uppercase tracking-wider">
                  Sector
                </th>
                <th className="text-left px-3 py-2 font-semibold text-slate-400 uppercase tracking-wider">
                  Description
                </th>
                <th className="text-right px-3 py-2 font-semibold text-slate-400 uppercase tracking-wider">
                  Units
                </th>
                <th className="text-right px-3 py-2 font-semibold text-slate-400 uppercase tracking-wider">
                  Cost (ZAR)
                </th>
                <th className="text-center px-3 py-2 font-semibold text-slate-400 uppercase tracking-wider">
                  Grant
                </th>
                <th className="text-left px-3 py-2 font-semibold text-slate-400 uppercase tracking-wider">
                  Verified By
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {assessments.map((a) => (
                <tr key={a.id} className="hover:bg-slate-800/30">
                  <td className="px-3 py-2 font-mono font-bold text-blue-400">
                    {a.incident_ref || '—'}
                  </td>
                  <td className="px-3 py-2 text-slate-200">{a.district_name || '—'}</td>
                  <td className="px-3 py-2 text-white font-semibold">
                    {SECTOR_LABEL[a.sector] || a.sector}
                  </td>
                  <td className="px-3 py-2 text-slate-300 max-w-xs truncate">
                    {a.infrastructure_description}
                  </td>
                  <td className="px-3 py-2 text-right font-mono text-slate-300">
                    {a.units_damaged}
                  </td>
                  <td className="px-3 py-2 text-right font-mono font-bold text-amber-300">
                    {formatZAR(a.estimated_repair_cost_zar)}
                  </td>
                  <td className="px-3 py-2 text-center">
                    {a.ndmc_grant_eligible ? (
                      <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-[10px] font-bold">
                        <ShieldCheck className="w-3 h-3" /> YES
                      </span>
                    ) : (
                      <span className="px-1.5 py-0.5 rounded bg-slate-700 text-slate-400 text-[10px] font-bold">
                        NO
                      </span>
                    )}
                  </td>
                  <td className="px-3 py-2 text-slate-300">{a.verified_by || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Executive SitRep Print Modal */}
      {showSitRep && (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/80 p-4 overflow-y-auto">
          <div className="w-full max-w-3xl rounded-xl border border-slate-700 bg-white text-slate-900 shadow-2xl my-8 print-card">
            {/* Close Button (screen only) */}
            <div className="no-print flex items-center justify-between px-6 py-3 border-b border-slate-200">
              <span className="text-xs font-semibold text-slate-500">
                Print-ready SitRep for PDMC Head, HOD & MEC
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Print
                </button>
                <button
                  type="button"
                  onClick={() => setShowSitRep(false)}
                  className="p-1.5 rounded hover:bg-slate-100 text-slate-500"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* SitRep Content */}
            <div className="px-8 py-6 space-y-5 text-sm">
              {/* Letterhead */}
              <div className="flex items-center gap-4 pb-4 border-b-2 border-slate-300">
                <PdmcEmblem className="w-14 h-14" />
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-widest text-blue-700">
                    Northern Cape Province — Department of Co-operative Governance,
                    Human Settlements & Traditional Affairs (CoGHSTA)
                  </p>
                  <h1 className="text-lg font-bold text-slate-900">
                    Provincial Disaster Management Centre (PDMC)
                  </h1>
                  <p className="text-xs text-slate-500">
                    Disaster Management Act 57 of 2002 — Executive Situation Report
                  </p>
                </div>
              </div>

              {/* Report Title */}
              <div className="text-center space-y-1">
                <h2 className="text-base font-bold text-slate-900 uppercase">
                  Executive SitRep & NDMC Loss/Damage Grant Submission
                </h2>
                <p className="text-xs text-slate-500">
                  Generated:{' '}
                  {new Intl.DateTimeFormat('en-ZA', {
                    timeZone: 'Africa/Johannesburg',
                    dateStyle: 'long',
                    timeStyle: 'short',
                  }).format(new Date())}{' '}
                  SAST
                </p>
              </div>

              {/* Summary Box */}
              <div className="grid grid-cols-3 gap-4 p-4 bg-slate-50 rounded-lg border border-slate-200">
                <div>
                  <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                    Active Incidents
                  </p>
                  <p className="text-xl font-bold font-mono text-slate-900">
                    {incidents.filter((i) => i.status !== 'RECOVERY').length}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                    Displaced Persons
                  </p>
                  <p className="text-xl font-bold font-mono text-slate-900">
                    {incidents
                      .reduce((s, i) => s + (i.displaced_persons || 0), 0)
                      .toLocaleString('en-ZA')}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] uppercase font-bold text-red-600 tracking-wider">
                    Total Infrastructure Damage
                  </p>
                  <p className="text-xl font-bold font-mono text-red-700">
                    {formatZAR(grandTotal)}
                  </p>
                </div>
              </div>

              {/* Sectoral Breakdown */}
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                  NDMC Sectoral Loss & Damage Summary
                </h3>
                <table className="w-full text-xs border border-slate-200">
                  <thead>
                    <tr className="bg-slate-100 border-b border-slate-200">
                      <th className="text-left px-3 py-2 font-bold text-slate-700">Sector</th>
                      <th className="text-right px-3 py-2 font-bold text-slate-700">
                        Assessments
                      </th>
                      <th className="text-right px-3 py-2 font-bold text-slate-700">
                        Units Damaged
                      </th>
                      <th className="text-right px-3 py-2 font-bold text-slate-700">
                        Est. Repair (ZAR)
                      </th>
                      <th className="text-center px-3 py-2 font-bold text-slate-700">
                        Grant Eligible
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {ALL_SECTORS.map((sector) => {
                      const data = sectorTotals.get(sector)!;
                      return (
                        <tr key={sector}>
                          <td className="px-3 py-1.5 font-semibold">{SECTOR_LABEL[sector]}</td>
                          <td className="px-3 py-1.5 text-right font-mono">{data.count}</td>
                          <td className="px-3 py-1.5 text-right font-mono">{data.units}</td>
                          <td className="px-3 py-1.5 text-right font-mono font-bold">
                            {formatZAR(data.cost)}
                          </td>
                          <td className="px-3 py-1.5 text-center font-mono">
                            {data.grantEligible}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot>
                    <tr className="font-bold border-t-2 border-slate-300 bg-slate-50">
                      <td className="px-3 py-2">PROVINCIAL TOTAL</td>
                      <td className="px-3 py-2 text-right font-mono">{assessments.length}</td>
                      <td className="px-3 py-2 text-right font-mono">
                        {assessments.reduce((s, a) => s + a.units_damaged, 0)}
                      </td>
                      <td className="px-3 py-2 text-right font-mono text-red-700">
                        {formatZAR(grandTotal)}
                      </td>
                      <td className="px-3 py-2 text-center font-mono">
                        {assessments.filter((a) => a.ndmc_grant_eligible).length}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>

              {/* Grant Summary */}
              <div className="p-4 rounded-lg border border-emerald-200 bg-emerald-50 space-y-1">
                <p className="text-xs font-bold text-emerald-800 uppercase tracking-wider">
                  NDMC Emergency Grant Application Summary
                </p>
                <p className="text-sm text-slate-700">
                  Total Grant-Eligible Infrastructure Repair:{' '}
                  <strong className="text-emerald-700 font-mono">
                    {formatZAR(grantEligibleTotal)}
                  </strong>
                </p>
                <p className="text-xs text-slate-500">
                  Classification criteria per National Treasury Circular, Municipal Fiscal Powers and
                  Functions Act, and Disaster Management Act 57 of 2002.
                </p>
              </div>

              {/* Signature Block */}
              <div className="grid grid-cols-3 gap-6 pt-6 border-t border-slate-200">
                <div className="space-y-6">
                  <div className="border-b border-slate-400 w-full" />
                  <p className="text-[11px] text-slate-500">
                    <strong>Head: PDMC</strong>
                    <br />
                    Northern Cape Province
                  </p>
                </div>
                <div className="space-y-6">
                  <div className="border-b border-slate-400 w-full" />
                  <p className="text-[11px] text-slate-500">
                    <strong>HOD: CoGHSTA</strong>
                    <br />
                    Northern Cape Province
                  </p>
                </div>
                <div className="space-y-6">
                  <div className="border-b border-slate-400 w-full" />
                  <p className="text-[11px] text-slate-500">
                    <strong>MEC: CoGHSTA</strong>
                    <br />
                    Northern Cape Province
                  </p>
                </div>
              </div>

              {/* Footer */}
              <p className="text-center text-[10px] text-slate-400 pt-4 border-t border-slate-200">
                Northern Cape CoGHSTA PDMC — Developed by Boraine Tech (Pty) Ltd (Kimberley) •
                NDMF & DMA 57 of 2002 Compliant • 24/7 Provincial JOC: 0800 204 911
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
