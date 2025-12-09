# How to Connect to a Different Supabase Project

This guide explains how to switch your Organ Donation Management System to use a different Supabase project.

## Current Setup

Your app currently uses **Blink SDK** which automatically manages Supabase connections. The Supabase connection details are stored in:
- `.env.local` - Environment variables for your Supabase project
- Blink Dashboard - Project settings

## Step 1: Get Your New Supabase Credentials

1. Go to https://supabase.com and sign in to your account
2. Select your **new Supabase project** from the dashboard
3. Click **Settings** → **API**
4. Copy the following values:
   - **Project URL** (e.g., `https://xxxxxxxxxxxx.supabase.co`)
   - **Anon Key** (public, safe for frontend)
   - **Service Role Key** (secret, keep private)

## Step 2: Update Environment Variables

Update your `.env.local` file with the new Supabase credentials:

```env
# New Supabase Project URL
SUPABASE_URL='https://YOUR_NEW_PROJECT.supabase.co'
SUPABASE_ANON_KEY='YOUR_NEW_ANON_KEY_HERE'
SUPABASE_SERVICE_ROLE_KEY='YOUR_NEW_SERVICE_ROLE_KEY_HERE'

# Frontend-accessible variables (Vite prefix)
VITE_SUPABASE_URL='https://YOUR_NEW_PROJECT.supabase.co'
VITE_SUPABASE_ANON_KEY='YOUR_NEW_ANON_KEY_HERE'
```

**Important:** Do NOT commit `.env.local` to Git. It contains sensitive secrets.

## Step 3: (Optional) Update Blink Dashboard Connection

If using Blink's direct Supabase integration:

1. Open your project at https://blink.new
2. Navigate to **Project Settings** → **Integrations** → **Supabase**
3. Click **Disconnect** to remove the old connection
4. Click **Connect to Supabase** and enter your new project credentials
5. Select the region and confirm

## Step 4: Database Schema Migration

Your new Supabase project needs the same database schema. Options:

### Option A: Export and Import (Recommended for production)
1. In **old project**: Settings → Data → Export → Choose all tables
2. In **new project**: SQL Editor → Create new query → Paste exported SQL
3. Run the query to create tables

### Option B: Use Supabase CLI (Advanced)
```bash
# List migrations
supabase db pull

# Push to new project
supabase db push --project-id YOUR_NEW_PROJECT_ID
```

### Option C: Manual Recreation
Use the SQL schema below to create all required tables in your new project.

## Required Database Tables Schema

```sql
-- Users table (handled by Supabase Auth, but add custom fields)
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
  metadata TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  last_sign_in TEXT NOT NULL
);

-- Donors table
CREATE TABLE IF NOT EXISTS donors (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id),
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

-- Recipients table
CREATE TABLE IF NOT EXISTS recipients (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id),
  organ_needed TEXT NOT NULL,
  urgency_level TEXT NOT NULL,
  medical_condition TEXT NOT NULL,
  time_on_waitlist INTEGER DEFAULT 0,
  registration_date TEXT DEFAULT CURRENT_TIMESTAMP,
  match_status TEXT DEFAULT 'waiting',
  location TEXT,
  blood_type TEXT
);

-- Organ matches table
CREATE TABLE IF NOT EXISTS organ_matches (
  id TEXT PRIMARY KEY,
  donor_id TEXT NOT NULL REFERENCES donors(id),
  recipient_id TEXT NOT NULL REFERENCES recipients(id),
  organ_type TEXT NOT NULL,
  compatibility_score INTEGER,
  match_date TEXT DEFAULT CURRENT_TIMESTAMP,
  status TEXT DEFAULT 'pending',
  admin_notes TEXT
);

-- Messages table
CREATE TABLE IF NOT EXISTS messages (
  id TEXT PRIMARY KEY,
  match_id TEXT NOT NULL REFERENCES organ_matches(id),
  sender_id TEXT NOT NULL REFERENCES users(id),
  sender_role TEXT NOT NULL,
  message TEXT NOT NULL,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  is_read INTEGER DEFAULT 0
);

-- Notifications table
CREATE TABLE IF NOT EXISTS notifications (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id),
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  type TEXT NOT NULL,
  related_id TEXT,
  is_read INTEGER DEFAULT 0,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

-- Audit logs table
CREATE TABLE IF NOT EXISTS audit_logs (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id),
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT,
  timestamp TEXT DEFAULT CURRENT_TIMESTAMP,
  details TEXT
);

-- Authentication tokens tables (for custom auth)
CREATE TABLE IF NOT EXISTS email_verification_tokens (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id),
  token_hash TEXT NOT NULL,
  lookup_hash TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS password_reset_tokens (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id),
  token_hash TEXT NOT NULL,
  lookup_hash TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS magic_link_tokens (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  token_hash TEXT NOT NULL,
  lookup_hash TEXT NOT NULL,
  redirect_url TEXT,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL
);
```

## Step 5: Update Authentication Settings

In your new Supabase project, configure authentication:

1. Go to **Authentication** → **Providers**
2. Enable **Email** (or OAuth providers if needed)
3. Go to **Authentication** → **Email Templates**
4. Customize email templates for password resets, verifications, etc.
5. Set **Site URL** to your app's production URL (e.g., `https://yourapp.live.blink.new`)

## Step 6: Test the Connection

1. Start your local dev server: `npm run dev`
2. Try signing up with a test account
3. Check if data is saved in your new Supabase project
4. Verify the dashboard loads user data correctly

## Troubleshooting

### Issue: "Invalid API Key" Error
**Solution:** 
- Verify the credentials in `.env.local` are correct
- Check that the Anon Key is from the new Supabase project
- Reload the browser after updating `.env.local`

### Issue: Tables Don't Exist
**Solution:**
- Run the SQL schema in your new project's SQL Editor
- Verify all tables were created: Go to **SQL Editor** → **Your Project** and run:
  ```sql
  SELECT table_name FROM information_schema.tables WHERE table_schema='public';
  ```

### Issue: Auth Not Working
**Solution:**
- Check Supabase project settings → **Authentication** → **Email**
- Verify **Confirm email** settings match your requirements
- Check **Site URL** is correctly configured

### Issue: Data Not Persisting
**Solution:**
- Verify user is authenticated (check browser console)
- Check RLS (Row Level Security) policies aren't blocking inserts
- Go to **Authentication** → **Policies** and verify permissions

## Advanced: Multiple Supabase Projects

If you need to switch between multiple projects dynamically:

1. Create separate `.env` files:
   - `.env.local` - Development (current setup)
   - `.env.production` - Production (optional, for different project)

2. Update `src/lib/blink.ts` to support dynamic configuration:
   ```typescript
   const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
   const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
   
   // Your Blink SDK initialization would use these
   ```

3. Build for different environments:
   ```bash
   npm run build  # Uses .env.local
   ```

## Support

For Supabase-specific help:
- **Supabase Docs:** https://supabase.com/docs
- **Supabase Discord:** https://discord.supabase.com
- **Blink Support:** support@blink.new

For connection issues in this app:
- Check console logs (F12 → Console tab)
- Verify `.env.local` has the correct credentials
- Ensure the Supabase project has all required tables
