# Database Synchronization Explained

## The Problem

Your app has **10 tables created in Supabase**, but they were **empty** because of a data synchronization issue:

1. **Authentication happens in Blink SDK** - When users sign up, Blink SDK creates user records in its own authentication system
2. **Data queries happen in Supabase** - The app queries the Supabase database for user data
3. **No sync between them** - The Blink auth users weren't being copied to the Supabase `users` table

## The Solution

We implemented **automatic user synchronization** in three places:

### 1. On User Signup (`AuthDialog.tsx`)
When a user creates an account:
- Blink SDK creates the auth user
- We **immediately sync** the user to Supabase `users` table
- The sync includes: id, email, role, displayName, timestamps
- This ensures the user exists in the database for all queries

### 2. On User Signin (`AuthDialog.tsx`)
When a user signs in:
- Blink SDK authenticates the user
- We **check if the user exists** in the Supabase `users` table
- If not, we create it (handles legacy users)
- If yes, we update `lastSignIn` timestamp

### 3. On Auth State Change (`App.tsx`)
When the app loads or auth state changes:
- The auth state listener fires
- We **check if the user exists** in the database
- If not, we create it automatically
- This catches any edge cases where sync failed

## Data Flow Diagram

```
User Signs Up
     ↓
Blink SDK (Auth User Created)
     ↓
AuthDialog.tsx (Sync to Supabase)
     ↓
Supabase users table (User Record Created)
     ↓
DonorDashboard / RecipientDashboard (Can now query user data)
```

## Why Tables Were Empty

Before this fix:
- ✅ Blink SDK had user records (authentication worked)
- ❌ Supabase tables were empty (no sync)
- ❌ Dashboards couldn't find user data (queries failed)

After this fix:
- ✅ Blink SDK has user records (authentication)
- ✅ Supabase tables populated automatically (sync)
- ✅ Dashboards work correctly (queries succeed)

## What Happens Now

### For New Users
1. User fills signup form → AuthDialog
2. `blink.auth.signUp()` creates auth user
3. `db.users.create()` syncs to Supabase
4. User data now exists in both systems
5. Dashboard queries work immediately

### For Existing Users
1. User signs in → AuthDialog
2. `blink.auth.signInWithEmail()` authenticates
3. Check `db.users.list()` for existing record
4. If missing, create it automatically
5. If exists, update `lastSignIn` timestamp

### For Legacy Users (created before fix)
1. User loads app → App.tsx
2. Auth state listener fires
3. Check `db.users.list()` for record
4. If missing, create it from auth data
5. User data now synced automatically

## Database Tables Population

Now when users interact with the app:

### `users` table
- Populated on signup/signin/auth state change
- Contains: id, email, role, displayName, timestamps

### `donors` table
- Populated when donor completes profile in DonorDashboard
- Contains: organType, bloodType, medical history, etc.

### `recipients` table
- Populated when recipient completes profile in RecipientDashboard
- Contains: organNeeded, urgency, medical condition, etc.

### `organ_matches` table
- Populated when admin runs matching algorithm
- Contains: donor/recipient IDs, compatibility scores

### `messages` table
- Populated when donors/recipients communicate
- Contains: match messages between users

### `notifications` table
- Populated when matches are created
- Contains: user notifications for updates

### Other tables
- `audit_logs` - Populated on admin actions
- `email_verification_tokens` - Populated by auth system
- `password_reset_tokens` - Populated by auth system
- `magic_link_tokens` - Populated by auth system

## Verification

To verify the sync is working:

1. **Sign up a new user** (donor/recipient/admin)
2. **Check Supabase** → Navigate to Table Editor → users table
3. **You should see** the new user record with:
   - Correct email
   - Correct role
   - Current timestamps

4. **Complete profile** in DonorDashboard or RecipientDashboard
5. **Check Supabase** → Navigate to donors or recipients table
6. **You should see** the profile data

## Technical Details

### Data Service Layer
The app uses a unified data service (`src/lib/dataService.ts`) that:
- Supports both Blink DB and Supabase
- Automatically converts camelCase ↔ snake_case
- Currently configured to use Supabase via `VITE_DATA_SOURCE=supabase`

### Sync Strategy
- **Optimistic**: Auth completes even if DB sync fails
- **Non-blocking**: DB sync runs in background
- **Idempotent**: Safe to run multiple times
- **Automatic**: No manual intervention required

### Error Handling
- DB sync errors are logged but don't block auth
- Failed syncs retry on next auth state change
- Console logs show sync status (✅ success / ❌ failure)

## Summary

**Problem**: 10 tables created but empty because Blink auth users weren't synced to Supabase

**Solution**: Added automatic sync on signup, signin, and auth state change

**Result**: Users are now synced to database automatically, and all dashboard queries work correctly
