-- Online Secure Organ Donation Management System
-- Database Schema Initialization Script
-- Run this in Supabase SQL Editor to set up all tables

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Users Table (Core Authentication)
CREATE TABLE IF NOT EXISTS users (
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

-- Donors Table
CREATE TABLE IF NOT EXISTS donors (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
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

-- Recipients Table
CREATE TABLE IF NOT EXISTS recipients (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  organ_needed TEXT NOT NULL,
  urgency_level TEXT NOT NULL,
  medical_condition TEXT NOT NULL,
  time_on_waitlist INTEGER DEFAULT 0,
  registration_date TEXT DEFAULT CURRENT_TIMESTAMP,
  match_status TEXT DEFAULT 'waiting',
  location TEXT,
  blood_type TEXT
);

-- Hospitals Table
CREATE TABLE IF NOT EXISTS hospitals (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  hospital_name TEXT NOT NULL,
  location TEXT NOT NULL,
  address TEXT,
  contact_person TEXT NOT NULL,
  contact_email TEXT NOT NULL,
  contact_phone TEXT NOT NULL,
  registration_date TEXT DEFAULT CURRENT_TIMESTAMP,
  is_verified INTEGER DEFAULT 0
);

-- Organ Matches Table
CREATE TABLE IF NOT EXISTS organ_matches (
  id TEXT PRIMARY KEY,
  donor_id TEXT NOT NULL REFERENCES donors(id) ON DELETE CASCADE,
  recipient_id TEXT NOT NULL REFERENCES recipients(id) ON DELETE CASCADE,
  organ_type TEXT NOT NULL,
  compatibility_score INTEGER,
  match_date TEXT DEFAULT CURRENT_TIMESTAMP,
  status TEXT DEFAULT 'pending',
  admin_notes TEXT
);

-- Messages Table
CREATE TABLE IF NOT EXISTS messages (
  id TEXT PRIMARY KEY,
  match_id TEXT NOT NULL REFERENCES organ_matches(id) ON DELETE CASCADE,
  sender_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  sender_role TEXT NOT NULL,
  message TEXT NOT NULL,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  is_read INTEGER DEFAULT 0
);

-- Notifications Table
CREATE TABLE IF NOT EXISTS notifications (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  type TEXT NOT NULL,
  related_id TEXT,
  is_read INTEGER DEFAULT 0,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

-- Audit Logs Table
CREATE TABLE IF NOT EXISTS audit_logs (
  id TEXT PRIMARY KEY,
  user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT,
  timestamp TEXT DEFAULT CURRENT_TIMESTAMP,
  details TEXT
);

-- Email Verification Tokens Table
CREATE TABLE IF NOT EXISTS email_verification_tokens (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL,
  lookup_hash TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Magic Link Tokens Table
CREATE TABLE IF NOT EXISTS magic_link_tokens (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  token_hash TEXT NOT NULL,
  lookup_hash TEXT NOT NULL,
  redirect_url TEXT,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Password Reset Tokens Table
CREATE TABLE IF NOT EXISTS password_reset_tokens (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL,
  lookup_hash TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Create Indexes for Performance
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
CREATE INDEX IF NOT EXISTS idx_donors_user_id ON donors(user_id);
CREATE INDEX IF NOT EXISTS idx_donors_organ_type ON donors(organ_type);
CREATE INDEX IF NOT EXISTS idx_donors_blood_type ON donors(blood_type);
CREATE INDEX IF NOT EXISTS idx_donors_available ON donors(is_available);
CREATE INDEX IF NOT EXISTS idx_recipients_user_id ON recipients(user_id);
CREATE INDEX IF NOT EXISTS idx_recipients_organ_needed ON recipients(organ_needed);
CREATE INDEX IF NOT EXISTS idx_recipients_blood_type ON recipients(blood_type);
CREATE INDEX IF NOT EXISTS idx_recipients_match_status ON recipients(match_status);
CREATE INDEX IF NOT EXISTS idx_hospitals_user_id ON hospitals(user_id);
CREATE INDEX IF NOT EXISTS idx_hospitals_location ON hospitals(location);
CREATE INDEX IF NOT EXISTS idx_hospitals_is_verified ON hospitals(is_verified);
CREATE INDEX IF NOT EXISTS idx_organ_matches_donor_id ON organ_matches(donor_id);
CREATE INDEX IF NOT EXISTS idx_organ_matches_recipient_id ON organ_matches(recipient_id);
CREATE INDEX IF NOT EXISTS idx_organ_matches_status ON organ_matches(status);
CREATE INDEX IF NOT EXISTS idx_messages_match_id ON messages(match_id);
CREATE INDEX IF NOT EXISTS idx_messages_sender_id ON messages(sender_id);
CREATE INDEX IF NOT EXISTS idx_messages_is_read ON messages(is_read);
CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_is_read ON notifications(is_read);
CREATE INDEX IF NOT EXISTS idx_audit_logs_user_id ON audit_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_timestamp ON audit_logs(timestamp);

-- Row Level Security Policies (Optional - Enable for Production)
-- These policies ensure users can only access their own data

-- Enable RLS
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE donors ENABLE ROW LEVEL SECURITY;
ALTER TABLE recipients ENABLE ROW LEVEL SECURITY;
ALTER TABLE hospitals ENABLE ROW LEVEL SECURITY;
ALTER TABLE organ_matches ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

-- Users Policy: Only users can see their own data
CREATE POLICY "Users can view their own data" ON users
  FOR SELECT USING (auth.uid()::text = id);

CREATE POLICY "Users can update their own data" ON users
  FOR UPDATE USING (auth.uid()::text = id);

-- Donors Policy: Donors can only see their own data
CREATE POLICY "Donors can view their own profile" ON donors
  FOR SELECT USING (user_id = auth.uid()::text);

CREATE POLICY "Donors can update their own profile" ON donors
  FOR UPDATE USING (user_id = auth.uid()::text);

-- Recipients Policy: Recipients can only see their own data
CREATE POLICY "Recipients can view their own profile" ON recipients
  FOR SELECT USING (user_id = auth.uid()::text);

CREATE POLICY "Recipients can update their own profile" ON recipients
  FOR UPDATE USING (user_id = auth.uid()::text);

-- Hospitals Policy: Hospitals can only see their own data
CREATE POLICY "Hospitals can view their own profile" ON hospitals
  FOR SELECT USING (user_id = auth.uid()::text);

CREATE POLICY "Hospitals can update their own profile" ON hospitals
  FOR UPDATE USING (user_id = auth.uid()::text);

-- Messages Policy: Users can view messages in their matches
CREATE POLICY "Users can view messages in their matches" ON messages
  FOR SELECT USING (
    sender_id = auth.uid()::text OR
    EXISTS (
      SELECT 1 FROM organ_matches om
      WHERE om.id = match_id AND
      (om.donor_id IN (SELECT id FROM donors WHERE user_id = auth.uid()::text) OR
       om.recipient_id IN (SELECT id FROM recipients WHERE user_id = auth.uid()::text))
    )
  );

-- Notifications Policy: Users can only view their own notifications
CREATE POLICY "Users can view their own notifications" ON notifications
  FOR SELECT USING (user_id = auth.uid()::text);

CREATE POLICY "Users can update their own notifications" ON notifications
  FOR UPDATE USING (user_id = auth.uid()::text);

-- Audit Logs Policy: Only admins can view
CREATE POLICY "Admins can view audit logs" ON audit_logs
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM users WHERE id = auth.uid()::text AND role = 'admin'
    )
  );

-- Verify schema was created successfully
SELECT 'Schema initialization completed successfully!' as status,
       COUNT(*) as table_count
FROM information_schema.tables
WHERE table_schema = 'public' AND table_type = 'BASE TABLE';
