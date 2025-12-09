-- Online Secure Organ Donation Management System
-- Direct Database Initialization Script
-- Execute this in Supabase SQL Editor at: https://supabase.com/dashboard/project/hirqccnviqtgboofafau/sql/new

-- Create migration tracking table first
CREATE TABLE IF NOT EXISTS public._migration_logs (
  id BIGSERIAL PRIMARY KEY,
  version TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  success BOOLEAN DEFAULT true,
  error TEXT,
  executed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_migration_logs_version ON public._migration_logs(version);

-- Create Users Table
CREATE TABLE IF NOT EXISTS public.users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  email_verified INTEGER DEFAULT 0,
  password_hash TEXT,
  display_name TEXT,
  avatar_url TEXT,
  phone TEXT,
  phone_verified INTEGER DEFAULT 0,
  role TEXT,
  metadata JSONB,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  last_sign_in TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_users_email ON public.users(email);
CREATE INDEX IF NOT EXISTS idx_users_role ON public.users(role);

-- Create Donors Table
CREATE TABLE IF NOT EXISTS public.donors (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  organ_type TEXT NOT NULL,
  medical_history TEXT,
  health_status TEXT DEFAULT 'healthy',
  is_available INTEGER DEFAULT 1,
  registration_date TEXT DEFAULT CURRENT_TIMESTAMP,
  last_checkup_date TEXT,
  location TEXT,
  weight REAL,
  height REAL,
  blood_type TEXT
);

CREATE INDEX IF NOT EXISTS idx_donors_user_id ON public.donors(user_id);
CREATE INDEX IF NOT EXISTS idx_donors_organ_type ON public.donors(organ_type);
CREATE INDEX IF NOT EXISTS idx_donors_available ON public.donors(is_available);

-- Create Recipients Table
CREATE TABLE IF NOT EXISTS public.recipients (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  organ_needed TEXT NOT NULL,
  urgency_level TEXT NOT NULL,
  medical_condition TEXT NOT NULL,
  time_on_waitlist INTEGER DEFAULT 0,
  registration_date TEXT DEFAULT CURRENT_TIMESTAMP,
  match_status TEXT DEFAULT 'waiting',
  location TEXT,
  blood_type TEXT
);

CREATE INDEX IF NOT EXISTS idx_recipients_user_id ON public.recipients(user_id);
CREATE INDEX IF NOT EXISTS idx_recipients_organ_needed ON public.recipients(organ_needed);
CREATE INDEX IF NOT EXISTS idx_recipients_match_status ON public.recipients(match_status);

-- Create Hospitals Table
CREATE TABLE IF NOT EXISTS public.hospitals (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  hospital_name TEXT NOT NULL,
  location TEXT NOT NULL,
  address TEXT,
  contact_person TEXT NOT NULL,
  contact_email TEXT NOT NULL,
  contact_phone TEXT NOT NULL,
  registration_date TEXT DEFAULT CURRENT_TIMESTAMP,
  is_verified INTEGER DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_hospitals_user_id ON public.hospitals(user_id);

-- Create Organ Matches Table
CREATE TABLE IF NOT EXISTS public.organ_matches (
  id TEXT PRIMARY KEY,
  donor_id TEXT NOT NULL REFERENCES public.donors(id) ON DELETE CASCADE,
  recipient_id TEXT NOT NULL REFERENCES public.recipients(id) ON DELETE CASCADE,
  organ_type TEXT NOT NULL,
  compatibility_score INTEGER,
  match_date TEXT DEFAULT CURRENT_TIMESTAMP,
  status TEXT DEFAULT 'pending',
  admin_notes TEXT
);

CREATE INDEX IF NOT EXISTS idx_organ_matches_donor_id ON public.organ_matches(donor_id);
CREATE INDEX IF NOT EXISTS idx_organ_matches_recipient_id ON public.organ_matches(recipient_id);
CREATE INDEX IF NOT EXISTS idx_organ_matches_status ON public.organ_matches(status);

-- Create Messages Table
CREATE TABLE IF NOT EXISTS public.messages (
  id TEXT PRIMARY KEY,
  match_id TEXT NOT NULL REFERENCES public.organ_matches(id) ON DELETE CASCADE,
  sender_id TEXT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  sender_role TEXT NOT NULL,
  message TEXT NOT NULL,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  is_read INTEGER DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_messages_match_id ON public.messages(match_id);
CREATE INDEX IF NOT EXISTS idx_messages_sender_id ON public.messages(sender_id);

-- Create Notifications Table
CREATE TABLE IF NOT EXISTS public.notifications (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  type TEXT NOT NULL,
  related_id TEXT,
  is_read INTEGER DEFAULT 0,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON public.notifications(user_id);

-- Create Audit Logs Table
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id TEXT PRIMARY KEY,
  user_id TEXT REFERENCES public.users(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT,
  timestamp TEXT DEFAULT CURRENT_TIMESTAMP,
  details TEXT
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_user_id ON public.audit_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_timestamp ON public.audit_logs(timestamp);

-- Create Token Tables
CREATE TABLE IF NOT EXISTS public.email_verification_tokens (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL,
  lookup_hash TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS public.magic_link_tokens (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  token_hash TEXT NOT NULL,
  lookup_hash TEXT NOT NULL,
  redirect_url TEXT,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS public.password_reset_tokens (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL,
  lookup_hash TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Enable RLS on all tables
ALTER TABLE IF EXISTS public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.donors ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.recipients ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.hospitals ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.organ_matches ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.audit_logs ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
-- Users policies
DROP POLICY IF EXISTS "Users can view their own data" ON public.users;
DROP POLICY IF EXISTS "Users can update their own data" ON public.users;

CREATE POLICY "Users can view their own data"
  ON public.users FOR SELECT
  USING (auth.uid()::text = id);

CREATE POLICY "Users can update their own data"
  ON public.users FOR UPDATE
  USING (auth.uid()::text = id);

-- Donors policies
DROP POLICY IF EXISTS "Donors can view their own profile" ON public.donors;
DROP POLICY IF EXISTS "Donors can update their own profile" ON public.donors;

CREATE POLICY "Donors can view their own profile"
  ON public.donors FOR SELECT
  USING (user_id = auth.uid()::text);

CREATE POLICY "Donors can update their own profile"
  ON public.donors FOR UPDATE
  USING (user_id = auth.uid()::text);

-- Recipients policies
DROP POLICY IF EXISTS "Recipients can view their own profile" ON public.recipients;
DROP POLICY IF EXISTS "Recipients can update their own profile" ON public.recipients;

CREATE POLICY "Recipients can view their own profile"
  ON public.recipients FOR SELECT
  USING (user_id = auth.uid()::text);

CREATE POLICY "Recipients can update their own profile"
  ON public.recipients FOR UPDATE
  USING (user_id = auth.uid()::text);

-- Messages policy
DROP POLICY IF EXISTS "Users can view messages" ON public.messages;

CREATE POLICY "Users can view messages"
  ON public.messages FOR SELECT
  USING (sender_id = auth.uid()::text);

-- Notifications policies
DROP POLICY IF EXISTS "Users can view their own notifications" ON public.notifications;
DROP POLICY IF EXISTS "Users can update their own notifications" ON public.notifications;

CREATE POLICY "Users can view their own notifications"
  ON public.notifications FOR SELECT
  USING (user_id = auth.uid()::text);

CREATE POLICY "Users can update their own notifications"
  ON public.notifications FOR UPDATE
  USING (user_id = auth.uid()::text);

-- Audit logs policy
DROP POLICY IF EXISTS "Admins can view audit logs" ON public.audit_logs;

CREATE POLICY "Admins can view audit logs"
  ON public.audit_logs FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.users WHERE id = auth.uid()::text AND role = 'admin'
    )
  );

-- Log successful initialization
INSERT INTO public._migration_logs (version, name, success, error)
VALUES ('001', 'init_organ_donation_schema', true, NULL)
ON CONFLICT (version) DO NOTHING;

INSERT INTO public._migration_logs (version, name, success, error)
VALUES ('002', 'enable_rls_policies', true, NULL)
ON CONFLICT (version) DO NOTHING;

-- Verify schema was created successfully
SELECT 'Database schema initialized successfully!' as status,
       COUNT(*) as table_count
FROM information_schema.tables
WHERE table_schema = 'public' AND table_type = 'BASE TABLE';
