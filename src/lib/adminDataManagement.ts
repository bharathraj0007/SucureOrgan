/**
 * Admin Data Management Utilities
 * 
 * This module provides utilities for administrators to manage and clear user data
 * from the system. It includes functions for full database cleanup and individual
 * user data removal.
 */

/**
 * Complete user data deletion order (CASCADE safe):
 * 
 * 1. audit_logs - Records audits for user_id (foreign key to users)
 * 2. organ_matches - Links donors and recipients (depends on donors/recipients)
 * 3. donors - User donor records (foreign key to users)
 * 4. recipients - User recipient records (foreign key to users)
 * 5. email_verification_tokens - Email verification (foreign key to users)
 * 6. password_reset_tokens - Password reset (foreign key to users)
 * 7. magic_link_tokens - Magic links (email-based, related to users)
 * 8. users - Primary user records (no dependencies within this app)
 */

export const USER_DATA_DELETION_ORDER = [
  'audit_logs',
  'organ_matches',
  'donors',
  'recipients',
  'email_verification_tokens',
  'password_reset_tokens',
  'magic_link_tokens',
  'users'
];

/**
 * SQL statement to delete all user data in CASCADE-safe order
 */
export const CLEAR_ALL_USER_DATA_SQL = `
  -- Delete all audit logs
  DELETE FROM audit_logs;

  -- Delete all organ matches (depends on donors and recipients)
  DELETE FROM organ_matches;

  -- Delete all donor records
  DELETE FROM donors;

  -- Delete all recipient records
  DELETE FROM recipients;

  -- Delete all token records
  DELETE FROM email_verification_tokens;
  DELETE FROM password_reset_tokens;
  DELETE FROM magic_link_tokens;

  -- Delete all users
  DELETE FROM users;
`;

/**
 * SQL to verify data deletion
 */
export const VERIFY_USER_DATA_CLEARED_SQL = `
  SELECT 
    (SELECT COUNT(*) FROM users) as users_count,
    (SELECT COUNT(*) FROM donors) as donors_count,
    (SELECT COUNT(*) FROM recipients) as recipients_count,
    (SELECT COUNT(*) FROM organ_matches) as organ_matches_count,
    (SELECT COUNT(*) FROM audit_logs) as audit_logs_count,
    (SELECT COUNT(*) FROM email_verification_tokens) as email_verification_count,
    (SELECT COUNT(*) FROM password_reset_tokens) as password_reset_count,
    (SELECT COUNT(*) FROM magic_link_tokens) as magic_link_count;
`;

/**
 * SQL to get current data counts
 */
export const GET_USER_DATA_COUNTS_SQL = `
  SELECT 
    (SELECT COUNT(*) FROM users) as users_count,
    (SELECT COUNT(*) FROM donors) as donors_count,
    (SELECT COUNT(*) FROM recipients) as recipients_count,
    (SELECT COUNT(*) FROM organ_matches) as organ_matches_count,
    (SELECT COUNT(*) FROM audit_logs) as audit_logs_count,
    (SELECT COUNT(*) FROM email_verification_tokens) as email_verification_count,
    (SELECT COUNT(*) FROM password_reset_tokens) as password_reset_count,
    (SELECT COUNT(*) FROM magic_link_tokens) as magic_link_count;
`;

/**
 * SQL to delete specific user and related data
 * @param userId - The user ID to delete
 */
export const getDeleteSpecificUserSQL = (userId: string) => `
  -- Delete organ matches where user is donor
  DELETE FROM organ_matches 
  WHERE donor_id IN (SELECT id FROM donors WHERE user_id = '${userId}');

  -- Delete organ matches where user is recipient
  DELETE FROM organ_matches 
  WHERE recipient_id IN (SELECT id FROM recipients WHERE user_id = '${userId}');

  -- Delete donor record
  DELETE FROM donors WHERE user_id = '${userId}';

  -- Delete recipient record
  DELETE FROM recipients WHERE user_id = '${userId}';

  -- Delete audit logs
  DELETE FROM audit_logs WHERE user_id = '${userId}';

  -- Delete tokens
  DELETE FROM email_verification_tokens WHERE user_id = '${userId}';
  DELETE FROM password_reset_tokens WHERE user_id = '${userId}';

  -- Delete user
  DELETE FROM users WHERE id = '${userId}';
`;

export interface DataClearanceResult {
  success: boolean;
  message: string;
  timestamp: string;
  deletedRecords?: {
    users: number;
    donors: number;
    recipients: number;
    organ_matches: number;
    audit_logs: number;
    email_verification_tokens: number;
    password_reset_tokens: number;
    magic_link_tokens: number;
  };
  error?: string;
}

export interface AdminAuditLog {
  action: 'clear_all_users' | 'clear_specific_user' | 'export_user_data' | 'verify_deletion';
  performedBy: string;
  timestamp: string;
  details: {
    userId?: string;
    rowsAffected?: number;
    reason?: string;
  };
}

/**
 * Generate audit log for admin data operations
 */
export function generateAdminAuditLog(
  action: AdminAuditLog['action'],
  performedBy: string,
  details: AdminAuditLog['details']
): AdminAuditLog {
  return {
    action,
    performedBy,
    timestamp: new Date().toISOString(),
    details
  };
}

/**
 * Validation function to ensure safe deletion
 */
export function validateDeletionRequest(userId?: string): { valid: boolean; error?: string } {
  if (userId !== undefined && !userId.trim()) {
    return { valid: false, error: 'User ID cannot be empty' };
  }
  return { valid: true };
}
