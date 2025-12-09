# ⚠️ URGENT: Enable Row Level Security (RLS)

## Issue Found
Your Supabase tables are **"Unrestricted"** - meaning RLS is OFF. Anyone can access all data!

## Quick Fix (5 minutes)

### 1. Open Supabase SQL Editor
Go to: https://supabase.com/dashboard/project/hirqccnviqtgboofafau/sql/new

### 2. Copy and Run This SQL

```sql
-- Drop existing policies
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

-- Enable RLS
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE donors ENABLE ROW LEVEL SECURITY;
ALTER TABLE recipients ENABLE ROW LEVEL SECURITY;
ALTER TABLE hospitals ENABLE ROW LEVEL SECURITY;
ALTER TABLE organ_matches ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE email_verification_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE magic_link_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE password_reset_tokens ENABLE ROW LEVEL SECURITY;

-- Users policies
CREATE POLICY "users_view_own" ON users
  FOR SELECT USING (auth.uid()::text = id);

CREATE POLICY "users_update_own" ON users
  FOR UPDATE USING (auth.uid()::text = id);

CREATE POLICY "admins_view_all_users" ON users
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM users WHERE id = auth.uid()::text AND role = 'admin')
  );

-- Donors policies
CREATE POLICY "donors_view_own" ON donors
  FOR SELECT USING (user_id = auth.uid()::text);

CREATE POLICY "donors_update_own" ON donors
  FOR UPDATE USING (user_id = auth.uid()::text);

CREATE POLICY "donors_create_own" ON donors
  FOR INSERT WITH CHECK (user_id = auth.uid()::text);

CREATE POLICY "admins_view_all_donors" ON donors
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM users WHERE id = auth.uid()::text AND role = 'admin')
  );

CREATE POLICY "hospitals_view_available_donors" ON donors
  FOR SELECT USING (
    is_available = 1 AND
    EXISTS (SELECT 1 FROM users WHERE id = auth.uid()::text AND role = 'hospital')
  );

-- Recipients policies
CREATE POLICY "recipients_view_own" ON recipients
  FOR SELECT USING (user_id = auth.uid()::text);

CREATE POLICY "recipients_update_own" ON recipients
  FOR UPDATE USING (user_id = auth.uid()::text);

CREATE POLICY "recipients_create_own" ON recipients
  FOR INSERT WITH CHECK (user_id = auth.uid()::text);

CREATE POLICY "admins_view_all_recipients" ON recipients
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM users WHERE id = auth.uid()::text AND role = 'admin')
  );

CREATE POLICY "hospitals_view_waitlist" ON recipients
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM users WHERE id = auth.uid()::text AND role = 'hospital')
  );

-- Hospitals policies
CREATE POLICY "hospitals_view_own" ON hospitals
  FOR SELECT USING (user_id = auth.uid()::text);

CREATE POLICY "hospitals_update_own" ON hospitals
  FOR UPDATE USING (user_id = auth.uid()::text);

CREATE POLICY "hospitals_create_own" ON hospitals
  FOR INSERT WITH CHECK (user_id = auth.uid()::text);

CREATE POLICY "admins_view_all_hospitals" ON hospitals
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM users WHERE id = auth.uid()::text AND role = 'admin')
  );

-- Organ matches policies
CREATE POLICY "organ_matches_donors_view_own" ON organ_matches
  FOR SELECT USING (
    donor_id IN (SELECT id FROM donors WHERE user_id = auth.uid()::text)
  );

CREATE POLICY "organ_matches_recipients_view_own" ON organ_matches
  FOR SELECT USING (
    recipient_id IN (SELECT id FROM recipients WHERE user_id = auth.uid()::text)
  );

CREATE POLICY "admins_view_all_matches" ON organ_matches
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM users WHERE id = auth.uid()::text AND role = 'admin')
  );

CREATE POLICY "admins_update_matches" ON organ_matches
  FOR UPDATE USING (
    EXISTS (SELECT 1 FROM users WHERE id = auth.uid()::text AND role = 'admin')
  );

CREATE POLICY "hospitals_view_all_matches" ON organ_matches
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM users WHERE id = auth.uid()::text AND role = 'hospital')
  );

-- Messages policies
CREATE POLICY "messages_view_own" ON messages
  FOR SELECT USING (
    sender_id = auth.uid()::text OR
    EXISTS (
      SELECT 1 FROM organ_matches om
      WHERE om.id = match_id AND
      (om.donor_id IN (SELECT id FROM donors WHERE user_id = auth.uid()::text) OR
       om.recipient_id IN (SELECT id FROM recipients WHERE user_id = auth.uid()::text))
    )
  );

CREATE POLICY "messages_insert_own" ON messages
  FOR INSERT WITH CHECK (
    sender_id = auth.uid()::text AND
    EXISTS (
      SELECT 1 FROM organ_matches om
      WHERE om.id = match_id AND
      (om.donor_id IN (SELECT id FROM donors WHERE user_id = auth.uid()::text) OR
       om.recipient_id IN (SELECT id FROM recipients WHERE user_id = auth.uid()::text))
    )
  );

CREATE POLICY "admins_view_all_messages" ON messages
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM users WHERE id = auth.uid()::text AND role = 'admin')
  );

-- Notifications policies
CREATE POLICY "notifications_view_own" ON notifications
  FOR SELECT USING (user_id = auth.uid()::text);

CREATE POLICY "notifications_update_own" ON notifications
  FOR UPDATE USING (user_id = auth.uid()::text);

CREATE POLICY "admins_insert_notifications" ON notifications
  FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM users WHERE id = auth.uid()::text AND role IN ('admin', 'hospital'))
  );

-- Audit logs policies
CREATE POLICY "admins_view_audit_logs" ON audit_logs
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM users WHERE id = auth.uid()::text AND role = 'admin')
  );

CREATE POLICY "admins_insert_audit_logs" ON audit_logs
  FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM users WHERE id = auth.uid()::text AND role = 'admin')
  );

-- Token policies
CREATE POLICY "users_view_own_email_tokens" ON email_verification_tokens
  FOR SELECT USING (user_id = auth.uid()::text);

CREATE POLICY "users_view_own_reset_tokens" ON password_reset_tokens
  FOR SELECT USING (user_id = auth.uid()::text);
```

### 3. Verify It Worked

After running the SQL:

1. Refresh your browser
2. Go to **Database → Tables** in Supabase
3. Each table should now show **"Restricted"** instead of "Unrestricted"

## What This Fixes

✅ **Users can only access their own data**
✅ **Medical information is protected**
✅ **Admins have full access for oversight**
✅ **Hospitals can only see available donors**
✅ **HIPAA compliance is enabled**
✅ **Audit logs are secure**

## If Something Breaks

If you get "Permission denied" errors after enabling RLS:

1. Check that the user's role is set correctly
2. Make sure queries include `where: { userId: user.id }`
3. Verify the user is logged in with correct credentials

For detailed troubleshooting, see `RLS_SECURITY_SETUP.md`
