# Supabase Data Visibility Guide

## Problem Statement
You can't see any user data in your Supabase dashboard. This guide explains why and how to access your data.

---

## Why You Can't See Data in Supabase Dashboard

### Current Architecture
Your app uses **Blink SDK** as the primary data source, NOT direct Supabase queries.

```
┌─────────────────────────────────────────────────────────┐
│  Your Organ Donation App (React + Vite)                 │
│                                                          │
│  Uses: Blink SDK (@blinkdotnew/sdk)                     │
│  - Authentication: blink.auth.signUp/signIn             │
│  - Database: blink.db (custom database abstraction)     │
│  - Not directly querying Supabase tables                │
└─────────────────────────────────────────────────────────┘
         ↓
┌─────────────────────────────────────────────────────────┐
│  Blink Platform                                          │
│  - Manages auth tokens                                   │
│  - Manages database operations                           │
│  - May use Supabase internally                           │
└─────────────────────────────────────────────────────────┘
         ↓
┌─────────────────────────────────────────────────────────┐
│  Supabase (Your Project)                                │
│  URL: https://hzfklumufadjnrkeontu.supabase.co          │
│  - PostgreSQL Database                                   │
│  - Authentication system                                │
│  - Tables: users, donors, recipients, etc.              │
└─────────────────────────────────────────────────────────┘
```

---

## How to Access Your Data

### Method 1: Supabase Dashboard (Recommended)

1. **Go to Supabase Console**
   - URL: https://supabase.com/dashboard/projects
   - Click on your project: `darshudarshan58858-cell's Project`

2. **Navigate to Database Section**
   - In left sidebar: Click **Database** → **Tables**
   - You should see these tables:
     - `audit_logs`
     - `donors`
     - `email_verification_tokens`
     - `magic_link_tokens`
     - `messages`
     - `notifications`
     - `organ_matches`
     - `password_reset_tokens`
     - `recipients`
     - `users`

3. **View User Data**
   - Click on **`users`** table
   - You should see rows with columns:
     - `id` - User ID (UUID)
     - `email` - User email address
     - `role` - User role (admin, donor, recipient)
     - `display_name` - User's full name
     - `created_at` - Registration timestamp
     - `metadata` - JSON with additional user info
     - Other fields: phone, avatar_url, password_hash, etc.

4. **View Donor Data**
   - Click on **`donors`** table
   - See registered donors with:
     - `user_id` - Links to users table
     - `organ_type` - Type of organ they can donate
     - `blood_type` - Blood type
     - `is_available` - Availability status (1=available, 0=unavailable)
     - `health_status` - Current health status
     - Other medical info

5. **View Recipient Data**
   - Click on **`recipients`** table
   - See registered recipients with:
     - `user_id` - Links to users table
     - `organ_needed` - Organ type needed
     - `urgency_level` - Priority level (critical, high, medium, low)
     - `blood_type` - Blood type for matching
     - `match_status` - Current status (waiting, matched, transplanted)

---

### Method 2: SQL Editor in Supabase

1. **Open SQL Editor**
   - In Supabase Dashboard: **SQL Editor** (left sidebar)
   - Click **New Query**

2. **Query User Data**
   ```sql
   -- Get all users
   SELECT id, email, role, display_name, created_at FROM public.users;
   
   -- Get all donors
   SELECT u.id, u.email, d.organ_type, d.blood_type, d.is_available 
   FROM public.donors d
   JOIN public.users u ON d.user_id = u.id;
   
   -- Get all recipients
   SELECT u.id, u.email, r.organ_needed, r.urgency_level, r.blood_type
   FROM public.recipients r
   JOIN public.users u ON r.user_id = u.id;
   
   -- Get organ matches
   SELECT om.id, om.status, om.compatibility_score,
          d_user.email as donor_email, r_user.email as recipient_email
   FROM public.organ_matches om
   JOIN public.donors d ON om.donor_id = d.id
   JOIN public.recipients r ON om.recipient_id = r.id
   JOIN public.users d_user ON d.user_id = d_user.id
   JOIN public.users r_user ON r.user_id = r_user.id;
   ```

3. **Click Execute** to run the query and see results

---

### Method 3: Your App's Admin Dashboard

1. **Sign in as Admin**
   - Email: Any admin user email
   - Password: Any admin password
   - Pass Key: `123456789012`

2. **Admin Dashboard shows:**
   - Total Donors registered
   - Total Recipients registered
   - Pending matches
   - Recent activity
   - Run matching algorithm button
   - View notifications

---

## Troubleshooting: Why Data Might Not Appear

### 1. **No Users Signed Up Yet**
   - Solution: Sign up at least one user in your app
   - The app only creates user records when someone registers

### 2. **Row-Level Security (RLS) Policies Enabled**
   - If RLS is enabled, only authenticated users can see their own data
   - Admin/service role can see all data
   - To bypass: Use service_role key in SQL editor (if you have it enabled)

### 3. **Wrong Project Connected**
   - Verify you're in the correct Supabase project:
     ```
     Project ID: hzfklumufadjnrkeontu
     URL: https://hzfklumufadjnrkeontu.supabase.co
     ```

### 4. **Environment Variables Not Set**
   - Check `.env.local` has:
     ```
     SUPABASE_URL='https://hzfklumufadjnrkeontu.supabase.co'
     SUPABASE_ANON_KEY='...'
     VITE_SUPABASE_URL='...'
     VITE_SUPABASE_ANON_KEY='...'
     ```

---

## Database Schema Reference

### users table
```
id (UUID PK)
email (TEXT, UNIQUE)
role (TEXT) - 'admin', 'donor', 'recipient', 'hospital'
display_name (TEXT)
phone (TEXT)
avatar_url (TEXT)
email_verified (INT) - 0 or 1
phone_verified (INT) - 0 or 1
password_hash (TEXT)
metadata (JSONB) - { bloodType, fullName, userRole, etc. }
created_at (TIMESTAMP)
updated_at (TIMESTAMP)
last_sign_in (TIMESTAMP)
```

### donors table
```
id (TEXT PK)
user_id (TEXT FK → users.id)
organ_type (TEXT) - 'heart', 'kidney', 'liver', etc.
blood_type (TEXT) - 'A+', 'B-', 'O+', etc.
is_available (INT) - 0=unavailable, 1=available
health_status (TEXT) - 'healthy', 'monitored', 'unwell'
medical_history (TEXT)
location (TEXT)
weight (REAL)
height (REAL)
registration_date (TIMESTAMP)
last_checkup_date (TIMESTAMP)
```

### recipients table
```
id (TEXT PK)
user_id (TEXT FK → users.id)
organ_needed (TEXT) - 'heart', 'kidney', 'liver', etc.
urgency_level (TEXT) - 'critical', 'high', 'medium', 'low'
blood_type (TEXT)
medical_condition (TEXT)
match_status (TEXT) - 'waiting', 'matched', 'transplanted'
time_on_waitlist (INT) - Days on list
location (TEXT)
registration_date (TIMESTAMP)
```

### organ_matches table
```
id (TEXT PK)
donor_id (TEXT FK → donors.id)
recipient_id (TEXT FK → recipients.id)
organ_type (TEXT)
compatibility_score (INT) - 0-100
status (TEXT) - 'pending', 'approved', 'rejected', 'completed'
admin_notes (TEXT)
match_date (TIMESTAMP)
```

### Other Tables
- **messages** - Communication between donors and recipients
- **notifications** - System notifications for users
- **audit_logs** - Audit trail of admin actions
- **email_verification_tokens** - Email verification records
- **password_reset_tokens** - Password reset requests
- **magic_link_tokens** - Passwordless login tokens

---

## Quick Access URLs

### Supabase Dashboard
- **Main**: https://supabase.com/dashboard/projects
- **Your Project**: https://supabase.com/dashboard/project/hzfklumufadjnrkeontu

### Your App
- **Live Site**: https://online-secure-organ-donation-management-system-87lrtq0t.sites.blink.new
- **GitHub**: https://github.com/bharathraj0007/Organ1

---

## Next Steps

1. **Sign up a test user** in your app with a specific role (donor/recipient/admin)
2. **Check Supabase dashboard** to see if the user appears in the users table
3. **Register as donor/recipient** in the app
4. **Check Supabase dashboard** to see if records appear in donors/recipients tables
5. **Run matching algorithm** from admin dashboard
6. **Check organ_matches table** in Supabase for results

If you still don't see data, please share:
- Screenshot of Supabase dashboard users table
- Console logs from your browser DevTools
- Exact error messages (if any)

---

## Switching to Direct Supabase Auth (Optional)

If you want to switch from Blink SDK to direct Supabase authentication:

1. Update `src/lib/authSwitcher.ts`:
   ```typescript
   export const AUTH_MODE: 'blink' | 'supabase' = 'supabase'; // Change from 'blink'
   ```

2. The app will then use Supabase directly instead of Blink SDK

3. This is optional - Blink SDK works fine and handles everything internally

---

**Last Updated**: November 24, 2025  
**Project**: Online Secure Organ Donation Management System  
**Supabase Project ID**: hzfklumufadjnrkeontu
