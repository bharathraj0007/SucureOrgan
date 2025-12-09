# 🔄 How to Login to a Different Supabase Project

This guide explains how to connect your Organ Donation Management System to a **different Supabase project** for authentication and data storage.

---

## 📋 Overview

Your app currently supports two authentication backends:

1. **Blink SDK** (default) - Uses Blink's authentication system
2. **Direct Supabase** - Uses your own Supabase project for authentication

This guide covers **switching Supabase projects** for both modes.

---

## 🎯 Quick Start (5 Minutes)

### Step 1: Get Your New Supabase Project Credentials

1. Go to https://supabase.com/dashboard
2. Click on your **target Supabase project** (or create a new one)
3. Navigate to **Settings** → **API**
4. Copy these credentials:
   - **Project URL**: `https://YOUR_PROJECT_ID.supabase.co`
   - **anon key**: `eyJ...` (public key)
   - **service_role key**: `eyJ...` (secret key)

### Step 2: Update Environment Variables

Open **`.env.local`** in your project root and replace the values:

```env
# Replace these with YOUR new Supabase project credentials
SUPABASE_URL='https://YOUR_NEW_PROJECT_ID.supabase.co'
SUPABASE_ANON_KEY='YOUR_NEW_ANON_KEY_HERE'
SUPABASE_SERVICE_ROLE_KEY='YOUR_NEW_SERVICE_ROLE_KEY_HERE'

# Also update the VITE_ prefixed versions (same values)
VITE_SUPABASE_URL='https://YOUR_NEW_PROJECT_ID.supabase.co'
VITE_SUPABASE_ANON_KEY='YOUR_NEW_ANON_KEY_HERE'
```

**Important**: Update **both** the regular and `VITE_` prefixed variables!

### Step 3: Validate Configuration

```bash
npm run check:supabase
```

You should see: ✓ All checks passed!

### Step 4: Restart Development Server

```bash
npm run dev
```

Done! Your app now connects to the new Supabase project. 🎉

---

## 🔀 Switching Between Blink SDK and Direct Supabase Auth

### Option A: Use Blink SDK Auth (Default)

**Current Setup**: The app uses Blink SDK by default.

**What happens**: Authentication goes through Blink's auth system, but you can still configure which Supabase backend stores the data.

**No code changes needed** - just update `.env.local` as shown above.

### Option B: Use Direct Supabase Auth

To switch to **direct Supabase authentication**:

1. Open `src/lib/authSwitcher.ts`
2. Change line 19 from:
   ```typescript
   export const AUTH_MODE: 'blink' | 'supabase' = 'blink';
   ```
   To:
   ```typescript
   export const AUTH_MODE: 'blink' | 'supabase' = 'supabase';
   ```

3. Update your app components to import from `authSwitcher`:
   ```typescript
   // Before (using Blink SDK directly)
   import { blink } from './lib/blink';
   await blink.auth.signInWithEmail(email, password);
   
   // After (using auth switcher)
   import { auth } from './lib/authSwitcher';
   await auth.signIn(email, password);
   ```

4. Restart: `npm run dev`

---

## 🗄️ Setting Up Database Schema (First Time)

If your new Supabase project is **empty**, you need to create the database tables:

### Method 1: Using Supabase Dashboard (Recommended)

1. Open your **new Supabase project** dashboard
2. Go to **SQL Editor**
3. Click **New Query**
4. Copy the entire SQL schema from `SUPABASE_CONNECTION_GUIDE.md`
5. Paste and click **Run**
6. Verify tables exist: Go to **Table Editor** → You should see `users`, `donors`, `recipients`, etc.

### Method 2: Using Supabase CLI

```bash
# Install Supabase CLI (if not installed)
npm install -g supabase

# Login to Supabase
supabase login

# Link to your new project
supabase link --project-ref YOUR_NEW_PROJECT_ID

# Push schema (if you have migration files)
supabase db push
```

---

## 🧪 Testing Your New Connection

### Test Authentication

1. Start dev server: `npm run dev`
2. Open http://localhost:5173
3. Click **Sign In**
4. Try creating a new account:
   - Email: `test@example.com`
   - Password: `TestPassword123!`
   - Select role: Admin, Donor, or Recipient

### Verify in Supabase Dashboard

1. Open your **new Supabase project** dashboard
2. Go to **Authentication** → **Users**
3. You should see your test user listed
4. Go to **Table Editor** → **users** table
5. Verify user data is saved correctly

### Test Database Operations

1. Sign in to your test account
2. If you selected "Donor" role:
   - Register as a donor with medical details
   - Check **donors** table in Supabase → data should appear
3. If you selected "Recipient" role:
   - Register as a recipient
   - Check **recipients** table in Supabase → data should appear

---

## 🔍 Troubleshooting

### ❌ Error: "Invalid API Key"

**Cause**: Wrong credentials or incorrect Supabase project selected

**Solution**:
```bash
# 1. Double-check credentials in .env.local
# 2. Verify you're using the correct Supabase project at: https://supabase.com/dashboard
# 3. Run validation
npm run check:supabase

# 4. Clear browser storage and restart
# Clear cookies/cache in browser (Ctrl+Shift+Delete)
npm run dev
```

### ❌ Error: "relation 'users' does not exist"

**Cause**: Database schema not created in new project

**Solution**:
1. Go to your new Supabase project → **SQL Editor**
2. Run the schema from `SUPABASE_CONNECTION_GUIDE.md`
3. Verify tables exist in **Table Editor**

### ❌ Error: "Failed to fetch"

**Cause**: Network issue or incorrect Supabase URL

**Solution**:
1. Check your internet connection
2. Verify `SUPABASE_URL` in `.env.local` matches your project URL exactly
3. Make sure Supabase project is active (not paused)

### ❌ Error: "Auth session missing"

**Cause**: Browser storage cleared or session expired

**Solution**:
```bash
# 1. Sign out and sign in again
# 2. Check Supabase Auth settings:
# Go to Authentication → Settings → Check session timeout
# 3. Clear browser cache and retry
```

### ❌ Warning: Browser console shows "User has no role assigned"

**This is normal** during signup flow. The role is assigned after user completes registration. You can safely ignore this warning.

---

## 🔐 Security Best Practices

### ✅ DO:
- Keep `.env.local` in `.gitignore` (already configured)
- Use different Supabase projects for dev/staging/production
- Regularly rotate your `service_role` key
- Enable Row Level Security (RLS) in Supabase

### ❌ DON'T:
- Commit `.env.local` to Git
- Share your `service_role` key publicly
- Use production credentials in development
- Expose `service_role` key in frontend code

---

## 📊 Understanding Your Configuration

### What are these environment variables?

| Variable | Purpose | Visibility | Example |
|----------|---------|-----------|---------|
| `SUPABASE_URL` | API endpoint for Supabase | Backend | `https://abc123.supabase.co` |
| `SUPABASE_ANON_KEY` | Public key for frontend | Public (browser) | `eyJ...` (JWT token) |
| `SUPABASE_SERVICE_ROLE_KEY` | Admin key for backend | Secret (server only) | `eyJ...` (JWT token) |
| `VITE_SUPABASE_URL` | Same as above (Vite) | Frontend | Same as `SUPABASE_URL` |
| `VITE_SUPABASE_ANON_KEY` | Same as above (Vite) | Frontend | Same as `SUPABASE_ANON_KEY` |

### Why are there duplicate variables?

- **Regular variables** (`SUPABASE_URL`): Used by backend/server code
- **VITE_ prefixed** (`VITE_SUPABASE_URL`): Exposed to frontend/browser by Vite

**Important**: The `VITE_` prefixed variables are **visible in the browser**. Never put secrets in them!

---

## 🚀 Advanced: Multiple Environments

### Setup for Dev, Staging, Production

Create environment-specific files:

```
.env.local          # Development (default)
.env.staging        # Staging environment
.env.production     # Production environment
```

**Development** (`.env.local`):
```env
SUPABASE_URL='https://dev-project.supabase.co'
SUPABASE_ANON_KEY='dev_anon_key...'
```

**Production** (`.env.production`):
```env
SUPABASE_URL='https://prod-project.supabase.co'
SUPABASE_ANON_KEY='prod_anon_key...'
```

**Usage**:
```bash
# Development
npm run dev

# Build for production (uses .env.production if exists)
npm run build
```

---

## 📁 Project Files Reference

| File | Purpose |
|------|---------|
| `.env.local` | Your Supabase credentials (Git ignored) |
| `.env.local.example` | Template showing required variables |
| `src/lib/supabase.ts` | Direct Supabase client initialization |
| `src/lib/supabaseConfig.ts` | Configuration utilities |
| `src/lib/authSwitcher.ts` | Switch between Blink/Supabase auth |
| `src/lib/blink.ts` | Blink SDK initialization |
| `scripts/validate-supabase.js` | Validation script |
| `SUPABASE_CONNECTION_GUIDE.md` | Detailed technical guide + SQL schema |
| `SWITCH_SUPABASE_QUICK_GUIDE.md` | Quick reference guide |

---

## 🎓 Learning Resources

- **Supabase Documentation**: https://supabase.com/docs
- **Supabase Auth Guide**: https://supabase.com/docs/guides/auth
- **Supabase CLI**: https://supabase.com/docs/reference/cli
- **Blink SDK Docs**: Check `src/lib/blink.ts` for usage examples

---

## 💡 Tips & Tricks

### Quickly Switch Between Projects

Create a script in `package.json`:

```json
{
  "scripts": {
    "dev:prod": "cp .env.production .env.local && npm run dev",
    "dev:staging": "cp .env.staging .env.local && npm run dev"
  }
}
```

### Check Current Connection

The app logs connection info on startup. Check browser console:
```
🔐 Auth Mode: BLINK
📊 Connection Info: { projectId: '...', ... }
```

### Backup Your Configuration

Before switching, save your current `.env.local`:
```bash
cp .env.local .env.local.backup
```

Restore if needed:
```bash
cp .env.local.backup .env.local
```

---

## ✅ Checklist for Switching Supabase

- [ ] Get new Supabase project credentials (URL, anon key, service_role key)
- [ ] Update `.env.local` with new values
- [ ] Update both regular and `VITE_` prefixed variables
- [ ] Run `npm run check:supabase` to validate
- [ ] Create database schema in new project (if empty)
- [ ] Restart dev server: `npm run dev`
- [ ] Test signup/signin functionality
- [ ] Verify data in new Supabase dashboard
- [ ] Test donor/recipient registration (if applicable)
- [ ] Confirm role-based access control works

---

## 🆘 Need Help?

- **Documentation**: See other guides in this project
- **Supabase Support**: https://supabase.com/docs/support
- **Blink Support**: support@blink.new
- **Community**: Supabase Discord, Blink Discord

---

**Last Updated**: November 2025

Happy building! 🎉
