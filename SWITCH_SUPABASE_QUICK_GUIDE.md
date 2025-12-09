# 🚀 Quick Guide: Switch to a Different Supabase Project

## ⚡ 2-Minute Setup

### Step 1: Get Your New Supabase Credentials

1. Go to https://supabase.com/dashboard
2. Select your **desired Supabase project** (or create a new one)
3. Click **Settings** → **API**
4. Copy these 3 values:
   - **Project URL** (e.g., `https://abcdefgh.supabase.co`)
   - **anon public** key (starts with `eyJ...`)
   - **service_role** key (starts with `eyJ...`)

### Step 2: Update `.env.local`

Open `.env.local` in your project root and replace these values:

```env
# Replace with YOUR new project values
SUPABASE_URL='https://YOUR_NEW_PROJECT_ID.supabase.co'
SUPABASE_ANON_KEY='YOUR_NEW_ANON_KEY_HERE'
SUPABASE_SERVICE_ROLE_KEY='YOUR_NEW_SERVICE_ROLE_KEY_HERE'

# Also update the VITE_ prefixed versions (same values)
VITE_SUPABASE_URL='https://YOUR_NEW_PROJECT_ID.supabase.co'
VITE_SUPABASE_ANON_KEY='YOUR_NEW_ANON_KEY_HERE'
```

### Step 3: Validate & Test

```bash
# Validate your new credentials
npm run check:supabase

# Restart dev server with new Supabase connection
npm run dev
```

### Step 4: Setup Database Schema (First Time Only)

If this is a **new/empty** Supabase project, you need to create the tables:

1. In your new Supabase dashboard, go to **SQL Editor**
2. Click **New Query**
3. Copy the SQL schema from `SUPABASE_CONNECTION_GUIDE.md`
4. Paste and click **Run**

Done! ✅

---

## 🔄 What Happens When You Switch?

- ✅ All authentication requests go to the new Supabase project
- ✅ All database operations (donors, recipients, matches) use the new database
- ✅ User logins are handled by the new Supabase Auth system
- ✅ All data is isolated to the new project

---

## 🧪 Test Your Connection

After switching, test the login functionality:

1. Open http://localhost:5173
2. Click **Sign In**
3. Try signing up with a test account:
   - Email: `test@example.com`
   - Password: `TestPassword123!`
4. Verify in your new Supabase dashboard:
   - Go to **Authentication** → **Users**
   - You should see the test account listed

---

## ❓ Common Questions

### Q: Will this affect my existing data?
**A:** No. Data stays in the original Supabase project. The new project starts fresh unless you migrate data.

### Q: Can I switch back to the old project?
**A:** Yes! Just update `.env.local` with the old credentials and restart: `npm run dev`

### Q: Do I need to change any code?
**A:** No code changes needed. The app automatically uses the credentials from `.env.local`.

### Q: What if I get "Invalid API Key" error?
**A:** Double-check:
1. You copied the correct keys from the right Supabase project
2. Both regular and `VITE_` prefixed variables are updated
3. You saved `.env.local` and restarted the dev server

### Q: How do I migrate existing users/data?
**A:** Use Supabase's export/import:
1. Old project: Go to **SQL Editor** → Export tables
2. New project: Go to **SQL Editor** → Import/paste SQL
3. Or use Supabase CLI for advanced migration

---

## 📋 Checklist for Switching

- [ ] Get credentials from new Supabase project (URL, anon key, service_role key)
- [ ] Update `.env.local` with new values (both regular and VITE_ prefixed)
- [ ] Run `npm run check:supabase` to validate
- [ ] Create database schema in new project (if new/empty)
- [ ] Restart dev server: `npm run dev`
- [ ] Test login functionality
- [ ] Verify data in new Supabase dashboard

---

## 🛠️ Troubleshooting

### Error: "Supabase client not initialized"
```bash
# Solution: Restart dev server
npm run dev
```

### Error: "relation 'users' does not exist"
```bash
# Solution: Create database schema in your new project
# Go to Supabase SQL Editor → Run schema from SUPABASE_CONNECTION_GUIDE.md
```

### Error: "Invalid JWT"
```bash
# Solution: Clear browser cache and cookies
# Chrome: Ctrl+Shift+Delete → Clear browsing data
# Then restart: npm run dev
```

---

## 📚 Additional Resources

- **Detailed Guide:** See `SWITCHING_SUPABASE_PROJECTS.md`
- **Database Schema:** See `SUPABASE_CONNECTION_GUIDE.md`
- **Supabase Docs:** https://supabase.com/docs
- **Support:** support@blink.new

Happy switching! 🎉
