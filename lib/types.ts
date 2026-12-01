export type UserRole =
  | 'provincial_admin'
  | 'district_officer'
  | 'field_responder'
  | 'public_reporter';

export type JocStatus = 'GREEN_NORMAL' | 'AMBER_WATCH' | 'RED_ACTIVATED';

export type HazardType =
  | 'FLOOD'
  | 'VELDFIRE'
  | 'DROUGHT'
  | 'INFRASTRUCTURE_COLLAPSE'
  | 'SEVERE_STORM'
  | 'HAZMAT';

export type IncidentSeverity =
  | 'LOW'
  | 'MODERATE'
  | 'SEVERE'
  | 'DISASTER_DECLARED';

export type IncidentStatus =
  | 'REPORTED'
  | 'VERIFIED'
  | 'DISPATCHED'
  | 'CONTAINED'
  | 'RECOVERY';

export type ReliefCategory =
  | 'TENTS'
  | 'FOOD_PARCELS'
  | 'BLANKETS'
  | 'WATER_TANKERS'
  | 'FIRE_TRUCKS'
  | 'MOBILE_PUMPS';

export type AssessmentSector =
  | 'ROADS_STORMWATER'
  | 'WATER_SANITATION'
  | 'HUMAN_SETTLEMENTS'
  | 'AGRICULTURE'
  | 'COMMUNITY_FACILITIES';

export interface District {
  id: string;
  name: string;
  code: string;
  head_of_centre: string;
  contact_phone: string;
  joc_status: JocStatus;
  center_lat: number;
  center_lng: number;
  local_municipalities: string[];
  updated_at?: string;
}

export interface Incident {
  id: string;
  reference_code: string;
  title: string;
  hazard_type: HazardType;
  severity: IncidentSeverity;
  status: IncidentStatus;
  district_id: string;
  district_name?: string;
  municipality: string;
  ward: string;
  latitude: number;
  longitude: number;
  affected_households: number;
  displaced_persons: number;
  fatalities: number;
  injuries: number;
  estimated_damage_zar: number;
  description: string;
  evidence_urls: string[];
  reporter_name: string;
  is_offline_synced: boolean;
  created_at: string;
  updated_at: string;
}

export interface ReliefResource {
  id: string;
  district_id: string;
  district_name?: string;
  warehouse_name: string;
  item_category: ReliefCategory;
  quantity_available: number;
  quantity_allocated: number;
  unit: string;
  last_audited_at: string;
}

export interface ReliefDispatch {
  id: string;
  resource_id: string;
  warehouse_name: string;
  item_category: ReliefCategory;
  incident_id: string;
  incident_ref: string;
  quantity_dispatched: number;
  dispatched_by: string;
  notes: string;
  dispatched_at: string;
}

export interface EarlyWarning {
  id: string;
  title: string;
  hazard_type: HazardType;
  severity: IncidentSeverity;
  target_districts: string[];
  channels: ('SMS' | 'WhatsApp' | 'Public Portal')[];
  message_body: string;
  recipients_reached: number;
  wards_notified: number;
  issued_by: string;
  expires_at: string;
  created_at: string;
}

export interface LossDamageAssessment {
  id: string;
  incident_id: string;
  incident_ref?: string;
  district_name?: string;
  sector: AssessmentSector;
  infrastructure_description: string;
  units_damaged: number;
  estimated_repair_cost_zar: number;
  ndmc_grant_eligible: boolean;
  verified_by: string;
  created_at: string;
}

export interface OfflineIncidentDraft {
  localId: string;
  reference_code: string;
  title: string;
  hazard_type: HazardType;
  severity: IncidentSeverity;
  district_id: string;
  municipality: string;
  ward: string;
  latitude: number;
  longitude: number;
  affected_households: number;
  displaced_persons: number;
  fatalities: number;
  injuries: number;
  estimated_damage_zar: number;
  sector: AssessmentSector;
  description: string;
  evidence_urls: string[];
  reporter_name: string;
  mode: 'OFFICER' | 'PUBLIC';
  queued_at: string;
}
