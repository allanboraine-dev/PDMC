-- =============================================================================
-- Seed 4 Role-Based Officer Accounts for Northern Cape CoGHSTA PDMC
-- Fixes GoTrue "Database error querying schema" by setting empty strings ''
-- for nullable token columns and creating auth.identities rows.
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

DO $$
DECLARE
  v_admin_id uuid := 'aaaa1111-1111-4111-8111-111111111101';
  v_district_id uuid := 'aaaa1111-1111-4111-8111-111111111102';
  v_responder_id uuid := 'aaaa1111-1111-4111-8111-111111111103';
  v_public_id uuid := 'aaaa1111-1111-4111-8111-111111111104';
  v_pw text := crypt('Pdmc@2026!', gen_salt('bf'));
BEGIN
  -- 1. Provincial Admin (NC-PDMC-001)
  INSERT INTO auth.users (
    id, instance_id, aud, role, email, encrypted_password,
    email_confirmed_at, confirmation_token, recovery_token,
    email_change_token_new, email_change, phone_change, phone_change_token, reauthentication_token,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at
  ) VALUES (
    v_admin_id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
    'nc-pdmc-001@pdmc.coghsta.local', v_pw, now(), '', '', '', '', '', '', '',
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{"full_name":"Dir. M. Kgosi (Provincial JOC)","role":"provincial_admin","badge_number":"NC-PDMC-001"}'::jsonb,
    now(), now()
  ) ON CONFLICT (id) DO UPDATE SET
    encrypted_password = EXCLUDED.encrypted_password,
    email_confirmed_at = COALESCE(auth.users.email_confirmed_at, now()),
    confirmation_token = '',
    recovery_token = '',
    email_change_token_new = '',
    email_change = '',
    phone_change = '',
    phone_change_token = '',
    reauthentication_token = '';

  INSERT INTO auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  VALUES (
    v_admin_id, v_admin_id, v_admin_id::text,
    jsonb_build_object('sub', v_admin_id::text, 'email', 'nc-pdmc-001@pdmc.coghsta.local'),
    'email', now(), now(), now()
  ) ON CONFLICT DO NOTHING;

  INSERT INTO public.profiles (id, full_name, role, district_id, badge_number)
  VALUES (v_admin_id, 'Dir. M. Kgosi (Provincial JOC)', 'provincial_admin', NULL, 'NC-PDMC-001')
  ON CONFLICT (id) DO UPDATE SET role = EXCLUDED.role, badge_number = EXCLUDED.badge_number;

  -- 2. District Officer (NC-PDMC-002 — ZF Mgcawu)
  INSERT INTO auth.users (
    id, instance_id, aud, role, email, encrypted_password,
    email_confirmed_at, confirmation_token, recovery_token,
    email_change_token_new, email_change, phone_change, phone_change_token, reauthentication_token,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at
  ) VALUES (
    v_district_id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
    'nc-pdmc-002@pdmc.coghsta.local', v_pw, now(), '', '', '', '', '', '', '',
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{"full_name":"Dir. J. van Wyk (ZF Mgcawu JOC)","role":"district_officer","district_id":"11111111-1111-4111-8111-111111111102","badge_number":"NC-PDMC-002"}'::jsonb,
    now(), now()
  ) ON CONFLICT (id) DO UPDATE SET
    encrypted_password = EXCLUDED.encrypted_password,
    email_confirmed_at = COALESCE(auth.users.email_confirmed_at, now()),
    confirmation_token = '',
    recovery_token = '',
    email_change_token_new = '',
    email_change = '',
    phone_change = '',
    phone_change_token = '',
    reauthentication_token = '';

  INSERT INTO auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  VALUES (
    v_district_id, v_district_id, v_district_id::text,
    jsonb_build_object('sub', v_district_id::text, 'email', 'nc-pdmc-002@pdmc.coghsta.local'),
    'email', now(), now(), now()
  ) ON CONFLICT DO NOTHING;

  INSERT INTO public.profiles (id, full_name, role, district_id, badge_number)
  VALUES (v_district_id, 'Dir. J. van Wyk (ZF Mgcawu JOC)', 'district_officer', '11111111-1111-4111-8111-111111111102', 'NC-PDMC-002')
  ON CONFLICT (id) DO UPDATE SET role = EXCLUDED.role, badge_number = EXCLUDED.badge_number;

  -- 3. Field Responder (NC-PDMC-003 — Frances Baard)
  INSERT INTO auth.users (
    id, instance_id, aud, role, email, encrypted_password,
    email_confirmed_at, confirmation_token, recovery_token,
    email_change_token_new, email_change, phone_change, phone_change_token, reauthentication_token,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at
  ) VALUES (
    v_responder_id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
    'nc-pdmc-003@pdmc.coghsta.local', v_pw, now(), '', '', '', '', '', '', '',
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{"full_name":"Insp. K. Modise (Field Ops)","role":"field_responder","district_id":"11111111-1111-4111-8111-111111111101","badge_number":"NC-PDMC-003"}'::jsonb,
    now(), now()
  ) ON CONFLICT (id) DO UPDATE SET
    encrypted_password = EXCLUDED.encrypted_password,
    email_confirmed_at = COALESCE(auth.users.email_confirmed_at, now()),
    confirmation_token = '',
    recovery_token = '',
    email_change_token_new = '',
    email_change = '',
    phone_change = '',
    phone_change_token = '',
    reauthentication_token = '';

  INSERT INTO auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  VALUES (
    v_responder_id, v_responder_id, v_responder_id::text,
    jsonb_build_object('sub', v_responder_id::text, 'email', 'nc-pdmc-003@pdmc.coghsta.local'),
    'email', now(), now(), now()
  ) ON CONFLICT DO NOTHING;

  INSERT INTO public.profiles (id, full_name, role, district_id, badge_number)
  VALUES (v_responder_id, 'Insp. K. Modise (Field Ops)', 'field_responder', '11111111-1111-4111-8111-111111111101', 'NC-PDMC-003')
  ON CONFLICT (id) DO UPDATE SET role = EXCLUDED.role, badge_number = EXCLUDED.badge_number;

  -- 4. Public Reporter / Ward Councillor (NC-PDMC-004 — Namakwa)
  INSERT INTO auth.users (
    id, instance_id, aud, role, email, encrypted_password,
    email_confirmed_at, confirmation_token, recovery_token,
    email_change_token_new, email_change, phone_change, phone_change_token, reauthentication_token,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at
  ) VALUES (
    v_public_id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
    'nc-pdmc-004@pdmc.coghsta.local', v_pw, now(), '', '', '', '', '', '', '',
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{"full_name":"Cllr. R. Links (Ward 3)","role":"public_reporter","district_id":"11111111-1111-4111-8111-111111111105","badge_number":"NC-PDMC-004"}'::jsonb,
    now(), now()
  ) ON CONFLICT (id) DO UPDATE SET
    encrypted_password = EXCLUDED.encrypted_password,
    email_confirmed_at = COALESCE(auth.users.email_confirmed_at, now()),
    confirmation_token = '',
    recovery_token = '',
    email_change_token_new = '',
    email_change = '',
    phone_change = '',
    phone_change_token = '',
    reauthentication_token = '';

  INSERT INTO auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  VALUES (
    v_public_id, v_public_id, v_public_id::text,
    jsonb_build_object('sub', v_public_id::text, 'email', 'nc-pdmc-004@pdmc.coghsta.local'),
    'email', now(), now(), now()
  ) ON CONFLICT DO NOTHING;

  INSERT INTO public.profiles (id, full_name, role, district_id, badge_number)
  VALUES (v_public_id, 'Cllr. R. Links (Ward 3)', 'public_reporter', '11111111-1111-4111-8111-111111111105', 'NC-PDMC-004')
  ON CONFLICT (id) DO UPDATE SET role = EXCLUDED.role, badge_number = EXCLUDED.badge_number;
END $$;
