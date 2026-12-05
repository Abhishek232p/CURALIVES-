-- CuraLives Provider Workbench & Clinical Continuity Schema
-- Strictly synthetic/prototype clinic operational tables; zero real PHI.

create table if not exists clinic_queue_entries (
  id text primary key,
  patient_id text not null,
  patient_name text not null,
  doctor_id text not null,
  clinic_id text not null,
  visit_type text not null default 'in_clinic',
  status text not null default 'waiting',
  token_number integer not null,
  chief_complaint text not null default '',
  consent_verified boolean not null default true,
  vitals_json text not null default '{}',
  queued_at timestamptz not null default CURRENT_TIMESTAMP,
  updated_at timestamptz not null default CURRENT_TIMESTAMP
);

create table if not exists clinical_encounters (
  id text primary key,
  patient_id text not null,
  doctor_id text not null,
  clinic_id text not null,
  appointment_id text,
  transcript text not null default '',
  soap_json text not null,
  patient_summary text not null default '',
  diagnosis text not null default '',
  ai_draft_status text not null default 'approved',
  audio_purged boolean not null default true,
  approved_by text not null,
  approved_at timestamptz not null default CURRENT_TIMESTAMP
);

create table if not exists clinic_receipts (
  id text primary key,
  patient_id text not null,
  patient_name text not null,
  doctor_id text not null,
  clinic_id text not null,
  encounter_id text,
  items_json text not null,
  total_amount numeric(10, 2) not null,
  payment_status text not null default 'pending',
  payment_method text not null default 'UPI',
  issued_at timestamptz not null default CURRENT_TIMESTAMP
);

create table if not exists ai_agent_audit_log (
  id text primary key,
  patient_id text not null,
  doctor_id text not null,
  tool_name text not null,
  risk_level text not null,
  input_summary text not null,
  output_summary text not null,
  human_approval_required boolean not null default true,
  approved_by_doctor boolean not null default false,
  created_at timestamptz not null default CURRENT_TIMESTAMP
);

create table if not exists demo_requests (
  id text primary key,
  full_name text not null,
  phone text not null,
  email text not null,
  city text not null,
  preferred_date text not null,
  message text not null default '',
  created_at timestamptz not null default CURRENT_TIMESTAMP
);

create index if not exists idx_queue_doctor_status on clinic_queue_entries (doctor_id, status);
create index if not exists idx_encounters_patient on clinical_encounters (patient_id, approved_at);
create index if not exists idx_receipts_clinic on clinic_receipts (clinic_id, issued_at);
create index if not exists idx_agent_audit_doctor on ai_agent_audit_log (doctor_id, created_at);
