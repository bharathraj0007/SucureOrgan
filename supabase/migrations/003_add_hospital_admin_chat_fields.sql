-- Migration: Add Hospital-Admin Chat Support
-- This migration adds fields to support hospital-admin communication separate from donor-recipient messaging

-- Add new fields to messages table for hospital-admin chat
ALTER TABLE messages 
ADD COLUMN IF NOT EXISTS conversation_id TEXT,
ADD COLUMN IF NOT EXISTS sender_name TEXT,
ADD COLUMN IF NOT EXISTS hospital_id TEXT,
ADD COLUMN IF NOT EXISTS hospital_name TEXT,
ADD COLUMN IF NOT EXISTS admin_id TEXT,
ADD COLUMN IF NOT EXISTS donor_id TEXT,
ADD COLUMN IF NOT EXISTS recipient_id TEXT,
ADD COLUMN IF NOT EXISTS subject TEXT;

-- Make match_id nullable since not all messages are match-related
ALTER TABLE messages
ALTER COLUMN match_id DROP NOT NULL;

-- Create an index on conversation_id for better query performance
CREATE INDEX IF NOT EXISTS idx_messages_conversation_id ON messages(conversation_id);

-- Update the policy to support hospital-admin messaging
-- Drop existing message policies
DROP POLICY IF EXISTS "messages_view_own" ON messages;
DROP POLICY IF EXISTS "messages_insert_own" ON messages;
DROP POLICY IF EXISTS "admins_view_all_messages" ON messages;

-- Recreate message policies with support for hospital-admin conversations
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;

-- Users can view messages related to their matches or conversations
CREATE POLICY "messages_view_own_v2" ON messages
  FOR SELECT
  USING (
    -- Original match-based access
    sender_id = auth.uid()::text OR
    EXISTS (
      SELECT 1 FROM organ_matches om
      WHERE om.id = match_id AND
      (om.donor_id IN (SELECT id FROM donors WHERE user_id = auth.uid()::text) OR
       om.recipient_id IN (SELECT id FROM recipients WHERE user_id = auth.uid()::text))
    ) OR
    -- Hospital-admin conversation access
    EXISTS (
      SELECT 1 FROM users u
      WHERE u.id = auth.uid()::text AND
      (u.role = 'admin' OR u.role = 'hospital')
    )
  );

-- Users can create messages in their own matches or conversations
CREATE POLICY "messages_insert_own_v2" ON messages
  FOR INSERT
  WITH CHECK (
    sender_id = auth.uid()::text AND
    (
      -- Original match-based check
      (match_id IS NOT NULL AND
       EXISTS (
         SELECT 1 FROM organ_matches om
         WHERE om.id = match_id AND
         (om.donor_id IN (SELECT id FROM donors WHERE user_id = auth.uid()::text) OR
          om.recipient_id IN (SELECT id FROM recipients WHERE user_id = auth.uid()::text))
       )) OR
      -- Hospital-admin conversation check
      (conversation_id IS NOT NULL AND
       EXISTS (
         SELECT 1 FROM users u
         WHERE u.id = auth.uid()::text AND
         (u.role = 'admin' OR u.role = 'hospital')
       ))
    )
  );

-- Admins can view and manage all messages
CREATE POLICY "admins_view_all_messages_v2" ON messages
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE id = auth.uid()::text AND role = 'admin'
    )
  );

-- Verify migration completed
SELECT 'Hospital-Admin Chat fields added successfully!' as status;
