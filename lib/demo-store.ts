import {
  District,
  EarlyWarning,
  Incident,
  IncidentStatus,
  JocStatus,
  LossDamageAssessment,
  ReliefDispatch,
  ReliefResource,
} from './types';
import {
  SEED_ASSESSMENTS,
  SEED_DISPATCHES,
  SEED_DISTRICTS,
  SEED_EARLY_WARNINGS,
  SEED_INCIDENTS,
  SEED_RELIEF_RESOURCES,
} from './nc-data';
import { isDemoMode, supabase } from './supabase';

const STORAGE_KEYS = {
  DISTRICTS: 'nc_pdmc_districts_v1',
  INCIDENTS: 'nc_pdmc_incidents_v1',
  RESOURCES: 'nc_pdmc_resources_v1',
  DISPATCHES: 'nc_pdmc_dispatches_v1',
  WARNINGS: 'nc_pdmc_warnings_v1',
  ASSESSMENTS: 'nc_pdmc_assessments_v1',
  PROVINCIAL_JOC: 'nc_pdmc_provincial_joc_v1',
};

function readLocal<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeLocal<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors in demo mode
  }
}

export async function fetchDistricts(): Promise<District[]> {
  if (!isDemoMode && supabase) {
    const { data, error } = await supabase.from('districts').select('*').order('name');
    if (!error && data && data.length > 0) return data as District[];
  }
  return readLocal<District[]>(STORAGE_KEYS.DISTRICTS, SEED_DISTRICTS);
}

export async function updateDistrictJoc(districtId: string, status: JocStatus): Promise<District[]> {
  if (!isDemoMode && supabase) {
    await supabase.from('districts').update({ joc_status: status }).eq('id', districtId);
  }
  const current = readLocal<District[]>(STORAGE_KEYS.DISTRICTS, SEED_DISTRICTS);
  const updated = current.map((d) => (d.id === districtId ? { ...d, joc_status: status } : d));
  writeLocal(STORAGE_KEYS.DISTRICTS, updated);
  return updated;
}

export function getProvincialJocStatus(): JocStatus {
  return readLocal<JocStatus>(STORAGE_KEYS.PROVINCIAL_JOC, 'AMBER_WATCH');
}

export function setProvincialJocStatus(status: JocStatus): void {
  writeLocal(STORAGE_KEYS.PROVINCIAL_JOC, status);
}

export async function fetchIncidents(): Promise<Incident[]> {
  const districts = await fetchDistricts();
  const districtMap = new Map(districts.map((d) => [d.id, d.name]));

  if (!isDemoMode && supabase) {
    const { data, error } = await supabase
      .from('incidents')
      .select('*')
      .order('created_at', { ascending: false });
    if (!error && data) {
      return (data as Incident[]).map((inc) => ({
        ...inc,
        district_name: inc.district_name || districtMap.get(inc.district_id) || 'Northern Cape',
      }));
    }
  }
  const local = readLocal<Incident[]>(STORAGE_KEYS.INCIDENTS, SEED_INCIDENTS);
  return local.map((inc) => ({
    ...inc,
    district_name: inc.district_name || districtMap.get(inc.district_id) || 'Northern Cape',
  }));
}

export async function createIncident(
  incident: Omit<Incident, 'id' | 'created_at' | 'updated_at'>
): Promise<Incident> {
  const now = new Date().toISOString();
  const districts = await fetchDistricts();
  const districtName = districts.find((d) => d.id === incident.district_id)?.name || 'Northern Cape';

  if (!isDemoMode && supabase) {
    const { data, error } = await supabase
      .from('incidents')
      .insert({
        reference_code: incident.reference_code,
        title: incident.title,
        hazard_type: incident.hazard_type,
        severity: incident.severity,
        status: incident.status,
        district_id: incident.district_id,
        municipality: incident.municipality,
        ward: incident.ward,
        latitude: incident.latitude,
        longitude: incident.longitude,
        affected_households: incident.affected_households,
        displaced_persons: incident.displaced_persons,
        fatalities: incident.fatalities,
        injuries: incident.injuries,
        estimated_damage_zar: incident.estimated_damage_zar,
        description: incident.description,
        evidence_urls: incident.evidence_urls,
        reporter_name: incident.reporter_name,
        is_offline_synced: incident.is_offline_synced,
      })
      .select()
      .single();
    if (!error && data) {
      return { ...(data as Incident), district_name: districtName };
    }
  }

  const created: Incident = {
    ...incident,
    id: crypto.randomUUID(),
    district_name: districtName,
    created_at: now,
    updated_at: now,
  };
  const existing = readLocal<Incident[]>(STORAGE_KEYS.INCIDENTS, SEED_INCIDENTS);
  writeLocal(STORAGE_KEYS.INCIDENTS, [created, ...existing]);
  return created;
}

export async function updateIncidentStatus(
  incidentId: string,
  status: IncidentStatus
): Promise<Incident[]> {
  if (!isDemoMode && supabase) {
    await supabase.from('incidents').update({ status }).eq('id', incidentId);
  }
  const existing = readLocal<Incident[]>(STORAGE_KEYS.INCIDENTS, SEED_INCIDENTS);
  const updated = existing.map((inc) =>
    inc.id === incidentId ? { ...inc, status, updated_at: new Date().toISOString() } : inc
  );
  writeLocal(STORAGE_KEYS.INCIDENTS, updated);
  return updated;
}

export async function fetchReliefResources(): Promise<ReliefResource[]> {
  if (!isDemoMode && supabase) {
    const { data, error } = await supabase.from('relief_resources').select('*');
    if (!error && data && data.length > 0) return data as ReliefResource[];
  }
  return readLocal<ReliefResource[]>(STORAGE_KEYS.RESOURCES, SEED_RELIEF_RESOURCES);
}

export async function fetchDispatches(): Promise<ReliefDispatch[]> {
  return readLocal<ReliefDispatch[]>(STORAGE_KEYS.DISPATCHES, SEED_DISPATCHES);
}

export async function allocateReliefStock(params: {
  resourceId: string;
  incidentId: string;
  incidentRef: string;
  quantity: number;
  dispatchedBy: string;
  notes: string;
}): Promise<{ resources: ReliefResource[]; dispatches: ReliefDispatch[] }> {
  const resources = readLocal<ReliefResource[]>(STORAGE_KEYS.RESOURCES, SEED_RELIEF_RESOURCES);
  const target = resources.find((r) => r.id === params.resourceId);
  if (!target) {
    throw new Error('Resource not found');
  }
  if (params.quantity <= 0 || params.quantity > target.quantity_available) {
    throw new Error('Invalid dispatch quantity');
  }

  const updatedResources = resources.map((r) =>
    r.id === params.resourceId
      ? {
          ...r,
          quantity_available: r.quantity_available - params.quantity,
          quantity_allocated: r.quantity_allocated + params.quantity,
          last_audited_at: new Date().toISOString(),
        }
      : r
  );

  if (!isDemoMode && supabase) {
    await supabase
      .from('relief_resources')
      .update({
        quantity_available: target.quantity_available - params.quantity,
        quantity_allocated: target.quantity_allocated + params.quantity,
      })
      .eq('id', params.resourceId);
    await supabase.from('relief_dispatches').insert({
      resource_id: params.resourceId,
      incident_id: params.incidentId,
      quantity_dispatched: params.quantity,
      dispatched_by: params.dispatchedBy,
      notes: params.notes,
    });
  }

  const newDispatch: ReliefDispatch = {
    id: crypto.randomUUID(),
    resource_id: params.resourceId,
    warehouse_name: target.warehouse_name,
    item_category: target.item_category,
    incident_id: params.incidentId,
    incident_ref: params.incidentRef,
    quantity_dispatched: params.quantity,
    dispatched_by: params.dispatchedBy,
    notes: params.notes,
    dispatched_at: new Date().toISOString(),
  };

  const dispatches = [
    newDispatch,
    ...readLocal<ReliefDispatch[]>(STORAGE_KEYS.DISPATCHES, SEED_DISPATCHES),
  ];

  writeLocal(STORAGE_KEYS.RESOURCES, updatedResources);
  writeLocal(STORAGE_KEYS.DISPATCHES, dispatches);

  return { resources: updatedResources, dispatches };
}

export async function fetchEarlyWarnings(): Promise<EarlyWarning[]> {
  if (!isDemoMode && supabase) {
    const { data, error } = await supabase
      .from('early_warnings')
      .select('*')
      .order('created_at', { ascending: false });
    if (!error && data && data.length > 0) return data as EarlyWarning[];
  }
  return readLocal<EarlyWarning[]>(STORAGE_KEYS.WARNINGS, SEED_EARLY_WARNINGS);
}

export async function createEarlyWarning(
  warning: Omit<EarlyWarning, 'id' | 'created_at'>
): Promise<EarlyWarning[]> {
  if (!isDemoMode && supabase) {
    await supabase.from('early_warnings').insert(warning);
  }
  const created: EarlyWarning = {
    ...warning,
    id: crypto.randomUUID(),
    created_at: new Date().toISOString(),
  };
  const existing = readLocal<EarlyWarning[]>(STORAGE_KEYS.WARNINGS, SEED_EARLY_WARNINGS);
  const updated = [created, ...existing];
  writeLocal(STORAGE_KEYS.WARNINGS, updated);
  return updated;
}

export async function fetchAssessments(): Promise<LossDamageAssessment[]> {
  if (!isDemoMode && supabase) {
    const { data, error } = await supabase
      .from('loss_damage_assessments')
      .select('*')
      .order('created_at', { ascending: false });
    if (!error && data && data.length > 0) return data as LossDamageAssessment[];
  }
  return readLocal<LossDamageAssessment[]>(STORAGE_KEYS.ASSESSMENTS, SEED_ASSESSMENTS);
}

export async function createAssessment(
  assessment: Omit<LossDamageAssessment, 'id' | 'created_at'>
): Promise<LossDamageAssessment[]> {
  if (!isDemoMode && supabase) {
    await supabase.from('loss_damage_assessments').insert({
      incident_id: assessment.incident_id,
      sector: assessment.sector,
      infrastructure_description: assessment.infrastructure_description,
      units_damaged: assessment.units_damaged,
      estimated_repair_cost_zar: assessment.estimated_repair_cost_zar,
      ndmc_grant_eligible: assessment.ndmc_grant_eligible,
      verified_by: assessment.verified_by,
    });
  }
  const created: LossDamageAssessment = {
    ...assessment,
    id: crypto.randomUUID(),
    created_at: new Date().toISOString(),
  };
  const existing = readLocal<LossDamageAssessment[]>(STORAGE_KEYS.ASSESSMENTS, SEED_ASSESSMENTS);
  const updated = [created, ...existing];
  writeLocal(STORAGE_KEYS.ASSESSMENTS, updated);
  return updated;
}
