# Quick Start: Switching to a Different Supabase Project

This document provides a step-by-step guide to connect your Organ Donation Management System to a different Supabase project.

## Prerequisites

- Access to https://supabase.com
- Your new Supabase project already created
- Node.js installed (for validation)

## 5-Minute Quick Start

### Step 1: Copy Environment Template

```bash
cp .env.local.example .env.local
```

### Step 2: Get Your New Supabase Credentials

1. Go to https://supabase.com/dashboard
2. Click on your **new project**
3. Go to **Settings** → **API**
4. Copy these values:
   - Project URL
   - `anon` (public key)
   - `service_role` (secret key)

### Step 3: Update `.env.local`

Replace the placeholder values in `.env.local`:

```env
SUPABASE_URL='https://YOUR_NEW_PROJECT_ID.supabase.co'
SUPABASE_ANON_KEY='YOUR_ANON_KEY'
SUPABASE_SERVICE_ROLE_KEY='YOUR_SERVICE_ROLE_KEY'

VITE_SUPABASE_URL='https://YOUR_NEW_PROJECT_ID.supabase.co'
VITE_SUPABASE_ANON_KEY='YOUR_ANON_KEY'
```

### Step 4: Validate the Configuration

```bash
npm run check:supabase
```

You should see:
```
✓ .env.local file exists
✓ SUPABASE_URL is set
✓ SUPABASE_ANON_KEY is set
✓ SUPABASE_URL has correct format
✓ SUPABASE_ANON_KEY has valid JWT format

✓ All checks passed! Your Supabase configuration looks good.
```

### Step 5: Create Database Tables

Your new Supabase project needs the same database schema. **Choose one method:**

#### Method A: Import SQL (Recommended)

1. In your **new Supabase project**, go to **SQL Editor**
2. Click **New Query**
3. Copy and paste the entire SQL schema from `SUPABASE_CONNECTION_GUIDE.md`
4. Click **Run**

#### Method B: Quick Setup (If Tables Already Exist)

If tables are already in your new project, skip this step.

### Step 6: Test the Connection

1. Start the development server:
   ```bash
   npm run dev
   ```

2. Open http://localhost:5173 in your browser

3. Try signing up with a test account:
   - Email: `test@example.com`
   - Password: `TestPass123!`

4. Verify data is saved:
   - Open your Supabase dashboard
   - Go to **SQL Editor** or **Table Editor**
   - Check the `users` table for your test account

### Step 7: Reconnect in Blink Dashboard (Optional)

If using Blink's integration panel:

1. Go to https://blink.new
2. Open your project
3. Click **Settings** → **Supabase**
4. Click **Disconnect**
5. Click **Connect to Supabase**
6. Enter your new project credentials
7. Click **Connect**

---

## Troubleshooting

### ❌ Error: "Invalid API Key"

**Cause:** Wrong credentials or incorrect project selected

**Solution:**
```bash
# 1. Verify you're using the correct project
# 2. Double-check credentials at: https://supabase.com/dashboard

# 3. Validate the configuration
npm run check:supabase

# 4. Clear browser cache and reload
# Press Ctrl+Shift+Delete (Windows/Linux) or Cmd+Shift+Delete (Mac)
```

### ❌ Error: "Tables don't exist"

**Cause:** Database schema not created in new project

**Solution:**
1. Go to your new Supabase project → **SQL Editor**
2. Run the schema from `SUPABASE_CONNECTION_GUIDE.md`
3. Verify tables exist: **Table Editor** should show `users`, `donors`, `recipients`, etc.

### ❌ Error: "Auth not working"

**Cause:** Email provider not configured in new project

**Solution:**
1. Go to **Authentication** → **Providers**
2. Ensure **Email** is enabled
3. Go to **Authentication** → **Settings**
4. Set **Site URL** to your app URL (e.g., `http://localhost:5173` for dev)

### ❌ Error: "Can't sign in"

**Cause:** User table doesn't exist or wrong schema

**Solution:**
1. Verify `users` table exists in table editor
2. Check table schema matches requirements
3. Verify email verification settings: **Authentication** → **Email** → **Confirm email** can be OFF

### ❌ Warning: "SUPABASE_SERVICE_ROLE_KEY is missing"

**Note:** This is only needed for backend operations (edge functions, APIs). Frontend-only apps don't require it, but it's recommended for production setups.

---

## Multiple Supabase Projects

To manage multiple projects (e.g., dev, staging, production):

```
Project Structure:
├── .env.local          # Development (default)
├── .env.production     # Production
└── .env.staging        # Staging (optional)
```

**Usage:**

```bash
# Development (uses .env.local)
npm run dev

# Production build (uses .env.production if set)
npm run build
```

Or create separate scripts in `package.json`:

```json
{
  "scripts": {
    "dev": "vite",
    "dev:prod": "VITE_ENV=production vite",
    "build": "vite build"
  }
}
```

---

## Understanding Your Configuration

### What Do These Variables Mean?

| Variable | Purpose | Visibility | Example |
|----------|---------|-----------|---------|
| `SUPABASE_URL` | Base URL for API calls | Backend only | `https://abc123.supabase.co` |
| `SUPABASE_ANON_KEY` | Public key for frontend | Public (browser) | JWT token starting with `eyJ...` |
| `SUPABASE_SERVICE_ROLE_KEY` | Admin key for backend | Secret (server only) | JWT token starting with `eyJ...` |
| `VITE_SUPABASE_URL` | Same as above (Vite prefix) | Frontend | Same URL |
| `VITE_SUPABASE_ANON_KEY` | Same as above (Vite prefix) | Frontend | Same JWT |

**Security Note:**
- ✅ `SUPABASE_ANON_KEY` is visible in your browser (it's public)
- ✅ It's safe to expose in the frontend
- ❌ `SUPABASE_SERVICE_ROLE_KEY` must NEVER be in frontend code
- ❌ Never commit `.env.local` to Git

---

## File Reference

| File | Purpose |
|------|---------|
| `.env.local` | Your actual Supabase credentials (Git ignored) |
| `.env.local.example` | Template showing required variables |
| `SUPABASE_CONNECTION_GUIDE.md` | Detailed technical guide |
| `src/lib/supabaseConfig.ts` | Config validation utilities |
| `scripts/validate-supabase.js` | Automated validation script |

---

## Common Scenarios

### Scenario 1: Migrating Existing Data

If you have user data in an old project and want to migrate it:

```bash
# 1. Export from old project (Supabase dashboard)
# 2. Import to new project (Supabase dashboard)
# 3. Update .env.local with new credentials
# 4. Test: npm run check:supabase
```

### Scenario 2: Starting Fresh with New Project

```bash
# 1. Create new Supabase project
# 2. Get credentials and update .env.local
# 3. Run schema import from SUPABASE_CONNECTION_GUIDE.md
# 4. Test: npm run dev
# 5. All new data starts fresh in new project
```

### Scenario 3: Temporary Testing

To quickly test with a temporary project:

```bash
# 1. Create temporary Supabase project
# 2. Copy credentials to .env.local
# 3. Run: npm run check:supabase
# 4. Test your changes: npm run dev
# 5. When done, restore original .env.local
```

---

## Still Have Questions?

- **Supabase Documentation:** https://supabase.com/docs
- **Blink Support:** support@blink.new
- **Environment Variables Guide:** See `.env.local.example`

Happy coding! 🚀
