# 🔌 Current Supabase Connection Status

## Current Configuration

Your app is currently configured to connect to:

**Default Supabase Project**: `hzfklumufadjnrkeontu`

**Project URL**: `https://hzfklumufadjnrkeontu.supabase.co`

**Status**: ✅ Connected

---

## Want to Switch to a Different Supabase Project?

Follow these quick steps:

### 1️⃣ Get New Credentials

1. Go to https://supabase.com/dashboard
2. Select your desired Supabase project
3. Click **Settings** → **API**
4. Copy:
   - Project URL
   - anon key
   - service_role key

### 2️⃣ Update `.env.local`

Open `.env.local` and replace these values:

```env
SUPABASE_URL='https://YOUR_NEW_PROJECT_ID.supabase.co'
SUPABASE_ANON_KEY='YOUR_NEW_ANON_KEY'
SUPABASE_SERVICE_ROLE_KEY='YOUR_NEW_SERVICE_ROLE_KEY'

VITE_SUPABASE_URL='https://YOUR_NEW_PROJECT_ID.supabase.co'
VITE_SUPABASE_ANON_KEY='YOUR_NEW_ANON_KEY'
```

### 3️⃣ Validate & Restart

```bash
npm run check:supabase
npm run dev
```

Done! 🎉

---

## Need Detailed Instructions?

📖 **See Full Guide**: `HOW_TO_SWITCH_SUPABASE.md`

📋 **Quick Reference**: `SWITCH_SUPABASE_QUICK_GUIDE.md`

🔧 **Technical Details**: `SWITCHING_SUPABASE_PROJECTS.md`

---

## Authentication Backend

Your app supports two authentication modes:

### Current Mode: **Blink SDK** (default)

- ✅ Uses Blink's authentication system
- ✅ Data stored in configured Supabase backend
- ✅ No code changes needed to switch Supabase projects

### Alternative: **Direct Supabase Auth**

To use direct Supabase authentication:

1. Open `src/lib/authSwitcher.ts`
2. Change line 19:
   ```typescript
   export const AUTH_MODE: 'blink' | 'supabase' = 'supabase';
   ```
3. Restart: `npm run dev`

---

## Verification

### Check Your Current Connection

Run this command to see which Supabase project you're connected to:

```bash
npm run check:supabase
```

Output shows:
- ✓ Environment variables configured
- ✓ Supabase URL format valid
- ✓ API keys format valid
- 📊 Connected project ID

### Browser Console

When you start the app, check the browser console:

```
🔐 Auth Mode: BLINK
📊 Connection Info: { projectId: '...', ... }
```

This confirms which backend you're using.

---

## Files Reference

| File | Purpose |
|------|---------|
| `.env.local` | Your actual credentials (Git ignored) ✅ |
| `.env.local.example` | Template for credentials |
| `src/lib/supabase.ts` | Direct Supabase client |
| `src/lib/supabaseConfig.ts` | Configuration utilities |
| `src/lib/authSwitcher.ts` | Switch auth backends |
| `src/lib/blink.ts` | Blink SDK (default) |

---

## Quick Troubleshooting

### ❌ "Invalid API Key"
→ Double-check credentials in `.env.local`
→ Run: `npm run check:supabase`

### ❌ "Tables don't exist"
→ Create database schema in your Supabase project
→ See: `SUPABASE_CONNECTION_GUIDE.md`

### ❌ "Can't sign in"
→ Clear browser cache
→ Restart: `npm run dev`

---

## Support

- **Documentation**: See guides in project root
- **Supabase Help**: https://supabase.com/docs
- **Blink Support**: support@blink.new

---

**Last Updated**: November 2025

🚀 Happy coding!
