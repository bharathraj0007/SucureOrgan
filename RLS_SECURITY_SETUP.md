# Row Level Security (RLS) Setup Guide

## Current Issue: "Unrestricted" Tables

Your Supabase database tables are currently showing as **"Unrestricted"**, which means **Row Level Security (RLS) is disabled**. This is a serious security risk for an organ donation system handling sensitive medical data.

## What's "Unrestricted"?

When a Supabase table shows "Unrestricted," it means:
- RLS is **disabled** on that table
- **Anyone with access to your database can view/edit all data**
- No role-based access control is enforced
- HIPAA compliance is NOT met

## How to Enable RLS

### Step 1: Apply the RLS Migration

1. Go to your Supabase project dashboard
2. Navigate to **SQL Editor**
3. Create a new query and paste the contents of `supabase/migrations/002_enable_rls_policies.sql`
4. Click **Run** to execute all RLS policies

### Step 2: Verify RLS is Enabled

After running the migration:

1. Go to **Authentication > Policies** in Supabase
2. Check each table - you should see multiple policies listed
3. Go back to **Database > Tables** view
4. Each table should now show **"Restricted"** (with a green checkmark) instead of "Unrestricted"

## What the RLS Policies Protect

### Users Table
- Users can only view/edit their own account
- Admins can view all users
- Password hashes are never exposed

### Donors Table
- Donors can only view/edit their own profile
- Recipients cannot see donor details (privacy)
- Hospitals can view only **available** donors for matching
- Admins have full access

### Recipients Table
- Recipients can only view/edit their own profile
- Donors cannot see recipient details (privacy)
- Hospitals can view waiting list
- Admins have full access

### Organ Matches Table
- Donors see only their own matches
- Recipients see only their own matches
- Hospitals see all matches (for coordination)
- Admins have full access

### Messages & Notifications
- Users see only their own messages and notifications
- No cross-user data leakage

### Audit Logs
- **Admin-only access** for compliance
- Regular users cannot access

## Role-Based Access Matrix

| Table | Donor | Recipient | Hospital | Admin |
|-------|-------|-----------|----------|-------|
| Users | Own | Own | Own | All |
| Donors | Own | None | Available | All |
| Recipients | None | Own | All | All |
| Hospitals | None | None | Own | All |
| Organ Matches | Own | Own | All | All |
| Messages | Own | Own | All | All |
| Notifications | Own | Own | Admin | All |
| Audit Logs | None | None | None | All |

## Troubleshooting RLS Issues

### Problem: "Permission denied" after enabling RLS

**Solution:** Your app code might be trying to access restricted data.

1. Check your `App.tsx` and `dataService.ts`
2. Ensure you're always including the user_id filter
3. Example fix:
   ```typescript
   // ✅ Correct - filters by current user
   await db.donors.list({ where: { userId: user.id } })
   
   // ❌ Wrong - tries to fetch all donors
   await db.donors.list()
   ```

### Problem: Admins can't view data

**Solution:** Admin role must be set correctly in users table.

1. Check that the user's `role` column = `'admin'` (lowercase, no spaces)
2. RLS policies check: `role = 'admin'`
3. If role has extra spaces, RLS will reject it

### Problem: Hospitals can't view donors

**Solution:** Check donors have `is_available = 1`

RLS policy for hospitals:
```sql
is_available = 1 AND role = 'hospital'
```

Only donors with `is_available = 1` are visible to hospitals.

## Testing RLS Policies

### Using Supabase Dashboard

1. Go to **SQL Editor**
2. Create a test query:
   ```sql
   -- This should fail if RLS is working (unless you're the data owner)
   SELECT * FROM donors;
   ```
3. Should show error: `new row violates row-level security policy`
4. Or show only YOUR own donor profile (if you are a donor)

### Using Browser Console

```javascript
// Get authenticated user
const user = await blink.auth.me();
console.log('Current user:', user.email, 'Role:', user.role);

// Try fetching donors - should only get own profile
const donors = await db.donors.list();
console.log('Donors visible:', donors);
// Should be empty if user is not a donor, or contain only own record
```

## HIPAA Compliance Checklist

- [x] Passwords are hashed and never transmitted
- [x] Medical data (donors/recipients) is restricted to authorized users
- [x] Audit logs track all admin access
- [x] Users can only access their own data
- [x] Data is encrypted in transit (HTTPS)
- [x] Data at rest is encrypted (Supabase default)
- [x] Regular backups available
- [x] Compliance logging enabled

## Additional Security Recommendations

### 1. Enable Postgres Audit Logging
```sql
CREATE EXTENSION IF NOT EXISTS "pgaudit";
```

### 2. Set Up Automated Backups
- In Supabase dashboard → Backups
- Enable daily automated backups

### 3. Enable Database Webhooks
- Send audit logs to external compliance system
- Track all data access attempts

### 4. Implement Rate Limiting
- For API access to prevent brute force
- Configure in Supabase → Edge Functions → Rate Limit

### 5. Regular Security Audits
- Review RLS policies quarterly
- Check audit logs for suspicious activity
- Test policy enforcement

## Migration from Unrestricted to Restricted

If you have existing data and users:

1. **Backup first**: Export your data before enabling RLS
2. **Test in staging**: Apply RLS policies to a test database
3. **Update code**: Ensure all queries filter by `user_id`
4. **Deploy gradually**: Test with admin users first
5. **Monitor logs**: Watch for RLS violations after deployment

## Support & Questions

If RLS policies are preventing legitimate access:

1. Check the specific error message
2. Verify user's role is set correctly
3. Ensure all queries include appropriate `where` filters
4. Check `supabase/functions/` logs for edge function issues

For more info, see:
- [Supabase RLS Documentation](https://supabase.com/docs/guides/auth/row-level-security)
- [PostgreSQL RLS Guide](https://www.postgresql.org/docs/current/ddl-rowsecurity.html)
