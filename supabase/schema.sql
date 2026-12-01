-- =============================================================================
-- Northern Cape CoGHSTA — Provincial Disaster Management Centre (PDMC)
-- Supabase PostgreSQL + PostGIS Schema (Disaster Management Act 57 of 2002)
-- Engineered by Boraine Tech (Pty) Ltd (Kimberley)
-- =============================================================================

-- 1. EXTENSIONS
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "postgis";

-- 2. ENUMS
DO $$ BEGIN
  CREATE TYPE user_role AS ENUM (
    'provincial_admin',
    'district_officer',
    'field_responder',
    'public_reporter'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE joc_status AS ENUM (
    'GREEN_NORMAL',
    'AMBER_WATCH',
    'RED_ACTIVATED'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE hazard_type AS ENUM (
    'FLOOD',
    'VELDFIRE',
    'DROUGHT',
    'INFRASTRUCTURE_COLLAPSE',
    'SEVERE_STORM',
    'HAZMAT'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE incident_severity AS ENUM (
    'LOW',
    'MODERATE',
    'SEVERE',
    'DISASTER_DECLARED'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE incident_status AS ENUM (
    'REPORTED',
    'VERIFIED',
    'DISPATCHED',
    'CONTAINED',
    'RECOVERY'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE relief_category AS ENUM (
    'TENTS',
    'FOOD_PARCELS',
    'BLANKETS',
    'WATER_TANKERS',
    'FIRE_TRUCKS',
    'MOBILE_PUMPS'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE assessment_sector AS ENUM (
    'ROADS_STORMWATER',
    'WATER_SANITATION',
    'HUMAN_SETTLEMENTS',
    'AGRICULTURE',
    'COMMUNITY_FACILITIES'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- 3. TABLES

-- 3.1 Districts (All 5 Northern Cape District Municipalities)
CREATE TABLE IF NOT EXISTS public.districts (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  name text NOT NULL UNIQUE,
  code text NOT NULL UNIQUE,
  head_of_centre text NOT NULL,
  contact_phone text NOT NULL,
  joc_status joc_status NOT NULL DEFAULT 'GREEN_NORMAL',
  center_lat double precision NOT NULL,
  center_lng double precision NOT NULL,
  local_municipalities text[] NOT NULL DEFAULT '{}',
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 3.2 User Profiles (Linked to Supabase Auth)
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL,
  role user_role NOT NULL DEFAULT 'field_responder',
  district_id uuid REFERENCES public.districts(id) ON DELETE SET NULL,
  municipality text,
  badge_number text,
  phone text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 3.3 Incidents (PostGIS Geo-Referenced)
CREATE TABLE IF NOT EXISTS public.incidents (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  reference_code text NOT NULL UNIQUE,
  title text NOT NULL,
  hazard_type hazard_type NOT NULL,
  severity incident_severity NOT NULL DEFAULT 'MODERATE',
  status incident_status NOT NULL DEFAULT 'REPORTED',
  district_id uuid NOT NULL REFERENCES public.districts(id) ON DELETE RESTRICT,
  municipality text NOT NULL,
  ward text,
  latitude double precision NOT NULL,
  longitude double precision NOT NULL,
  location_geom geography(Point, 4326) GENERATED ALWAYS AS (
    ST_SetSRID(ST_MakePoint(longitude, latitude), 4326)::geography
  ) STORED,
  affected_households integer NOT NULL DEFAULT 0,
  displaced_persons integer NOT NULL DEFAULT 0,
  fatalities integer NOT NULL DEFAULT 0,
  injuries integer NOT NULL DEFAULT 0,
  estimated_damage_zar numeric(14, 2) NOT NULL DEFAULT 0.00,
  description text NOT NULL,
  evidence_urls text[] NOT NULL DEFAULT '{}',
  reported_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  reporter_name text,
  is_offline_synced boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_incidents_geom ON public.incidents USING GIST (location_geom);
CREATE INDEX IF NOT EXISTS idx_incidents_district ON public.incidents(district_id);
CREATE INDEX IF NOT EXISTS idx_incidents_status ON public.incidents(status);

-- 3.4 Relief Resources & Logistics Warehouses
CREATE TABLE IF NOT EXISTS public.relief_resources (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  district_id uuid NOT NULL REFERENCES public.districts(id) ON DELETE CASCADE,
  warehouse_name text NOT NULL,
  item_category relief_category NOT NULL,
  quantity_available integer NOT NULL DEFAULT 0 CHECK (quantity_available >= 0),
  quantity_allocated integer NOT NULL DEFAULT 0 CHECK (quantity_allocated >= 0),
  unit text NOT NULL DEFAULT 'units',
  last_audited_at timestamptz NOT NULL DEFAULT now()
);

-- 3.5 Relief Dispatch Audit Trail
CREATE TABLE IF NOT EXISTS public.relief_dispatches (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  resource_id uuid NOT NULL REFERENCES public.relief_resources(id) ON DELETE CASCADE,
  incident_id uuid NOT NULL REFERENCES public.incidents(id) ON DELETE CASCADE,
  quantity_dispatched integer NOT NULL CHECK (quantity_dispatched > 0),
  dispatched_by text NOT NULL,
  notes text,
  dispatched_at timestamptz NOT NULL DEFAULT now()
);

-- 3.6 Early Warnings (24-Hour Multi-Channel Alert Center)
CREATE TABLE IF NOT EXISTS public.early_warnings (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  title text NOT NULL,
  hazard_type hazard_type NOT NULL,
  severity incident_severity NOT NULL DEFAULT 'MODERATE',
  target_districts text[] NOT NULL DEFAULT '{}',
  channels text[] NOT NULL DEFAULT '{SMS,WhatsApp,Public Portal}',
  message_body text NOT NULL,
  recipients_reached integer NOT NULL DEFAULT 0,
  wards_notified integer NOT NULL DEFAULT 0,
  issued_by text NOT NULL,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 3.7 NDMC Loss & Damage Assessments
CREATE TABLE IF NOT EXISTS public.loss_damage_assessments (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  incident_id uuid NOT NULL REFERENCES public.incidents(id) ON DELETE CASCADE,
  sector assessment_sector NOT NULL,
  infrastructure_description text NOT NULL,
  units_damaged integer NOT NULL DEFAULT 1,
  estimated_repair_cost_zar numeric(14, 2) NOT NULL DEFAULT 0.00,
  ndmc_grant_eligible boolean NOT NULL DEFAULT true,
  verified_by text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 4. AUTOMATIC UPDATED_AT TRIGGER
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_incidents_updated_at ON public.incidents;
CREATE TRIGGER trg_incidents_updated_at
  BEFORE UPDATE ON public.incidents
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 5. ROW-LEVEL SECURITY (RLS) POLICIES
ALTER TABLE public.districts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.incidents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.relief_resources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.relief_dispatches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.early_warnings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.loss_damage_assessments ENABLE ROW LEVEL SECURITY;

-- Public read access for situational awareness & public portal
CREATE POLICY "Public read districts" ON public.districts FOR SELECT USING (true);
CREATE POLICY "Public read incidents" ON public.incidents FOR SELECT USING (true);
CREATE POLICY "Public read early warnings" ON public.early_warnings FOR SELECT USING (true);
CREATE POLICY "Public read relief resources" ON public.relief_resources FOR SELECT USING (true);
CREATE POLICY "Public read assessments" ON public.loss_damage_assessments FOR SELECT USING (true);

-- Public reporters & field responders can submit new incidents
CREATE POLICY "Authenticated or public insert incidents" ON public.incidents
  FOR INSERT WITH CHECK (true);

-- District officers & Provincial admins can update incidents & JOC status
CREATE POLICY "Officers update incidents" ON public.incidents
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid()
      AND p.role IN ('provincial_admin', 'district_officer', 'field_responder')
    )
  );

CREATE POLICY "Provincial admin update districts" ON public.districts
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid()
      AND p.role IN ('provincial_admin', 'district_officer')
    )
  );

CREATE POLICY "Officers manage relief resources" ON public.relief_resources
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid()
      AND p.role IN ('provincial_admin', 'district_officer')
    )
  );

CREATE POLICY "Officers issue early warnings" ON public.early_warnings
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid()
      AND p.role IN ('provincial_admin', 'district_officer')
    )
  );

CREATE POLICY "Officers manage loss damage assessments" ON public.loss_damage_assessments
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid()
      AND p.role IN ('provincial_admin', 'district_officer', 'field_responder')
    )
  );

CREATE POLICY "Users read own profile" ON public.profiles
  FOR SELECT USING (auth.uid() = id);

-- 6. SEED DATA (ALL 5 NORTHERN CAPE DISTRICTS & 26 LOCAL MUNICIPALITIES)
INSERT INTO public.districts (id, name, code, head_of_centre, contact_phone, joc_status, center_lat, center_lng, local_municipalities)
VALUES
  (
    '11111111-1111-4111-8111-111111111101',
    'Frances Baard',
    'DC9',
    'Dir. M. Kgosi (Kimberley JOC)',
    '+27 53 838 0911',
    'AMBER_WATCH',
    -28.7282,
    24.7499,
    ARRAY['Sol Plaatje', 'Dikgatlong', 'Magareng', 'Phokwane']
  ),
  (
    '11111111-1111-4111-8111-111111111102',
    'ZF Mgcawu',
    'DC8',
    'Dir. J. van Wyk (Upington JOC)',
    '+27 54 337 2800',
    'RED_ACTIVATED',
    -28.4541,
    21.2561,
    ARRAY['Dawid Kruiper', 'Kai !Garib', 'Kgatelopele', 'Kheis', 'Tsantsabane']
  ),
  (
    '11111111-1111-4111-8111-111111111103',
    'Pixley ka Seme',
    'DC7',
    'Dir. L. Booysen (De Aar JOC)',
    '+27 53 631 0891',
    'AMBER_WATCH',
    -30.6497,
    24.0123,
    ARRAY['Emthanjeni', 'Kareeberg', 'Renosterberg', 'Siyancuma', 'Siyathemba', 'Thembelihle', 'Ubuntu', 'Umsobomvu']
  ),
  (
    '11111111-1111-4111-8111-111111111104',
    'John Taolo Gaetsewe',
    'DC45',
    'Dir. T. Mothibi (Kuruman JOC)',
    '+27 53 712 8700',
    'GREEN_NORMAL',
    -27.4524,
    23.4325,
    ARRAY['Ga-Segonyana', 'Gamagara', 'Joe Morolong']
  ),
  (
    '11111111-1111-4111-8111-111111111105',
    'Namakwa',
    'DC6',
    'Dir. A. Cloete (Springbok JOC)',
    '+27 27 712 8000',
    'GREEN_NORMAL',
    -29.6643,
    17.8865,
    ARRAY['Nama Khoi', 'Hantam', 'Kamiesberg', 'Karoo Hoogland', 'Khai-Ma', 'Richtersveld']
  )
ON CONFLICT (code) DO NOTHING;

-- Seed Incidents
INSERT INTO public.incidents (
  id, reference_code, title, hazard_type, severity, status, district_id, municipality, ward,
  latitude, longitude, affected_households, displaced_persons, fatalities, injuries,
  estimated_damage_zar, description, reporter_name, is_offline_synced
) VALUES
  (
    '22222222-2222-4222-8222-222222222201',
    'NC-PDMC-2026-0041',
    'Orange River Overbank Flooding — Kakamas & Keimoes Low-Lying Wards',
    'FLOOD',
    'DISASTER_DECLARED',
    'DISPATCHED',
    '11111111-1111-4111-8111-111111111102',
    'Kai !Garib',
    'Ward 4 & 7',
    -28.7667,
    20.6167,
    342,
    1180,
    0,
    6,
    18500000.00,
    'Sustained high inflows from Vaal-Orange confluence caused overbank inundation along agricultural canals and informal settlements near Kakamas.',
    'Dir. J. van Wyk',
    false
  ),
  (
    '22222222-2222-4222-8222-222222222202',
    'NC-PDMC-2026-0042',
    'Stormwater Culvert Washout & Road Subsidence — Galeshewe Arterial',
    'INFRASTRUCTURE_COLLAPSE',
    'SEVERE',
    'VERIFIED',
    '11111111-1111-4111-8111-111111111101',
    'Sol Plaatje',
    'Ward 12',
    -28.7095,
    24.7320,
    85,
    110,
    0,
    2,
    6450000.00,
    'Flash thunderstorm (68mm in 90 mins) overwhelmed primary stormwater culvert, undermining R31 feeder link and flooding adjacent yards.',
    'Insp. K. Modise',
    true
  ),
  (
    '22222222-2222-4222-8222-222222222203',
    'NC-PDMC-2026-0043',
    'Karoo Grazing Veldfire Perimeter — De Aar / Britstown Corridor',
    'VELDFIRE',
    'SEVERE',
    'DISPATCHED',
    '11111111-1111-4111-8111-111111111103',
    'Emthanjeni',
    'Ward 2',
    -30.6120,
    23.8450,
    19,
    24,
    0,
    1,
    4200000.00,
    'High berg-wind gusts (55 km/h) driving 14 km grass-and-scrub fire front across commercial grazing farms and Eskom 22kV servitude.',
    'FPO S. van der Merwe',
    true
  ),
  (
    '22222222-2222-4222-8222-222222222204',
    'NC-PDMC-2026-0044',
    'Prolonged Borehole Depletion & Bulk Water Deficit — Kamiesberg',
    'DROUGHT',
    'MODERATE',
    'VERIFIED',
    '11111111-1111-4111-8111-111111111105',
    'Kamiesberg',
    'Ward 3',
    -30.3167,
    18.0833,
    410,
    0,
    0,
    0,
    3150000.00,
    'Critical aquifer drawdown in Garies and Leliefontein requiring emergency water tanker rotation and mobile reverse-osmosis support.',
    'Cllr. R. Links',
    true
  )
ON CONFLICT (reference_code) DO NOTHING;

-- Seed Relief Resources
INSERT INTO public.relief_resources (district_id, warehouse_name, item_category, quantity_available, quantity_allocated, unit)
VALUES
  ('11111111-1111-4111-8111-111111111101', 'Kimberley Provincial Hub', 'TENTS', 180, 45, 'family tents'),
  ('11111111-1111-4111-8111-111111111101', 'Kimberley Provincial Hub', 'FOOD_PARCELS', 650, 120, '7-day packs'),
  ('11111111-1111-4111-8111-111111111101', 'Kimberley Provincial Hub', 'MOBILE_PUMPS', 12, 4, 'high-volume units'),
  ('11111111-1111-4111-8111-111111111102', 'Upington Regional Depot', 'TENTS', 95, 140, 'family tents'),
  ('11111111-1111-4111-8111-111111111102', 'Upington Regional Depot', 'BLANKETS', 840, 560, 'thermal blankets'),
  ('11111111-1111-4111-8111-111111111102', 'Upington Regional Depot', 'WATER_TANKERS', 6, 4, '10,000L tankers'),
  ('11111111-1111-4111-8111-111111111103', 'De Aar Logistics Base', 'FIRE_TRUCKS', 5, 3, '4x4 skid units'),
  ('11111111-1111-4111-8111-111111111104', 'Kuruman JOC Store', 'FOOD_PARCELS', 420, 60, '7-day packs'),
  ('11111111-1111-4111-8111-111111111105', 'Springbok Relief Store', 'WATER_TANKERS', 8, 5, '10,000L tankers');

-- Seed Early Warnings
INSERT INTO public.early_warnings (title, hazard_type, severity, target_districts, channels, message_body, recipients_reached, wards_notified, issued_by, expires_at)
VALUES
  (
    'ORANGE RIVER FLOOD WATCH — LEVEL 4',
    'FLOOD',
    'DISASTER_DECLARED',
    ARRAY['ZF Mgcawu', 'Pixley ka Seme'],
    ARRAY['SMS', 'WhatsApp', 'Public Portal'],
    'NC PDMC ALERT: Rising Orange River levels expected at Upington & Kakamas over next 24h. Evacuate low-lying floodplains immediately. Emergency: 0800 204 911.',
    42850,
    18,
    'Provincial JOC — Kimberley',
    now() + interval '24 hours'
  ),
  (
    'EXTREME VELDFIRE DANGER INDEX (FDI > 75)',
    'VELDFIRE',
    'SEVERE',
    ARRAY['Pixley ka Seme', 'Frances Baard'],
    ARRAY['SMS', 'WhatsApp'],
    'NC PDMC WARNING: High wind & dry fuel load across Karoo & Kimberley corridors. Zero open burning permitted. Report smoke to District JOC.',
    19400,
    14,
    'Provincial JOC — Kimberley',
    now() + interval '18 hours'
  );

-- Seed NDMC Loss & Damage Assessments
INSERT INTO public.loss_damage_assessments (incident_id, sector, infrastructure_description, units_damaged, estimated_repair_cost_zar, ndmc_grant_eligible, verified_by)
VALUES
  ('22222222-2222-4222-8222-222222222201', 'HUMAN_SETTLEMENTS', '342 inundated dwellings & emergency relocation camp grading in Kai !Garib', 342, 9200000.00, true, 'Pr. Eng. T. Ndlovu (CoGHSTA)'),
  ('22222222-2222-4222-8222-222222222201', 'WATER_SANITATION', 'Submerged raw-water pump station & 4.2 km bulk distribution pipeline', 2, 6100000.00, true, 'Pr. Eng. T. Ndlovu (CoGHSTA)'),
  ('22222222-2222-4222-8222-222222222201', 'AGRICULTURE', 'Vineyard & irrigation canal embankment breach (110 ha affected)', 110, 3200000.00, false, 'Dept. Agriculture NC'),
  ('22222222-2222-4222-8222-222222222202', 'ROADS_STORMWATER', 'Collapsed box culvert & 380m arterial tar surface washout on R31 feeder', 1, 6450000.00, true, 'Sol Plaatje Civil Ops'),
  ('22222222-2222-4222-8222-222222222203', 'COMMUNITY_FACILITIES', 'Rural clinic perimeter fencing & 3 Eskom feeder poles damaged', 4, 1450000.00, true, 'Emthanjeni Technical');
