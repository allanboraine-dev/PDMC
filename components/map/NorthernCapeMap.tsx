'use client';

import React, { useMemo, useState } from 'react';
import {
  Circle,
  MapContainer,
  Marker,
  Popup,
  TileLayer,
} from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Layers, MapPin, Navigation, Package, ShieldAlert } from 'lucide-react';
import { District, Incident, IncidentSeverity, ReliefResource } from '@/lib/types';
import { formatSAST, formatZAR } from '@/lib/nc-data';

interface NorthernCapeMapProps {
  incidents: Incident[];
  districts: District[];
  resources: ReliefResource[];
  selectedDistrictId: string;
  canDispatch?: boolean;
  onSelectDistrict: (districtId: string) => void;
  onDispatchIncident: (incidentId: string) => void;
}

const SEVERITY_COLORS: Record<IncidentSeverity, string> = {
  DISASTER_DECLARED: '#DC2626',
  SEVERE: '#EA580C',
  MODERATE: '#D97706',
  LOW: '#16A34A',
};

function createIncidentIcon(severity: IncidentSeverity): L.DivIcon {
  const color = SEVERITY_COLORS[severity] || '#D97706';
  const isCritical = severity === 'DISASTER_DECLARED' || severity === 'SEVERE';

  const html = `
    <div style="position:relative;width:32px;height:32px;display:flex;align-items:center;justify-content:center;">
      ${
        isCritical
          ? `<svg class="joc-marker-pulse" width="32" height="32" viewBox="0 0 32 32" style="position:absolute;inset:0;">
              <circle cx="16" cy="16" r="13" fill="${color}" fill-opacity="0.35" stroke="${color}" stroke-width="1.5"/>
            </svg>`
          : ''
      }
      <svg width="22" height="22" viewBox="0 0 24 24" style="position:relative;filter:drop-shadow(0 2px 4px rgba(0,0,0,0.65));">
        <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z" fill="${color}" stroke="#ffffff" stroke-width="1.8"/>
        <circle cx="12" cy="9" r="2.8" fill="#ffffff"/>
      </svg>
    </div>
  `;

  return L.divIcon({
    html,
    className: '',
    iconSize: [32, 32],
    iconAnchor: [16, 28],
    popupAnchor: [0, -24],
  });
}

function createWarehouseIcon(): L.DivIcon {
  const html = `
    <div style="width:24px;height:24px;display:flex;align-items:center;justify-content:center;background:#1E3A8A;border:2px solid #93C5FD;border-radius:6px;box-shadow:0 2px 6px rgba(0,0,0,0.6);">
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/>
      </svg>
    </div>
  `;
  return L.divIcon({
    html,
    className: '',
    iconSize: [24, 24],
    iconAnchor: [12, 12],
    popupAnchor: [0, -12],
  });
}

const HIGH_RISK_ZONES = [
  {
    id: 'zone-orange-river',
    name: 'Orange River Floodplain Corridor (Upington — Kakamas)',
    lat: -28.62,
    lng: 20.92,
    radius: 48000,
    color: '#3B82F6',
    risk: 'Seasonal Riverine Flood Zone',
  },
  {
    id: 'zone-karoo-fire',
    name: 'Upper Karoo High FDI Veldfire Belt (De Aar — Britstown)',
    lat: -30.58,
    lng: 23.75,
    radius: 55000,
    color: '#F97316',
    risk: 'Elevated Veldfire Danger Zone',
  },
];

export default function NorthernCapeMap({
  incidents,
  districts,
  resources,
  selectedDistrictId,
  canDispatch = false,
  onSelectDistrict,
  onDispatchIncident,
}: NorthernCapeMapProps) {
  const [showIncidents, setShowIncidents] = useState(true);
  const [showWarehouses, setShowWarehouses] = useState(true);
  const [showHazardZones, setShowHazardZones] = useState(true);
  const [tileTheme, setTileTheme] = useState<'dark' | 'light'>('light');

  const filteredIncidents = useMemo(() => {
    if (selectedDistrictId === 'ALL') return incidents;
    return incidents.filter((inc) => inc.district_id === selectedDistrictId);
  }, [incidents, selectedDistrictId]);

  const warehouseHubs = useMemo(() => {
    const byDistrict = new Map<string, { district: District; count: number }>();
    districts.forEach((d) => {
      const items = resources.filter((r) => r.district_id === d.id);
      if (items.length > 0) {
        byDistrict.set(d.id, {
          district: d,
          count: items.reduce((sum, item) => sum + item.quantity_available, 0),
        });
      }
    });
    return Array.from(byDistrict.values());
  }, [districts, resources]);

  const tileUrl = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';

  return (
    <div className="space-y-3">
      {/* District Filter Pills + Layer Toggles */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => onSelectDistrict('ALL')}
            className={`px-2.5 py-1 rounded-full text-xs font-semibold border transition-colors ${
              selectedDistrictId === 'ALL'
                ? 'bg-[#1E3A8A] text-white border-blue-400'
                : 'bg-slate-900 text-slate-300 border-slate-700 hover:bg-slate-800'
            }`}
          >
            All 5 Districts ({incidents.length})
          </button>
          {districts.map((d) => (
            <button
              key={d.id}
              type="button"
              onClick={() => onSelectDistrict(d.id)}
              className={`px-2.5 py-1 rounded-full text-xs font-semibold border transition-colors ${
                selectedDistrictId === d.id
                  ? 'bg-[#1E3A8A] text-white border-blue-400'
                  : 'bg-slate-900 text-slate-300 border-slate-700 hover:bg-slate-800'
              }`}
            >
              {d.name}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <button
            type="button"
            onClick={() => setShowIncidents((v) => !v)}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md border font-medium ${
              showIncidents
                ? 'bg-red-500/15 border-red-500/40 text-red-300'
                : 'bg-slate-900 border-slate-700 text-slate-400'
            }`}
          >
            <MapPin className="w-3.5 h-3.5" />
            Incidents
          </button>
          <button
            type="button"
            onClick={() => setShowWarehouses((v) => !v)}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md border font-medium ${
              showWarehouses
                ? 'bg-blue-500/15 border-blue-500/40 text-blue-300'
                : 'bg-slate-900 border-slate-700 text-slate-400'
            }`}
          >
            <Package className="w-3.5 h-3.5" />
            Warehouses
          </button>
          <button
            type="button"
            onClick={() => setShowHazardZones((v) => !v)}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md border font-medium ${
              showHazardZones
                ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                : 'bg-slate-900 border-slate-700 text-slate-400'
            }`}
          >
            <ShieldAlert className="w-3.5 h-3.5" />
            Risk Zones
          </button>
          <button
            type="button"
            onClick={() => setTileTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800"
          >
            <Layers className="w-3.5 h-3.5" />
            {tileTheme === 'dark' ? 'Dark GIS' : 'Street OSM'}
          </button>
        </div>
      </div>

      {/* Explicit Height GIS Map Wrapper */}
      <div
        className={`h-[520px] lg:h-[620px] w-full relative z-0 overflow-hidden rounded-xl border border-slate-700 bg-slate-900 ${
          tileTheme === 'dark' ? 'gis-dark-tiles' : ''
        }`}
      >
        <MapContainer
          center={[-29.0467, 21.8569]}
          zoom={6}
          scrollWheelZoom={true}
          className="h-full w-full"
        >
          <TileLayer
            attribution="&copy; OpenStreetMap contributors"
            url={tileUrl}
          />

          {showHazardZones &&
            HIGH_RISK_ZONES.map((zone) => (
              <Circle
                key={zone.id}
                center={[zone.lat, zone.lng]}
                radius={zone.radius}
                pathOptions={{
                  color: zone.color,
                  fillColor: zone.color,
                  fillOpacity: 0.14,
                  weight: 1.5,
                  dashArray: '6 6',
                }}
              >
                <Popup>
                  <div className="min-w-[210px] space-y-1">
                    <p className="text-xs font-bold text-amber-300 uppercase">{zone.risk}</p>
                    <p className="text-sm font-semibold text-white">{zone.name}</p>
                  </div>
                </Popup>
              </Circle>
            ))}

          {showWarehouses &&
            warehouseHubs.map(({ district, count }) => (
              <Marker
                key={`wh-${district.id}`}
                position={[district.center_lat + 0.08, district.center_lng + 0.08]}
                icon={createWarehouseIcon()}
              >
                <Popup>
                  <div className="min-w-[220px] space-y-1.5">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-blue-400">
                      PDMC Relief Warehouse
                    </p>
                    <p className="text-sm font-bold text-white">{district.name} Hub</p>
                    <p className="text-xs text-slate-300">
                      Available Stock: <span className="font-mono font-bold text-emerald-400">{count}</span> units
                    </p>
                    <p className="text-[11px] text-slate-400">{district.head_of_centre}</p>
                  </div>
                </Popup>
              </Marker>
            ))}

          {showIncidents &&
            filteredIncidents.map((inc) => (
              <Marker
                key={inc.id}
                position={[inc.latitude, inc.longitude]}
                icon={createIncidentIcon(inc.severity)}
              >
                <Popup maxWidth={300}>
                  <div className="w-[260px] space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] font-bold text-blue-400">
                        {inc.reference_code}
                      </span>
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-red-500/20 text-red-300 border border-red-500/40">
                        {inc.severity.replace('_', ' ')}
                      </span>
                    </div>

                    {inc.evidence_urls?.[0] && (
                      <div className="aspect-video w-full relative overflow-hidden rounded-lg bg-slate-800 border border-slate-700">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={inc.evidence_urls[0]}
                          alt={inc.title}
                          className="w-full h-full object-cover block"
                        />
                      </div>
                    )}

                    <p className="text-xs font-bold text-white leading-snug">{inc.title}</p>
                    <div className="grid grid-cols-2 gap-1.5 text-[11px] bg-slate-800/80 p-2 rounded border border-slate-700">
                      <div>
                        <span className="text-slate-400 block">Municipality</span>
                        <span className="font-semibold text-slate-200">{inc.municipality}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block">Est. Damage</span>
                        <span className="font-mono font-bold text-amber-300">
                          {formatZAR(inc.estimated_damage_zar)}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-[10px] font-mono text-slate-400">
                        {formatSAST(inc.created_at)}
                      </span>
                      {canDispatch && (
                        <button
                          type="button"
                          onClick={() => onDispatchIncident(inc.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#1E3A8A] hover:bg-blue-700 text-white text-[11px] font-semibold"
                        >
                          <Navigation className="w-3 h-3" />
                          Quick Dispatch
                        </button>
                      )}
                    </div>
                  </div>
                </Popup>
              </Marker>
            ))}
        </MapContainer>
      </div>
    </div>
  );
}
