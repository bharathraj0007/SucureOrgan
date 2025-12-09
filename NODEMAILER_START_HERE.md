# 📧 Nodemailer Email System - Start Here

Welcome! This guide helps you get started with the new email system for the Organ Donation Management System.

## 🚀 Quick Start (5 Minutes)

### Step 1: Choose Your Email Provider

Pick ONE of these:

**A) Gmail** ✅ Easiest (2 min setup)
- Free and simple
- Perfect for testing
- Get app password: https://myaccount.google.com/apppasswords

**B) SendGrid** ✅ Professional (5 min setup)
- Production-ready
- Analytics included
- Sign up: https://sendgrid.com

**C) Custom SMTP** ✅ Any Provider (5-10 min)
- Works with any email service
- Mailgun, Postmark, etc.

### Step 2: Add Credentials to Supabase (1 min)

1. Go to: https://app.supabase.com → Your Project
2. Click: Settings → Edge Functions → Secrets
3. Add these based on your provider:

**For Gmail:**
```
SMTP_SERVICE = gmail
GMAIL_USER = your-email@gmail.com
GMAIL_PASSWORD = xxxx xxxx xxxx xxxx
SMTP_FROM_EMAIL = your-email@gmail.com
```

**For SendGrid:**
```
SMTP_SERVICE = sendgrid
SENDGRID_API_KEY = SG.your-key
SMTP_FROM_EMAIL = noreply@yourdomain.com
```

**For Custom SMTP:**
```
SMTP_SERVICE = smtp
SMTP_HOST = smtp.yourdomain.com
SMTP_PORT = 587
SMTP_USER = your-email
SMTP_PASSWORD = your-password
SMTP_SECURE = false
SMTP_FROM_EMAIL = noreply@yourdomain.com
```

### Step 3: Deploy (1 min)

```bash
npx supabase functions deploy send-verification-email
```

✅ **Done!** Your email system is live.

## 📚 Documentation

### For Different Needs:

**I have 5 minutes:**
→ Read: `NODEMAILER_QUICK_REFERENCE.md`

**I need complete instructions:**
→ Read: `NODEMAILER_COMPLETE_SETUP.md`

**I want to understand what was built:**
→ Read: `NODEMAILER_IMPLEMENTATION_SUMMARY.md`

## 📧 Available Emails

Your system now sends 7 types of emails:

| Email Type | When Sent | Function |
|------------|-----------|----------|
| 🔐 Verification Code | Signup | `sendVerificationEmailWithNodemailer()` |
| 🔑 Password Reset | Forgot Password | `sendPasswordResetEmail()` |
| 👋 Welcome | After signup | `sendWelcomeEmailWithNodemailer()` |
| 🎉 Match Found | Organ match created | `sendMatchNotificationEmail()` |
| 📢 Admin: New Donor | Donor registers | `sendAdminNewDonorNotification()` |
| 📢 Admin: New Recipient | Recipient registers | `sendAdminNewRecipientNotification()` |
| 📊 Status Update | Match status changes | `sendMatchStatusUpdate()` |

## ✅ What's Working Now

✅ **Email Verification** - Sends OTP code during signup
✅ **Password Reset** - Sends reset link when user forgets password
✅ **Email Templates** - 7 professional, mobile-responsive templates
✅ **Multiple Providers** - Gmail, SMTP, SendGrid supported
✅ **Secure Credentials** - Stored in Supabase Secrets

## ⚙️ Ready to Add

Ready to integrate these emails into your app:

### 1. Welcome Email (add after signup)
```typescript
import { sendWelcomeEmailWithNodemailer } from '../lib/nodemailerService';

// After user verifies email
await sendWelcomeEmailWithNodemailer(email, fullName, role);
```

### 2. Match Notifications (when match created)
```typescript
import { sendMatchNotificationEmail } from '../lib/nodemailerService';

// When admin creates a match
await sendMatchNotificationEmail(recipientEmail, {
  name: recipientName,
  organType: 'Kidney',
  compatibilityScore: 92
});
```

### 3. Admin Notifications (new registrations)
```typescript
import { 
  sendAdminNewDonorNotification,
  sendAdminNewRecipientNotification 
} from '../lib/nodemailerService';

// When new donor registers
await sendAdminNewDonorNotification(adminEmail, donorName, organType);

// When new recipient registers
await sendAdminNewRecipientNotification(adminEmail, recipientName, organNeeded, urgency);
```

### 4. Status Updates (match status changes)
```typescript
import { sendMatchStatusUpdate } from '../lib/nodemailerService';

// When match approved/rejected
await sendMatchStatusUpdate(
  email,
  name,
  organType,
  'approved',
  'Your match has been approved'
);
```

## 🧪 Test It

### Test 1: Check Setup
```bash
npx supabase functions fetch-logs send-verification-email
```

Look for "✅ Email sent successfully" messages.

### Test 2: Full Sign-Up Flow
1. Open your app
2. Click "Sign Up"
3. Fill in all fields
4. Check your email for verification code
5. Enter the code
6. See success message

### Test 3: Send Test Email (Browser Console)
```javascript
import { sendEmailWithNodemailer } from './lib/nodemailerService';

const result = await sendEmailWithNodemailer({
  to: 'test@example.com',
  subject: 'Test Email',
  html: '<h1>Hello from Nodemailer!</h1>',
  text: 'Hello'
});

console.log(result);
```

## 📁 File Structure

```
New/Updated Files:
├── src/lib/
│   ├── emailTemplates.ts          ← New: Email templates
│   └── nodemailerService.ts       ← Updated: Email functions
│
├── supabase/functions/
│   └── send-verification-email/   ← Edge Function (Deno)
│
└── Documentation/
    ├── NODEMAILER_START_HERE.md   ← You are here
    ├── NODEMAILER_QUICK_REFERENCE.md
    ├── NODEMAILER_COMPLETE_SETUP.md
    └── NODEMAILER_IMPLEMENTATION_SUMMARY.md
```

## 🚨 Troubleshooting

**Email not received?**
1. Check spam/junk folder
2. Check logs: `npx supabase functions fetch-logs send-verification-email`
3. Verify email provider credentials are correct

**"Credentials not configured" error?**
1. Go to Supabase Dashboard
2. Settings → Edge Functions → Secrets
3. Verify SMTP_SERVICE and provider credentials are set
4. Redeploy: `npx supabase functions deploy send-verification-email`

**Gmail says "Invalid password"?**
1. Use 16-character app password, NOT your regular Gmail password
2. Get app password: https://myaccount.google.com/apppasswords

**SMTP connection timeout?**
1. Verify SMTP_HOST is correct (e.g., smtp.yourdomain.com)
2. Check SMTP_PORT (usually 587 for TLS, 465 for SSL)
3. Verify SMTP_SECURE matches port (false for 587, true for 465)

## 🎯 Next Steps

1. **Setup email provider** (2-5 min)
   - Choose: Gmail / SendGrid / Custom SMTP
   - Get credentials from provider

2. **Add to Supabase** (1 min)
   - Dashboard → Secrets
   - Add credentials

3. **Deploy** (1 min)
   ```bash
   npx supabase functions deploy send-verification-email
   ```

4. **Test signup** (2 min)
   - Check email verification works

5. **Add welcome email** (5 min)
   - Update `AuthDialog.tsx`
   - Call `sendWelcomeEmailWithNodemailer()` after signup

6. **Add match notifications** (5 min)
   - Update `AdminDashboard.tsx`
   - Call `sendMatchNotificationEmail()` when match created

7. **Add admin alerts** (5 min)
   - Update registration flows
   - Call admin notification functions

8. **Add status updates** (5 min)
   - Update match status flow
   - Call `sendMatchStatusUpdate()`

## 📞 Help & Support

**Quick Setup Help:**
→ See: `NODEMAILER_QUICK_REFERENCE.md`

**Detailed Instructions:**
→ See: `NODEMAILER_COMPLETE_SETUP.md`

**Implementation Details:**
→ See: `NODEMAILER_IMPLEMENTATION_SUMMARY.md`

**Configuration Reference:**
→ See: `.env.local.example`

## ✨ Features

✅ Professional HTML email templates
✅ Mobile-responsive design
✅ 7 different email types
✅ Multiple provider support
✅ Secure credential storage
✅ Error handling
✅ Detailed logging
✅ Plain text fallback
✅ Brand consistency
✅ Production-ready

## 🎉 You're All Set!

Your email system is ready. Start with the quick setup above, then integrate the remaining emails into your app features.

**Happy emailing! 📧**
