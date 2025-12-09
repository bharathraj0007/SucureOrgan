# Automatic Migration Setup Guide

## Overview

The organ donation system now includes **automatic migration execution** that initializes your Supabase database and enables Row Level Security (RLS) on startup.

## How It Works

### Migration Flow

1. **App Startup**: When the app loads, it initializes the migration runner
2. **Migration Check**: System checks which migrations have already been executed
3. **Auto-Execution**: Pending migrations run automatically
4. **Migration Tracking**: All executed migrations are logged in `_migration_logs` table
5. **Auth & Dashboard**: After migrations complete, auth state loads and dashboard appears

### Available Migrations

| Version | Name | Purpose |
|---------|------|---------|
| 001 | `init_organ_donation_schema` | Creates all database tables (schema initialization) |
| 002 | `enable_rls_policies` | Enables Row Level Security with role-based access control |

## Required Setup

### 1. Configure Environment Variables

Ensure your `.env.local` has all required Supabase credentials:

```bash
# Create from template
cp .env.local.example .env.local

# Edit and add your Supabase project details:
SUPABASE_URL='https://your-project.supabase.co'
SUPABASE_ANON_KEY='eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...'
SUPABASE_SERVICE_ROLE_KEY='eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...'
VITE_SUPABASE_URL='https://your-project.supabase.co'
VITE_SUPABASE_ANON_KEY='eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...'
```

⚠️ **Important**: The `SUPABASE_SERVICE_ROLE_KEY` is required for automatic migrations to run!

### 2. Start the Application

```bash
npm run dev
```

The app will:
- ✅ Automatically detect your Supabase project
- ✅ Check for pending migrations
- ✅ Execute migrations in order
- ✅ Log migration progress in console
- ✅ Load auth state after migrations complete

## Monitoring Migrations

### Console Output

When migrations run, you'll see detailed logs:

```
🔄 Starting migration runner...
✅ Found 0 previously executed migrations
📋 Running migration 001: Initialize organ donation database schema
✅ Migration 001 completed
📋 Running migration 002: Enable Row Level Security policies
✅ Migration 002 completed
✅ All migrations completed (2 executed)
```

### Checking Migration Status

To check if migrations have been applied:

1. **Browser Console** (F12 → Console tab):
   - Look for migration messages during app startup
   - Check `_migration_logs` table entry

2. **Supabase Dashboard**:
   - Go to `SQL Editor`
   - Run: `SELECT * FROM _migration_logs;`
   - View all executed migrations with timestamps

## Migration Details

### Migration 001: Schema Initialization

Creates all required tables:
- `users` - User accounts and roles
- `donors` - Donor registration data
- `recipients` - Recipient registration data
- `hospitals` - Hospital/organization data
- `organ_matches` - Donor-recipient matching records
- `messages` - Communication between parties
- `notifications` - User alerts and updates
- `audit_logs` - System activity tracking
- `email_verification_tokens` - Email verification
- `magic_link_tokens` - Magic link tokens
- `password_reset_tokens` - Password reset tokens

### Migration 002: RLS Policies

Enables Row Level Security with these access policies:

**Users Table**:
- Users can view/update their own data
- Admins can view all users

**Donors Table**:
- Donors can view/update their own profile
- Admins can view all donors
- Hospitals can view available donors

**Recipients Table**:
- Recipients can view/update their own profile
- Admins can view all recipients
- Hospitals can view waitlist

**Organ Matches Table**:
- Donors/recipients can view their own matches
- Admins can view and update all matches
- Hospitals can view all matches

**Audit Logs**:
- Admin-only access for compliance tracking

## Troubleshooting

### Migrations Not Running

**Problem**: App loads but migrations don't execute

**Solution**:
1. Check browser console (F12) for error messages
2. Verify `SUPABASE_SERVICE_ROLE_KEY` is set in `.env.local`
3. Check Supabase project is accessible (test with `curl https://your-project.supabase.co/rest/v1/`)
4. Restart app: `npm run dev`

### Migration Execution Failed

**Problem**: Console shows migration errors

**Solution**:
1. Check what the error message says
2. If it's a "table already exists" error - this is normal, table was created in previous run
3. If it's a permission error - ensure service role key is correct
4. Run manual RLS setup (see ENABLE_RLS_NOW.md)

### Can't Access Own Data

**Problem**: After login, dashboard appears but tables are empty

**Solution**:
1. Verify RLS is enabled: Check Supabase dashboard → Tables → "RLS enabled" badge
2. Check RLS policies were applied
3. Ensure your user record has correct role (admin/donor/recipient/hospital)
4. If RLS policies failed, manually apply them (see ENABLE_RLS_NOW.md)

## Manual RLS Setup (If Needed)

If automatic migrations don't apply RLS, you can manually enable it:

1. Go to Supabase Dashboard → SQL Editor
2. Copy SQL from `supabase/migrations/002_enable_rls_policies.sql`
3. Paste and execute
4. Refresh your app

See **ENABLE_RLS_NOW.md** for detailed SQL commands.

## Migration Tracking Database

The system creates an `_migration_logs` table to track executed migrations:

```sql
CREATE TABLE _migration_logs (
  id BIGSERIAL PRIMARY KEY,
  version TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  executed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  success BOOLEAN DEFAULT true,
  error TEXT
);
```

Query it to see migration history:

```sql
SELECT version, name, executed_at, success, error 
FROM _migration_logs 
ORDER BY executed_at DESC;
```

## Next Steps

1. ✅ Migrations run automatically on app startup
2. ✅ Check browser console to confirm execution
3. ⚠️ If RLS policies fail to apply automatically, manually run ENABLE_RLS_NOW.md
4. ✅ Test authentication with different roles (donor, recipient, hospital, admin)
5. ✅ Verify data access restrictions are working

## Files Modified

- `src/lib/migrations.ts` - Migration execution engine
- `src/hooks/useMigrations.ts` - React hook for migration management
- `src/App.tsx` - Integration with app startup flow

## Performance Notes

Migrations run once on first app load, then are skipped on subsequent loads (tracked via `_migration_logs` table). Cold startup might take 1-2 seconds while migrations execute.

## Security Notes

- ✅ RLS is enforced at database level
- ✅ Users can only access their own data by default
- ✅ Admins have full access for system oversight
- ✅ All data access is logged in `audit_logs` table
- ✅ Service role key is never exposed to frontend (only used during initialization)

## Support

For issues or questions:
1. Check browser console (F12) for detailed error messages
2. Verify Supabase configuration is correct
3. See ENABLE_RLS_NOW.md for manual RLS setup
4. Check SUPABASE_DATA_ACCESS_GUIDE.md for data access patterns
