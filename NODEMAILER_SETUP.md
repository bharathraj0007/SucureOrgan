# Nodemailer Email Verification Setup Guide

This guide explains how to configure Nodemailer for email verification in your Organ Donation Management System.

## Overview

The system now uses **Nodemailer via Supabase Edge Function** for sending verification emails. This provides:

- ✅ Secure email sending via backend
- ✅ Support for Gmail, SMTP, SendGrid, and more
- ✅ No client-side API keys exposed
- ✅ Full email customization
- ✅ Production-ready email delivery

## Architecture

```
Client (React App)
    ↓
Supabase Edge Function (/functions/send-verification-email)
    ↓
Nodemailer
    ↓
Email Service (Gmail, SMTP, SendGrid, etc.)
    ↓
User's Inbox
```

## Setup Instructions

### Option 1: Gmail (Recommended for Testing)

1. **Enable 2-Factor Authentication** on your Gmail account
2. **Create an App Password:**
   - Go to https://myaccount.google.com/apppasswords
   - Select "Mail" and "Windows Computer" (or your device)
   - Generate a password
   - Copy the 16-character password

3. **Add to Supabase Secrets:**
   ```bash
   SMTP_SERVICE=gmail
   GMAIL_USER=your-email@gmail.com
   GMAIL_PASSWORD=your-16-char-app-password
   SMTP_FROM_EMAIL=your-email@gmail.com
   ```

### Option 2: Custom SMTP Server

1. **Get SMTP Details from your email provider:**
   - SMTP Host (e.g., mail.example.com)
   - SMTP Port (usually 587 or 465)
   - SMTP Username
   - SMTP Password

2. **Add to Supabase Secrets:**
   ```bash
   SMTP_HOST=mail.example.com
   SMTP_PORT=587
   SMTP_USER=your-email@example.com
   SMTP_PASSWORD=your-password
   SMTP_SECURE=false
   SMTP_FROM_EMAIL=noreply@example.com
   ```

### Option 3: SendGrid

1. **Get SendGrid API Key:**
   - Sign up at https://sendgrid.com
   - Go to Settings → API Keys
   - Create a new API key

2. **Add to Supabase Secrets:**
   ```bash
   SENDGRID_API_KEY=SG.xxxxxxxxxxxxx
   SMTP_FROM_EMAIL=noreply@yourdomain.com
   ```

### Option 4: Mailgun

Similar to SMTP - get your Mailgun SMTP credentials and add them as custom SMTP above.

## Adding Secrets to Supabase

1. **Go to Supabase Dashboard:**
   - Navigate to your project
   - Go to Settings → Edge Functions → Environment Variables (or Secrets)

2. **Add Environment Variables:**
   ```
   SMTP_SERVICE=gmail
   GMAIL_USER=your-email@gmail.com
   GMAIL_PASSWORD=your-app-password
   SMTP_FROM_EMAIL=your-email@gmail.com
   ```

3. **Redeploy the Edge Function:**
   ```bash
   npx supabase functions deploy send-verification-email
   ```

## Testing Email Sending

### From React Component:

```typescript
import { sendVerificationEmailWithNodemailer } from '@/lib/nodemailerService';

// Send verification email
const result = await sendVerificationEmailWithNodemailer({
  to: 'user@example.com',
  subject: 'Verify Your Email',
  html: '<h1>Verify your email</h1>',
  text: 'Verify your email'
});

console.log(result); // { success: true, messageId: "..." }
```

### From Terminal:

```bash
# Test the Edge Function
curl -X POST https://your-project.supabase.co/functions/v1/send-verification-email \
  -H "Authorization: Bearer YOUR_SUPABASE_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "to": "test@example.com",
    "subject": "Test Email",
    "html": "<h1>Hello</h1>",
    "text": "Hello"
  }'
```

## Nodemailer Service Functions

### 1. sendEmailWithNodemailer()
Generic function to send any email:

```typescript
import { sendEmailWithNodemailer } from '@/lib/nodemailerService';

const result = await sendEmailWithNodemailer({
  to: 'user@example.com',
  subject: 'Hello',
  html: '<h1>Hello</h1>',
  text: 'Hello',
  from: 'noreply@example.com'
});
```

### 2. sendVerificationEmailWithNodemailer()
Send verification email with OTP:

```typescript
import { sendVerificationEmailWithNodemailer } from '@/lib/nodemailerService';

const result = await sendVerificationEmailWithNodemailer(
  'user@example.com',
  '123456'
);
```

### 3. sendWelcomeEmailWithNodemailer()
Send welcome email on registration:

```typescript
import { sendWelcomeEmailWithNodemailer } from '@/lib/nodemailerService';

const result = await sendWelcomeEmailWithNodemailer(
  'user@example.com',
  'John Doe'
);
```

### 4. sendMatchNotificationEmail()
Send notification when organ match is found:

```typescript
import { sendMatchNotificationEmail } from '@/lib/nodemailerService';

const result = await sendMatchNotificationEmail(
  'user@example.com',
  {
    organType: 'Kidney',
    compatibilityScore: 95
  }
);
```

### 5. sendPasswordResetEmail()
Send password reset email:

```typescript
import { sendPasswordResetEmail } from '@/lib/nodemailerService';

const result = await sendPasswordResetEmail(
  'user@example.com',
  'https://app.com/reset?token=xxx'
);
```

## Current Integration Points

Email verification is now triggered at:

1. **User Registration** - Welcome email sent
2. **Email Verification** - OTP code sent via `sendEmailVerificationCode()`
3. **Contact Update** - Verification email sent when updating email
4. **Future: Password Reset** - Can be integrated into password reset flow
5. **Future: Organ Match** - Notification when match is found

## Troubleshooting

### Issue: "Supabase configuration missing"
**Solution:** Ensure `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are set in `.env.local`

### Issue: "Email service returned 404"
**Solution:** Deploy the Edge Function:
```bash
npx supabase functions deploy send-verification-email
```

### Issue: "Failed to send email" from Gmail
**Solution:** 
- Check you're using an App Password (not regular password)
- Enable 2-Factor Authentication on Gmail
- Verify GMAIL_USER and GMAIL_PASSWORD in Supabase secrets

### Issue: Emails not arriving
**Solution:**
- Check spam/junk folder
- Verify email domain has proper SPF/DKIM records
- Check email service (Gmail, SendGrid) delivery logs
- Verify `SMTP_FROM_EMAIL` matches your domain

## Security Best Practices

1. **Never commit secrets to GitHub:**
   - Use Supabase secrets for all credentials
   - Keep `.env.local` private

2. **Use App Passwords for Gmail:**
   - More secure than storing main Gmail password
   - Can be revoked anytime

3. **Enable SMTP Authentication:**
   - Always use username/password authentication
   - Use SMTP over TLS (port 587 usually safer than 465)

4. **Rate Limiting:**
   - Consider implementing rate limiting in your app
   - Email providers have sending limits

## Files Modified

1. **supabase/functions/send-verification-email/index.ts** (NEW)
   - Supabase Edge Function using Nodemailer
   - Supports Gmail, SMTP, SendGrid

2. **src/lib/nodemailerService.ts** (NEW)
   - Client-side service calling the Edge Function
   - Template functions for common emails

3. **src/lib/verificationService.ts** (MODIFIED)
   - Updated to use Nodemailer instead of Blink notifications
   - Maintains same API for verification code sending

4. **package.json** (MODIFIED)
   - Added: `nodemailer` and `@types/nodemailer`

## Next Steps

1. Configure your email service (Gmail, SMTP, SendGrid)
2. Add environment variables to Supabase
3. Deploy the Edge Function
4. Test email sending from your app
5. Monitor email delivery in production

## Support

For issues with:
- **Nodemailer:** https://nodemailer.com/
- **Supabase Edge Functions:** https://supabase.com/docs/guides/functions
- **Gmail App Passwords:** https://support.google.com/accounts/answer/185833
- **SendGrid:** https://sendgrid.com/docs/
