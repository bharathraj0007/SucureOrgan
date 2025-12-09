# Fix for "Failed to fetch" Errors

## Problem
When visiting the page and submitting the "Create Account" form, multiple "TypeError: Failed to fetch" errors occurred related to user fetching and syncing on auth state changes.

## Root Cause
The application was configured to use Supabase as the data source (`VITE_DATA_SOURCE='supabase'`), but the `.env.local` file contained credentials for a **different Supabase project**:

- **Incorrect Project ID**: `hzfklumufadjnrkeontu`
- **Correct Project ID**: `hirqccnviqtgboofafau`

This mismatch caused all database operations (user listing, user creation, etc.) to fail with fetch errors because the app was trying to connect to a non-existent or inaccessible database.

## Solution Applied

### 1. Updated `.env.local` with Correct Credentials
Replaced the Supabase credentials with the correct project credentials from the Blink project info:

```env
# OLD (Incorrect)
SUPABASE_URL='https://hzfklumufadjnrkeontu.supabase.co'
SUPABASE_ANON_KEY='eyJhbGci...(old key)'

# NEW (Correct)
SUPABASE_URL='https://hirqccnviqtgboofafau.supabase.co'
SUPABASE_ANON_KEY='eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhpcnFjY252aXF0Z2Jvb2ZhZmF1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjM0ODQ1OTcsImV4cCI6MjA3OTA2MDU5N30.MmtEpeWgh_BbyXzZn3OHtD2Gw30x-4D-Wpc3qjNuwPU'
```

### 2. Verified Configuration Files
- **supabase.ts**: Already correctly configured to read from `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`
- **supabaseConfig.ts**: Includes validation logic to ensure credentials are in correct format
- **dataService.ts**: Properly implements Supabase client with automatic case conversion (camelCase ↔ snake_case)

## Expected Behavior After Fix

### Sign-Up Flow
1. User fills out registration form
2. Blink SDK creates user in auth system
3. App syncs user to Supabase users table
4. No "Failed to fetch" errors
5. User is redirected to appropriate dashboard

### Sign-In Flow
1. User enters credentials
2. Blink SDK authenticates user
3. App fetches user data from Supabase
4. Auth state listener updates user state
5. User sees their dashboard

### Database Operations
- `db.users.list()` - Successfully fetches users
- `db.users.create()` - Successfully creates user records
- `db.users.update()` - Successfully updates user data
- All operations work across all tables (donors, recipients, organ_matches, etc.)

## How to Verify the Fix

### 1. Check Environment Variables
```bash
# Run the validation script
npm run check:supabase
```

### 2. Test Sign-Up
- Open the app
- Click "Sign Up"
- Fill in the form
- Submit
- Should see success message and be redirected to dashboard
- No console errors

### 3. Check Browser Console
- Should see: `🔗 Supabase client initialized: { url: 'https://hirqccnviqtgboofafau.supabase.co', project: 'hirqccnviqtgboofafau' }`
- Should see: `🔧 Data Service initialized with: supabase`
- Should NOT see: "Failed to fetch" errors

### 4. Verify Database Connection
```bash
# In browser console:
console.log(import.meta.env.VITE_SUPABASE_URL)
// Should output: https://hirqccnviqtgboofafau.supabase.co
```

## Related Files Modified
- `.env.local` - Updated Supabase credentials

## Related Files (Already Correct)
- `src/lib/supabase.ts` - Supabase client initialization
- `src/lib/supabaseConfig.ts` - Configuration and validation
- `src/lib/dataService.ts` - Data access layer
- `src/components/AuthDialog.tsx` - User sign-up/sign-in
- `src/App.tsx` - Auth state management

## Prevention
To avoid this issue in the future:
1. Always verify Supabase credentials match the connected project
2. Use the `npm run check:supabase` script before deploying
3. Check browser console for Supabase initialization logs
4. When switching projects, update ALL credential fields in `.env.local`

## Additional Notes
- The app supports both Blink SDK and Supabase data sources
- Current configuration: `VITE_DATA_SOURCE='supabase'`
- Authentication is handled by Blink SDK (not Supabase Auth)
- Database operations are handled by Supabase client
- Case conversion is automatic (camelCase in code, snake_case in database)
