# Data Migration Guide: Blink Database → Supabase

This guide explains how to migrate data from Blink's built-in database to Supabase.

## Overview

Your Organ Donation Management System currently uses **Blink SDK** for database operations, which stores data in Blink's infrastructure. This migration tool allows you to transfer all data to your **Supabase project** for direct access and management.

## Migration Methods

### Method 1: Admin Dashboard (Recommended)

The easiest way to migrate data is through the Admin Dashboard:

1. **Sign in as Admin**
   - Go to your app: https://online-secure-organ-donation-management-system-87lrtq0t.sites.blink.new
   - Sign in with admin credentials
   - Enter the 12-digit admin passcode

2. **Navigate to Data Migration**
   - Click on the "Admin Dashboard"
   - Go to the "Data Migration" tab

3. **Start Migration**
   - Review the important notes about backing up data
   - Click "Start Migration"
   - Monitor progress in real-time
   - View detailed report when complete

4. **Verify Migration**
   - Check the migration summary
   - Verify all tables show successful import
   - Switch to "Database Viewer" tab to inspect the migrated data

### Method 2: Node.js Script

For advanced users or bulk migrations:

```bash
# Run the migration script
node scripts/migrate-data.js
```

This script will:
- Export data from Blink database (via Blink SDK)
- Transform data format (camelCase → snake_case)
- Import data to Supabase in batches
- Generate a detailed migration report

### Method 3: TypeScript Migration Tool

For developers who want more control:

```bash
# Install dependencies
npm install

# Run the TypeScript migration
npm run migrate:blink-to-supabase
```

## What Gets Migrated

The migration transfers all tables and their data:

| Table | Description | Records |
|-------|-------------|---------|
| **users** | User accounts with auth details | All registered users |
| **donors** | Donor registration and medical info | All donor profiles |
| **recipients** | Recipient needs and medical history | All recipient profiles |
| **organ_matches** | Generated organ matches | All matches |
| **messages** | Communication between users | All messages |
| **notifications** | System notifications | All notifications |
| **audit_logs** | Admin action logs | All audit entries |
| **email_verification_tokens** | Email verification tokens | Active tokens |
| **magic_link_tokens** | Passwordless login tokens | Active tokens |
| **password_reset_tokens** | Password reset tokens | Active tokens |

## Data Transformation

During migration, data is automatically transformed:

### Field Name Conversion
- **camelCase** (Blink) → **snake_case** (PostgreSQL)
- Example: `userId` → `user_id`, `organType` → `organ_type`

### Data Type Handling
- **Booleans**: SQLite `0`/`1` strings → PostgreSQL boolean
- **Dates**: ISO 8601 strings preserved
- **JSON**: metadata fields preserved as JSONB

### Relationship Preservation
- Foreign key relationships maintained
- Tables migrated in dependency order to avoid constraint violations

## Pre-Migration Checklist

Before starting migration:

- [ ] **Backup Supabase data** (if any exists)
  ```sql
  -- In Supabase SQL Editor
  SELECT * FROM users;        -- Save results
  SELECT * FROM donors;       -- Save results
  SELECT * FROM recipients;   -- Save results
  -- Repeat for all tables
  ```

- [ ] **Verify Supabase connection**
  ```bash
  npm run check:supabase
  ```

- [ ] **Test in development first**
  - Create a test Supabase project
  - Run migration on test data
  - Verify results before production migration

- [ ] **Check table schemas match**
  - Blink and Supabase tables should have identical structures
  - Run schema validation script if needed

## Post-Migration Steps

After successful migration:

### 1. Verify Data Integrity

```sql
-- In Supabase SQL Editor
-- Check record counts
SELECT 'users' as table_name, COUNT(*) as count FROM users
UNION ALL
SELECT 'donors', COUNT(*) FROM donors
UNION ALL
SELECT 'recipients', COUNT(*) FROM recipients
UNION ALL
SELECT 'organ_matches', COUNT(*) FROM organ_matches;

-- Check foreign key relationships
SELECT COUNT(*) FROM donors WHERE user_id NOT IN (SELECT id FROM users);
SELECT COUNT(*) FROM recipients WHERE user_id NOT IN (SELECT id FROM users);
```

### 2. Update Application Code (Optional)

If you want to switch from Blink SDK to direct Supabase:

```typescript
// Current (Blink SDK)
import { blink } from '@/lib/blink';
const users = await blink.db.users.list();

// Alternative (Direct Supabase)
import { supabase } from '@/lib/supabase';
const { data: users } = await supabase.from('users').select('*');
```

### 3. Set Up Row Level Security (RLS)

Enable RLS policies in Supabase:

```sql
-- Enable RLS
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE donors ENABLE ROW LEVEL SECURITY;
ALTER TABLE recipients ENABLE ROW LEVEL SECURITY;

-- Example: Users can only see their own data
CREATE POLICY "Users can view own data"
  ON users FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "Donors can view own profile"
  ON donors FOR SELECT
  USING (auth.uid() = user_id);
```

### 4. Configure Real-time Subscriptions (Optional)

Enable real-time updates in Supabase:

```typescript
const channel = supabase
  .channel('organ-matches')
  .on('postgres_changes', 
    { event: 'INSERT', schema: 'public', table: 'organ_matches' },
    (payload) => {
      console.log('New match created:', payload);
    }
  )
  .subscribe();
```

## Troubleshooting

### Migration Fails with "Supabase not initialized"

**Solution**: Check your environment variables:

```bash
# .env.local
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```

### Some Records Failed to Import

**Common causes**:
- Duplicate IDs (already exist in Supabase)
- Foreign key constraint violations
- Invalid data format

**Solution**: Check the migration report for specific errors and manually fix problem records.

### "CORS error" when calling Supabase

**Solution**: Add your domain to Supabase allowed origins:
1. Go to Supabase Dashboard
2. Settings → API
3. Add your app URL to "Site URL"

### Migration is Very Slow

**Optimization tips**:
- Increase batch size (default: 100 records/batch)
- Disable RLS temporarily during migration
- Use service_role key instead of anon key
- Run migration during off-peak hours

## Migration Safety

The migration tool is designed to be **non-destructive**:

✅ **Safe**:
- Data is copied (not moved)
- Original Blink data remains intact
- Migration can be retried if it fails
- Existing Supabase data is preserved (INSERT only, no DELETE)

⚠️ **Caution**:
- Running migration multiple times may create duplicates
- Use `ON CONFLICT DO NOTHING` for idempotent migrations
- Always backup before migration

## Rollback Strategy

If you need to revert after migration:

### Option 1: Keep Using Blink SDK
The Blink database is unchanged. Simply continue using the app as-is.

### Option 2: Clear Supabase Data
```sql
-- Delete migrated data (use with caution!)
TRUNCATE TABLE organ_matches CASCADE;
TRUNCATE TABLE messages CASCADE;
TRUNCATE TABLE notifications CASCADE;
TRUNCATE TABLE donors CASCADE;
TRUNCATE TABLE recipients CASCADE;
TRUNCATE TABLE audit_logs CASCADE;
TRUNCATE TABLE email_verification_tokens CASCADE;
TRUNCATE TABLE magic_link_tokens CASCADE;
TRUNCATE TABLE password_reset_tokens CASCADE;
TRUNCATE TABLE users CASCADE;
```

### Option 3: Restore from Backup
Use Supabase's point-in-time recovery:
1. Go to Supabase Dashboard
2. Database → Backups
3. Select backup before migration
4. Click "Restore"

## Support

If you encounter issues:

1. **Check migration logs** - The tool provides detailed error messages
2. **Review this guide** - Common issues are documented above
3. **Inspect database** - Use Supabase SQL Editor to investigate
4. **Contact support** - Reach out with migration report and error logs

## Migration Report Example

After migration, you'll see a report like this:

```
📊 MIGRATION REPORT
============================================================

✅ users                          150/150 records
✅ donors                          45/45 records
✅ recipients                      38/38 records
✅ organ_matches                   12/12 records
✅ messages                        87/87 records
✅ notifications                   156/156 records
✅ audit_logs                      234/234 records
⚠️ email_verification_tokens      0/0 records (empty)
⚠️ magic_link_tokens              0/0 records (empty)
⚠️ password_reset_tokens          0/0 records (empty)

------------------------------------------------------------
Total Records Exported: 722
Total Records Imported: 722
Success Rate: 100%
Tables Successful: 10/10
Tables Failed: 0/10
============================================================

🎉 Migration completed successfully!
```

## Next Steps

After successful migration:

1. ✅ Verify all data is present in Supabase
2. ✅ Test application functionality
3. ✅ Set up RLS policies for security
4. ✅ Configure backups in Supabase
5. ✅ Update documentation with new database details
6. ✅ Train team on Supabase dashboard access

---

**Last Updated**: 2025-11-24  
**Version**: 1.0.0  
**Status**: Production Ready
