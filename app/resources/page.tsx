'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Box,
  CheckCircle2,
  ChevronDown,
  ClipboardList,
  Loader2,
  Package,
  Truck,
  X,
} from 'lucide-react';
import {
  allocateReliefStock,
  fetchDispatches,
  fetchIncidents,
  fetchReliefResources,
} from '@/lib/demo-store';
import { formatSAST, formatZAR, SEED_DISTRICTS } from '@/lib/nc-data';
import { Incident, ReliefDispatch, ReliefResource } from '@/lib/types';
import { useAuth } from '@/components/auth/AuthProvider';

const CATEGORY_LABEL: Record<string, string> = {
  TENTS: '⛺ Family Tents',
  FOOD_PARCELS: '📦 Food Parcels',
  BLANKETS: '🧣 Blankets',
  WATER_TANKERS: '🚰 Water Tankers',
  FIRE_TRUCKS: '🚒 Fire Trucks',
  MOBILE_PUMPS: '💧 Mobile Pumps',
};

export default function ResourcesPage() {
  const { canManageJoc } = useAuth();
  const [resources, setResources] = useState<ReliefResource[]>([]);
  const [dispatches, setDispatches] = useState<ReliefDispatch[]>([]);
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [allocModal, setAllocModal] = useState<ReliefResource | null>(null);
  const [allocIncidentId, setAllocIncidentId] = useState('');
  const [allocQty, setAllocQty] = useState(1);
  const [allocBy, setAllocBy] = useState('');
  const [allocNotes, setAllocNotes] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchReliefResources().then(setResources);
    fetchDispatches().then(setDispatches);
    fetchIncidents().then(setIncidents);
  }, []);

  const notify = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 4000);
  };

  const activeIncidents = useMemo(
    () => incidents.filter((i) => i.status !== 'RECOVERY'),
    [incidents]
  );

  const byDistrict = useMemo(() => {
    const map = new Map<string, ReliefResource[]>();
    for (const r of resources) {
      const dName =
        r.district_name ||
        SEED_DISTRICTS.find((d) => d.id === r.district_id)?.name ||
        'Unknown';
      if (!map.has(dName)) map.set(dName, []);
      map.get(dName)!.push(r);
    }
    return map;
  }, [resources]);

  const handleAllocate = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (!allocModal || !allocIncidentId || allocQty <= 0 || !allocBy) return;
      setLoading(true);
      try {
        const inc = incidents.find((i) => i.id === allocIncidentId);
        const result = await allocateReliefStock({
          resourceId: allocModal.id,
          incidentId: allocIncidentId,
          incidentRef: inc?.reference_code || '',
          quantity: allocQty,
          dispatchedBy: allocBy,
          notes: allocNotes,
        });
        setResources(result.resources);
        setDispatches(result.dispatches);
        setAllocModal(null);
        notify(
          `${allocQty} ${allocModal.unit} dispatched from ${allocModal.warehouse_name}`
        );
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Allocation failed';
        notify(`Error: ${msg}`);
      }
      setLoading(false);
    },
    [allocModal, allocIncidentId, allocQty, allocBy, allocNotes, incidents]
  );

  return (
    <div className="space-y-5">
      {toastMsg && (
        <div className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-lg bg-emerald-600 border border-emerald-400 text-white text-xs font-semibold shadow-xl flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" /> {toastMsg}
        </div>
      )}

      {/* Header */}
      <section className="rounded-xl border border-slate-800 bg-[#0F172A] p-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-lg bg-blue-500/15 border border-blue-500/30">
            <Package className="w-5 h-5 text-blue-400" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-white">
              Relief Stock & Fleet Logistics
            </h1>
            <p className="text-xs text-slate-400">
              Provincial warehouse inventory, dispatch tracking & allocation audit trail
            </p>
          </div>
        </div>
      </section>

      {/* Inventory Matrix by District */}
      <section className="space-y-4">
        {Array.from(byDistrict.entries()).map(([districtName, items]) => (
          <div
            key={districtName}
            className="rounded-xl border border-slate-800 bg-[#0F172A] overflow-hidden"
          >
            <div className="px-4 py-3 border-b border-slate-800 bg-slate-900/60">
              <h2 className="text-sm font-bold text-white flex items-center gap-2">
                <Box className="w-4 h-4 text-blue-400" />
                {items[0]?.warehouse_name || districtName}
                <span className="text-[10px] font-mono text-slate-400 ml-2">
                  ({districtName} District)
                </span>
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-slate-900/40 border-b border-slate-800">
                    <th className="text-left px-4 py-2.5 font-semibold text-slate-400 uppercase tracking-wider">
                      Item Category
                    </th>
                    <th className="text-right px-4 py-2.5 font-semibold text-slate-400 uppercase tracking-wider">
                      Available
                    </th>
                    <th className="text-right px-4 py-2.5 font-semibold text-slate-400 uppercase tracking-wider">
                      Allocated
                    </th>
                    <th className="text-left px-4 py-2.5 font-semibold text-slate-400 uppercase tracking-wider">
                      Unit
                    </th>
                    <th className="text-right px-4 py-2.5 font-semibold text-slate-400 uppercase tracking-wider">
                      Last Audited
                    </th>
                    <th className="text-right px-4 py-2.5 font-semibold text-slate-400 uppercase tracking-wider">
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {items.map((r) => {
                    const lowStock = r.quantity_available <= r.quantity_allocated;
                    return (
                      <tr
                        key={r.id}
                        className={`hover:bg-slate-800/30 ${
                          lowStock ? 'bg-red-500/5' : ''
                        }`}
                      >
                        <td className="px-4 py-2.5 font-semibold text-white">
                          {CATEGORY_LABEL[r.item_category] || r.item_category}
                          {lowStock && (
                            <span className="ml-2 px-1.5 py-0.5 rounded text-[9px] font-bold bg-red-500/20 text-red-300 border border-red-500/40">
                              LOW
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono font-bold text-emerald-400">
                          {r.quantity_available}
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono font-bold text-amber-300">
                          {r.quantity_allocated}
                        </td>
                        <td className="px-4 py-2.5 text-slate-300">{r.unit}</td>
                        <td className="px-4 py-2.5 text-right font-mono text-slate-400">
                          {formatSAST(r.last_audited_at)}
                        </td>
                        <td className="px-4 py-2.5 text-right">
                          {canManageJoc ? (
                            <button
                              type="button"
                              onClick={() => {
                                setAllocModal(r);
                                setAllocQty(1);
                                setAllocIncidentId('');
                                setAllocBy('');
                                setAllocNotes('');
                              }}
                              disabled={r.quantity_available === 0}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#1E3A8A] hover:bg-blue-700 disabled:opacity-40 text-white text-[11px] font-semibold"
                            >
                              <Truck className="w-3 h-3" />
                              Allocate
                            </button>
                          ) : (
                            <span className="text-[11px] text-slate-500">View only</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        ))}
      </section>

      {/* Dispatch Audit Trail */}
      <section className="rounded-xl border border-slate-800 bg-[#0F172A] p-4 space-y-3">
        <h2 className="text-sm font-bold text-white uppercase tracking-wide flex items-center gap-2">
          <ClipboardList className="w-4 h-4 text-amber-400" />
          Dispatch Audit Trail
        </h2>
        {dispatches.length === 0 ? (
          <p className="text-xs text-slate-500 py-4 text-center">
            No dispatches recorded yet. Allocate stock to an incident above.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-slate-900/40 border-b border-slate-800">
                  <th className="text-left px-3 py-2 font-semibold text-slate-400 uppercase tracking-wider">
                    Incident Ref
                  </th>
                  <th className="text-left px-3 py-2 font-semibold text-slate-400 uppercase tracking-wider">
                    Warehouse
                  </th>
                  <th className="text-left px-3 py-2 font-semibold text-slate-400 uppercase tracking-wider">
                    Item
                  </th>
                  <th className="text-right px-3 py-2 font-semibold text-slate-400 uppercase tracking-wider">
                    Qty
                  </th>
                  <th className="text-left px-3 py-2 font-semibold text-slate-400 uppercase tracking-wider">
                    By
                  </th>
                  <th className="text-right px-3 py-2 font-semibold text-slate-400 uppercase tracking-wider">
                    Time
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {dispatches.map((d) => (
                  <tr key={d.id} className="hover:bg-slate-800/30">
                    <td className="px-3 py-2 font-mono font-bold text-blue-400">
                      {d.incident_ref}
                    </td>
                    <td className="px-3 py-2 text-slate-200">{d.warehouse_name}</td>
                    <td className="px-3 py-2 text-white font-semibold">
                      {CATEGORY_LABEL[d.item_category] || d.item_category}
                    </td>
                    <td className="px-3 py-2 text-right font-mono font-bold text-amber-300">
                      {d.quantity_dispatched}
                    </td>
                    <td className="px-3 py-2 text-slate-300">{d.dispatched_by}</td>
                    <td className="px-3 py-2 text-right font-mono text-slate-400">
                      {formatSAST(d.dispatched_at)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Allocation Modal */}
      {allocModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-md rounded-xl border border-slate-700 bg-[#0F172A] shadow-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-white flex items-center gap-2">
                <Truck className="w-4 h-4 text-blue-400" />
                Allocate to Incident
              </h2>
              <button
                type="button"
                onClick={() => setAllocModal(null)}
                className="p-1 rounded hover:bg-slate-800 text-slate-400"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="text-xs space-y-1 bg-slate-900 rounded-lg p-3 border border-slate-800">
              <p className="text-slate-400">
                From:{' '}
                <span className="text-white font-semibold">{allocModal.warehouse_name}</span>
              </p>
              <p className="text-slate-400">
                Item:{' '}
                <span className="text-white font-semibold">
                  {CATEGORY_LABEL[allocModal.item_category]}
                </span>
              </p>
              <p className="text-slate-400">
                Available:{' '}
                <span className="font-mono font-bold text-emerald-400">
                  {allocModal.quantity_available}
                </span>{' '}
                {allocModal.unit}
              </p>
            </div>

            <form onSubmit={handleAllocate} className="space-y-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-300">Target Incident</label>
                <div className="relative">
                  <select
                    value={allocIncidentId}
                    onChange={(e) => setAllocIncidentId(e.target.value)}
                    required
                    className="w-full appearance-none bg-slate-900 border border-slate-700 rounded-lg px-3 py-2.5 text-sm text-white focus:border-blue-500 outline-none pr-8"
                  >
                    <option value="">Select incident...</option>
                    {activeIncidents.map((inc) => (
                      <option key={inc.id} value={inc.id}>
                        {inc.reference_code} — {inc.municipality}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="absolute right-2.5 top-3 w-4 h-4 text-slate-400 pointer-events-none" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-300">Quantity</label>
                  <input
                    type="number"
                    value={allocQty}
                    min={1}
                    max={allocModal.quantity_available}
                    onChange={(e) => setAllocQty(Number(e.target.value))}
                    required
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2.5 text-sm font-mono text-white focus:border-blue-500 outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-300">Dispatched By</label>
                  <input
                    type="text"
                    value={allocBy}
                    onChange={(e) => setAllocBy(e.target.value)}
                    required
                    placeholder="Officer name"
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-blue-500 outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-300">Notes</label>
                <input
                  type="text"
                  value={allocNotes}
                  onChange={(e) => setAllocNotes(e.target.value)}
                  placeholder="Delivery staging point or comments"
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-blue-500 outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#1E3A8A] hover:bg-blue-700 disabled:opacity-60 text-white text-sm font-bold"
              >
                {loading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <ArrowRight className="w-4 h-4" />
                )}
                Confirm Dispatch
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
