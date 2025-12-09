-- Enable Row Level Security (RLS) with comprehensive policies
-- This migration enables RLS on all sensitive tables and defines role-based access policies

-- Drop existing policies if they exist to avoid conflicts
DROP POLICY IF EXISTS "Users can view their own data" ON users;
DROP POLICY IF EXISTS "Users can update their own data" ON users;
DROP POLICY IF EXISTS "Donors can view their own profile" ON donors;
DROP POLICY IF EXISTS "Donors can update their own profile" ON donors;
DROP POLICY IF EXISTS "Donors can insert their own profile" ON donors;
DROP POLICY IF EXISTS "Recipients can view their own profile" ON recipients;
DROP POLICY IF EXISTS "Recipients can update their own profile" ON recipients;
DROP POLICY IF EXISTS "Recipients can insert their own profile" ON recipients;
DROP POLICY IF EXISTS "Hospitals can view their own profile" ON hospitals;
DROP POLICY IF EXISTS "Hospitals can update their own profile" ON hospitals;
DROP POLICY IF EXISTS "Hospitals can insert their own profile" ON hospitals;
DROP POLICY IF EXISTS "Users can view messages in their matches" ON messages;
DROP POLICY IF EXISTS "Users can insert messages in their matches" ON messages;
DROP POLICY IF EXISTS "Users can view their own notifications" ON notifications;
DROP POLICY IF EXISTS "Users can update their own notifications" ON notifications;
DROP POLICY IF EXISTS "Admins can view audit logs" ON audit_logs;
DROP POLICY IF EXISTS "Admins can insert audit logs" ON audit_logs;
DROP POLICY IF EXISTS "Organ matches - donors can view" ON organ_matches;
DROP POLICY IF EXISTS "Organ matches - recipients can view" ON organ_matches;
DROP POLICY IF EXISTS "Email verification tokens - user can view own" ON email_verification_tokens;
DROP POLICY IF EXISTS "Password reset tokens - user can view own" ON password_reset_tokens;

-- ============================================================================
-- USERS TABLE - Core auth table
-- ============================================================================
ALTER TABLE users ENABLE ROW LEVEL SECURITY;

-- Users can view their own data
CREATE POLICY "users_view_own" ON users
  FOR SELECT
  USING (auth.uid()::text = id);

-- Users can update their own data
CREATE POLICY "users_update_own" ON users
  FOR UPDATE
  USING (auth.uid()::text = id);

-- Admins can view all users
CREATE POLICY "admins_view_all_users" ON users
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE id = auth.uid()::text AND role = 'admin'
    )
  );

-- ============================================================================
-- DONORS TABLE - Sensitive medical data
-- ============================================================================
ALTER TABLE donors ENABLE ROW LEVEL SECURITY;

-- Donors can view their own profile
CREATE POLICY "donors_view_own" ON donors
  FOR SELECT
  USING (user_id = auth.uid()::text);

-- Donors can update their own profile
CREATE POLICY "donors_update_own" ON donors
  FOR UPDATE
  USING (user_id = auth.uid()::text);

-- Donors can create their own profile
CREATE POLICY "donors_create_own" ON donors
  FOR INSERT
  WITH CHECK (user_id = auth.uid()::text);

-- Admins can view all donors
CREATE POLICY "admins_view_all_donors" ON donors
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE id = auth.uid()::text AND role = 'admin'
    )
  );

-- Hospitals can view available donors for matching
CREATE POLICY "hospitals_view_available_donors" ON donors
  FOR SELECT
  USING (
    is_available = 1 AND
    EXISTS (
      SELECT 1 FROM users
      WHERE id = auth.uid()::text AND role = 'hospital'
    )
  );

-- ============================================================================
-- RECIPIENTS TABLE - Sensitive medical data
-- ============================================================================
ALTER TABLE recipients ENABLE ROW LEVEL SECURITY;

-- Recipients can view their own profile
CREATE POLICY "recipients_view_own" ON recipients
  FOR SELECT
  USING (user_id = auth.uid()::text);

-- Recipients can update their own profile
CREATE POLICY "recipients_update_own" ON recipients
  FOR UPDATE
  USING (user_id = auth.uid()::text);

-- Recipients can create their own profile
CREATE POLICY "recipients_create_own" ON recipients
  FOR INSERT
  WITH CHECK (user_id = auth.uid()::text);

-- Admins can view all recipients
CREATE POLICY "admins_view_all_recipients" ON recipients
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE id = auth.uid()::text AND role = 'admin'
    )
  );

-- Hospitals can view recipients on waitlist
CREATE POLICY "hospitals_view_waitlist" ON recipients
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE id = auth.uid()::text AND role = 'hospital'
    )
  );

-- ============================================================================
-- HOSPITALS TABLE - Organization data
-- ============================================================================
ALTER TABLE hospitals ENABLE ROW LEVEL SECURITY;

-- Hospitals can view their own profile
CREATE POLICY "hospitals_view_own" ON hospitals
  FOR SELECT
  USING (user_id = auth.uid()::text);

-- Hospitals can update their own profile
CREATE POLICY "hospitals_update_own" ON hospitals
  FOR UPDATE
  USING (user_id = auth.uid()::text);

-- Hospitals can create their own profile
CREATE POLICY "hospitals_create_own" ON hospitals
  FOR INSERT
  WITH CHECK (user_id = auth.uid()::text);

-- Admins can view all hospitals
CREATE POLICY "admins_view_all_hospitals" ON hospitals
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE id = auth.uid()::text AND role = 'admin'
    )
  );

-- ============================================================================
-- ORGAN_MATCHES TABLE - Critical matching data
-- ============================================================================
ALTER TABLE organ_matches ENABLE ROW LEVEL SECURITY;

-- Donors can view their own matches
CREATE POLICY "organ_matches_donors_view_own" ON organ_matches
  FOR SELECT
  USING (
    donor_id IN (
      SELECT id FROM donors WHERE user_id = auth.uid()::text
    )
  );

-- Recipients can view their own matches
CREATE POLICY "organ_matches_recipients_view_own" ON organ_matches
  FOR SELECT
  USING (
    recipient_id IN (
      SELECT id FROM recipients WHERE user_id = auth.uid()::text
    )
  );

-- Admins can view and update all matches
CREATE POLICY "admins_view_all_matches" ON organ_matches
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE id = auth.uid()::text AND role = 'admin'
    )
  );

CREATE POLICY "admins_update_matches" ON organ_matches
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE id = auth.uid()::text AND role = 'admin'
    )
  );

-- Hospitals can view all matches
CREATE POLICY "hospitals_view_all_matches" ON organ_matches
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE id = auth.uid()::text AND role = 'hospital'
    )
  );

-- ============================================================================
-- MESSAGES TABLE - Communication data
-- ============================================================================
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;

-- Users can view messages related to their matches
CREATE POLICY "messages_view_own" ON messages
  FOR SELECT
  USING (
    sender_id = auth.uid()::text OR
    EXISTS (
      SELECT 1 FROM organ_matches om
      WHERE om.id = match_id AND
      (om.donor_id IN (SELECT id FROM donors WHERE user_id = auth.uid()::text) OR
       om.recipient_id IN (SELECT id FROM recipients WHERE user_id = auth.uid()::text))
    )
  );

-- Users can create messages in their own matches
CREATE POLICY "messages_insert_own" ON messages
  FOR INSERT
  WITH CHECK (
    sender_id = auth.uid()::text AND
    EXISTS (
      SELECT 1 FROM organ_matches om
      WHERE om.id = match_id AND
      (om.donor_id IN (SELECT id FROM donors WHERE user_id = auth.uid()::text) OR
       om.recipient_id IN (SELECT id FROM recipients WHERE user_id = auth.uid()::text))
    )
  );

-- Admins can view all messages
CREATE POLICY "admins_view_all_messages" ON messages
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE id = auth.uid()::text AND role = 'admin'
    )
  );

-- ============================================================================
-- NOTIFICATIONS TABLE - User-specific alerts
-- ============================================================================
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

-- Users can view their own notifications
CREATE POLICY "notifications_view_own" ON notifications
  FOR SELECT
  USING (user_id = auth.uid()::text);

-- Users can update their own notifications (mark as read)
CREATE POLICY "notifications_update_own" ON notifications
  FOR UPDATE
  USING (user_id = auth.uid()::text);

-- System/admins can insert notifications for users
CREATE POLICY "admins_insert_notifications" ON notifications
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM users
      WHERE id = auth.uid()::text AND role IN ('admin', 'hospital')
    )
  );

-- ============================================================================
-- AUDIT_LOGS TABLE - Admin-only sensitive data
-- ============================================================================
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

-- Only admins can view audit logs
CREATE POLICY "admins_view_audit_logs" ON audit_logs
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE id = auth.uid()::text AND role = 'admin'
    )
  );

-- Only system/admins can insert audit logs
CREATE POLICY "admins_insert_audit_logs" ON audit_logs
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM users
      WHERE id = auth.uid()::text AND role = 'admin'
    )
  );

-- ============================================================================
-- TOKEN TABLES - Secure token management
-- ============================================================================
-- These should have minimal access and be cleaned up regularly

ALTER TABLE email_verification_tokens ENABLE ROW LEVEL SECURITY;
CREATE POLICY "users_view_own_email_tokens" ON email_verification_tokens
  FOR SELECT
  USING (user_id = auth.uid()::text);

ALTER TABLE magic_link_tokens ENABLE ROW LEVEL SECURITY;
-- Magic link tokens have no row-level policy (used during signup)

ALTER TABLE password_reset_tokens ENABLE ROW LEVEL SECURITY;
CREATE POLICY "users_view_own_reset_tokens" ON password_reset_tokens
  FOR SELECT
  USING (user_id = auth.uid()::text);

-- ============================================================================
-- SUMMARY
-- ============================================================================
-- All tables now have RLS enabled with role-based access control:
-- - Users can only access their own data
-- - Admins can access all data for oversight
-- - Hospitals can view available donors and recipients for matching
-- - Sensitive medical data (donors, recipients) is protected
-- - Audit logs are admin-only for compliance
-- - Token tables have minimal access for security
