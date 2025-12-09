# Nodemailer Integration - Quick Start Guide

## What Changed?

Your email verification system now uses **Nodemailer** instead of Blink notifications. This means:

✅ Emails are sent securely from a backend server  
✅ You can use Gmail, SMTP, SendGrid, or any email service  
✅ No API keys exposed in the browser  
✅ Production-ready email delivery  

## Quick Setup (5 minutes)

### Step 1: Choose Your Email Service

**Option A: Gmail (Easiest for Testing)**
- Gmail account with 2-Factor Authentication enabled
- Generate an App Password: https://myaccount.google.com/apppasswords

**Option B: Any SMTP Server** (Recommended for Production)
- Get SMTP host, port, username, password from your email provider

**Option C: SendGrid**
- Free account at https://sendgrid.com
- Get API key from dashboard

### Step 2: Add Secrets to Supabase

1. Go to: https://supabase.com/dashboard
2. Select your project
3. Go to: **Settings → Edge Functions → Environment Variables (or Secrets)**

**For Gmail:**
```
SMTP_SERVICE=gmail
GMAIL_USER=your-email@gmail.com
GMAIL_PASSWORD=your-16-char-app-password
SMTP_FROM_EMAIL=your-email@gmail.com
```

**For Custom SMTP:**
```
SMTP_HOST=mail.example.com
SMTP_PORT=587
SMTP_USER=your-email@example.com
SMTP_PASSWORD=your-password
SMTP_SECURE=false
SMTP_FROM_EMAIL=noreply@example.com
```

**For SendGrid:**
```
SENDGRID_API_KEY=SG.xxxxxxxxxxxxx
SMTP_FROM_EMAIL=noreply@yourdomain.com
```

### Step 3: Deploy the Edge Function

```bash
# Ensure you're authenticated with Supabase
supabase link --project-ref your-project-id

# Deploy the email function
npx supabase functions deploy send-verification-email
```

### Step 4: Test It

Go to your app and try the email verification flow:
1. Register or update email
2. Check if you receive the verification email
3. Verify the code works

## Files You Need to Know About

### New Files

| File | Purpose |
|------|---------|
| `src/lib/nodemailerService.ts` | Client-side service for sending emails via Edge Function |
| `supabase/functions/send-verification-email/index.ts` | Backend Supabase Edge Function using Nodemailer |
| `NODEMAILER_SETUP.md` | Detailed setup guide for all email services |

### Modified Files

| File | Changes |
|------|---------|
| `src/lib/verificationService.ts` | Uses Nodemailer instead of Blink notifications |
| `package.json` | Added `nodemailer` and `@types/nodemailer` |
| `.env.local.example` | Added email configuration examples |

## How to Send Emails in Your Code

### Send Verification Email
```typescript
import { sendVerificationEmailWithNodemailer } from '@/lib/nodemailerService';

const result = await sendVerificationEmailWithNodemailer(
  'user@example.com',
  '123456' // OTP code
);

if (result.success) {
  console.log('Email sent! Message ID:', result.messageId);
} else {
  console.error('Email failed:', result.error);
}
```

### Send Custom Email
```typescript
import { sendEmailWithNodemailer } from '@/lib/nodemailerService';

const result = await sendEmailWithNodemailer({
  to: 'user@example.com',
  subject: 'Hello!',
  html: '<h1>Your HTML email</h1>',
  text: 'Plain text fallback'
});
```

### Send Welcome Email
```typescript
import { sendWelcomeEmailWithNodemailer } from '@/lib/nodemailerService';

const result = await sendWelcomeEmailWithNodemailer(
  'user@example.com',
  'John Doe' // Optional name
);
```

## Integration Points

Email is automatically sent during:

1. **User Registration** → Welcome email
2. **Email Verification** → OTP code email
3. **Update Contact Info** → Verification email

Ready to add more? Use the functions in `nodemailerService.ts`:

- `sendMatchNotificationEmail()` - Notify when organ match found
- `sendPasswordResetEmail()` - Password reset flow
- `sendEmailWithNodemailer()` - Custom emails

## Troubleshooting

### Email not sending?

**Check 1:** Are secrets configured in Supabase?
```bash
# View Edge Function logs
supabase functions fetch-logs send-verification-email
```

**Check 2:** Has the function been deployed?
```bash
npx supabase functions deploy send-verification-email
```

**Check 3:** Is VITE_SUPABASE_URL set in your app?
```bash
echo $VITE_SUPABASE_URL  # Should print your Supabase URL
```

**Check 4:** For Gmail, did you create an App Password?
- Go to: https://myaccount.google.com/apppasswords
- DO NOT use your main Gmail password

### Still not working?

Check browser console (F12) for the exact error, then:
1. See the full guide in `NODEMAILER_SETUP.md`
2. Check Supabase Edge Function logs
3. Verify all secrets are spelled correctly

## Production Checklist

Before deploying to production:

- [ ] Email service is configured and tested
- [ ] All secrets added to Supabase
- [ ] Edge Function deployed: `npx supabase functions deploy send-verification-email`
- [ ] Test email flow end-to-end
- [ ] Update sender email in `SMTP_FROM_EMAIL` to your domain
- [ ] Set up SPF/DKIM records for better deliverability
- [ ] Monitor email delivery in your email service dashboard

## Next Steps

1. **Setup email service** (5 min) → Use Quick Setup above
2. **Test sending** (1 min) → Trigger verification in your app
3. **Monitor logs** (ongoing) → Check Supabase Function logs
4. **Customize templates** (optional) → Edit `nodemailerService.ts`

## Support & Documentation

- **Nodemailer docs:** https://nodemailer.com/
- **Supabase Edge Functions:** https://supabase.com/docs/guides/functions
- **Gmail App Passwords:** https://support.google.com/accounts/answer/185833
- **Full setup guide:** See `NODEMAILER_SETUP.md`

---

**Everything is set up!** Just configure your email service and test. Your email verification now runs securely on a backend server instead of the browser. 🎉
