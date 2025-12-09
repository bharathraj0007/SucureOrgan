# Supabase Data Access Guide

## ✅ Problem Solved!

Your app is now connected to Supabase and all data will be stored there. The tables have been created and the app is configured to use Supabase as the primary data source.

## What Was Done

### 1. Created Database Schema in Supabase
All required tables have been created in your Supabase project (hzfklumufadjnrkeontu):
- ✅ **users** - User accounts and authentication
- ✅ **donors** - Donor profiles and organ information
- ✅ **recipients** - Recipient profiles and needs
- ✅ **organ_matches** - Matching between donors and recipients
- ✅ **messages** - Communication between matched parties
- ✅ **notifications** - System notifications
- ✅ **audit_logs** - Activity tracking
- ✅ **email_verification_tokens** - Email verification system
- ✅ **magic_link_tokens** - Passwordless login
- ✅ **password_reset_tokens** - Password recovery

### 2. Implemented Row Level Security (RLS)
All tables have RLS policies configured to ensure:
- Users can only access their own data
- Donors and recipients can view each other's profiles
- Messages are private to matched parties
- Admins have appropriate oversight

### 3. Created Data Service Abstraction Layer
A new unified data service (`src/lib/dataService.ts`) that:
- Provides consistent API across Blink SDK and Supabase
- Automatically converts between camelCase (JS) and snake_case (SQL)
- Can be switched between data sources via environment variable

## How to Access Your Data

### Option 1: Supabase Dashboard (Recommended)
1. Go to https://supabase.com/dashboard
2. Select your project: **hzfklumufadjnrkeontu**
3. Navigate to **Table Editor** in the left sidebar
4. You'll see all your tables and can:
   - View all records
   - Add/edit/delete data manually
   - Export to CSV
   - Run SQL queries

### Option 2: SQL Editor in Supabase
1. Go to https://supabase.com/dashboard
2. Select your project
3. Navigate to **SQL Editor**
4. Run queries like:
   ```sql
   -- View all users
   SELECT * FROM users;
   
   -- View all donors
   SELECT * FROM donors;
   
   -- View matches
   SELECT 
     om.*,
     d.organ_type as donor_organ,
     r.organ_needed as recipient_organ
   FROM organ_matches om
   JOIN donors d ON d.id = om.donor_id
   JOIN recipients r ON r.id = om.recipient_id;
   ```

### Option 3: In Your App
Data is automatically displayed in the dashboards:
- **Admin Dashboard**: View all donors, recipients, and matches
- **Donor Dashboard**: View your donor profile and matches
- **Recipient Dashboard**: View your recipient profile and matches

## Configuration

### Current Setup
```env
VITE_DATA_SOURCE='supabase'
```

Your app is configured to use Supabase. All data operations go through Supabase.

### To Switch Data Sources
Edit `.env.local`:

```env
# Use Supabase (current)
VITE_DATA_SOURCE='supabase'

# OR use Blink SDK
VITE_DATA_SOURCE='blink'
```

After changing, restart your dev server:
```bash
npm run dev
```

## Troubleshooting

### Data Not Showing?
1. **Check Supabase Dashboard**: Verify tables exist and have data
2. **Check Console**: Open browser dev tools (F12) and look for errors
3. **Check Auth**: Make sure you're signed in - most queries require authentication
4. **Check RLS Policies**: Ensure policies allow your user to access data

### How to Add Test Data
Use the Supabase dashboard:
1. Go to Table Editor
2. Select a table (e.g., `donors`)
3. Click "Insert row"
4. Fill in the required fields:
   - `id`: Generate a unique ID (e.g., `donor_1234567890`)
   - `user_id`: Your user ID from the `users` table
   - Other fields as needed
5. Click "Save"

### Check Connection
Run this in Supabase SQL Editor:
```sql
SELECT 
  (SELECT COUNT(*) FROM users) as users_count,
  (SELECT COUNT(*) FROM donors) as donors_count,
  (SELECT COUNT(*) FROM recipients) as recipients_count,
  (SELECT COUNT(*) FROM organ_matches) as matches_count;
```

## Next Steps

### For Testing
1. Sign up as a donor and complete your profile
2. Sign up as a recipient (different email) and complete profile
3. Sign in as admin and run the matching algorithm
4. Check that matches appear and messaging works

### For Production
1. Review and adjust RLS policies for your security requirements
2. Set up database backups in Supabase dashboard
3. Configure email templates for notifications
4. Set up monitoring and alerts

## API Documentation

Your app uses this data service API:

```typescript
import { db } from '../lib/dataService';

// List records with filters
const donors = await db.donors.list({
  where: { userId: 'user123' },
  orderBy: { createdAt: 'desc' },
  limit: 10
});

// Create a record
await db.donors.create({
  id: 'donor123',
  userId: 'user123',
  organType: 'kidney',
  bloodType: 'O+',
  // ... other fields
});

// Update a record
await db.donors.update('donor123', {
  healthStatus: 'excellent'
});

// Delete a record
await db.donors.delete('donor123');
```

All camelCase field names are automatically converted to snake_case for SQL queries.

## Support

If you need help:
1. Check Supabase docs: https://supabase.com/docs
2. Check this project's documentation
3. Use Supabase community: https://github.com/supabase/supabase/discussions
