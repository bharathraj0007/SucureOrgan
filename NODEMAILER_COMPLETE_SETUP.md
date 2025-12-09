# Nodemailer Complete Setup Guide

## Overview

This document provides complete instructions for setting up Nodemailer for email sending in the Organ Donation Management System. The system uses Supabase Edge Functions to send emails securely from the backend.

## Architecture

```
User Action (Signup, Password Reset, etc.)
    ↓
Frontend (React) calls sendEmailWithNodemailer()
    ↓
HTTP POST to Supabase Edge Function (/send-verification-email)
    ↓
Nodemailer on Supabase Edge Function (Deno runtime)
    ↓
Email Provider (Gmail, SMTP, or SendGrid)
    ↓
User's Email Inbox
```

## Key Features

✅ **Multiple Email Providers:**
- Gmail (with App Passwords)
- Custom SMTP servers
- SendGrid API

✅ **Professional Email Templates:**
- Email verification
- Password reset
- Welcome emails
- Match notifications
- Admin notifications

✅ **Security:**
- Credentials stored in Supabase Secrets (not in code)
- Backend-only email sending (no frontend exposure)
- Secure token verification
- Error handling with detailed logs

## Setup Steps

### Step 1: Choose Your Email Provider

#### Option A: Gmail (Recommended for Testing)

**Advantages:** Free, easy to setup, no account needed beyond Gmail

**Steps:**
1. Go to your Google Account: https://myaccount.google.com/
2. Enable 2-Factor Authentication (if not already enabled)
3. Go to https://myaccount.google.com/apppasswords
4. Select "Mail" → "Windows Computer" (or your platform)
5. Copy the generated 16-character password (looks like: `xxxx xxxx xxxx xxxx`)
6. Save GMAIL_USER and GMAIL_PASSWORD for later

#### Option B: Custom SMTP Server

**Advantages:** Works with any email provider (Mailgun, Postmark, etc.)

**Get credentials from your email provider:**
- SMTP_HOST: `smtp.yourdomain.com`
- SMTP_PORT: Usually `587` (TLS) or `465` (SSL)
- SMTP_USER: Your email username
- SMTP_PASSWORD: Your email password
- SMTP_SECURE: Set to `true` for port 465, `false` for port 587
- SMTP_FROM_EMAIL: Your sender email address

#### Option C: SendGrid (Professional/Production)

**Advantages:** Reliable, professional-grade email service

**Steps:**
1. Sign up at https://sendgrid.com
2. Go to Settings → API Keys
3. Create new API key
4. Copy the API key (starts with `SG.`)
5. Save SENDGRID_API_KEY for later

### Step 2: Add Secrets to Supabase

1. **Log in to Supabase Dashboard:** https://app.supabase.com
2. **Select your project**
3. **Go to:** Settings → Edge Functions → Secrets
4. **Click "New Secret"** and add the following based on your choice:

#### For Gmail:
```
SMTP_SERVICE = gmail
GMAIL_USER = your-email@gmail.com
GMAIL_PASSWORD = xxxx xxxx xxxx xxxx
SMTP_FROM_EMAIL = your-email@gmail.com
```

#### For Custom SMTP:
```
SMTP_SERVICE = smtp
SMTP_HOST = smtp.yourdomain.com
SMTP_PORT = 587
SMTP_USER = your-email@domain.com
SMTP_PASSWORD = your-password
SMTP_SECURE = false
SMTP_FROM_EMAIL = noreply@yourdomain.com
```

#### For SendGrid:
```
SMTP_SERVICE = sendgrid
SENDGRID_API_KEY = SG.xxxxxxxxxxxxx
SMTP_FROM_EMAIL = noreply@yourdomain.com
```

### Step 3: Deploy the Edge Function

The Edge Function is already created at: `supabase/functions/send-verification-email/index.ts`

**Deploy it:**
```bash
npm install -g supabase  # Install Supabase CLI (if not already installed)
npx supabase functions deploy send-verification-email
```

**Verify deployment:**
```bash
npx supabase functions fetch-logs send-verification-email
```

## Integration Points

### 1. Email Verification

**Where it's called:** `AuthDialog.tsx` (signup flow)

```typescript
import { sendVerificationEmailWithNodemailer } from '../lib/nodemailerService';

// In signup handler
const result = await sendVerificationEmailWithNodemailer(email, verificationCode);
```

**What it does:**
- Sends OTP code to user's email
- Code is 6 digits and expires in 10 minutes
- User enters code to verify email ownership

### 2. Password Reset

**Where it's called:** `ForgotPasswordDialog.tsx`

```typescript
import { sendPasswordResetEmail } from '../lib/nodemailerService';

// In password reset handler
const result = await sendPasswordResetEmail(email, resetLink, userName);
```

**What it does:**
- Sends secure password reset link
- Link expires in 24 hours
- Professional email template with branding

### 3. Welcome Email

**Where to add it:** `AuthDialog.tsx` (after successful signup)

```typescript
import { sendWelcomeEmailWithNodemailer } from '../lib/nodemailerService';

// After successful signup
await sendWelcomeEmailWithNodemailer(email, displayName, role);
```

**What it does:**
- Welcomes new user to the system
- Includes role-specific information
- Provides link to dashboard

### 4. Match Notifications

**Where to add it:** `AdminDashboard.tsx` (when match is created)

```typescript
import { sendMatchNotificationEmail } from '../lib/nodemailerService';

// When a match is created
await sendMatchNotificationEmail(recipientEmail, {
  name: recipientName,
  organType: 'Kidney',
  compatibilityScore: 92
});
```

**What it does:**
- Notifies recipient of potential match
- Includes urgency (time-sensitive)
- Calls to action with dashboard link

### 5. Admin Notifications

**Where to add it:** When new donors/recipients register

```typescript
import { 
  sendAdminNewDonorNotification,
  sendAdminNewRecipientNotification 
} from '../lib/nodemailerService';

// When new donor registers
await sendAdminNewDonorNotification(adminEmail, donorName, organType);

// When new recipient registers
await sendAdminNewRecipientNotification(
  adminEmail, 
  recipientName, 
  organNeeded, 
  urgency
);
```

## Email Templates

All email templates are defined in `src/lib/emailTemplates.ts`

Available templates:
- `getVerificationEmailTemplate()` - Email verification code
- `getPasswordResetEmailTemplate()` - Password reset link
- `getWelcomeEmailTemplate()` - Welcome email
- `getMatchNotificationTemplate()` - Match found notification
- `getAdminNewDonorTemplate()` - Admin donor notification
- `getAdminNewRecipientTemplate()` - Admin recipient notification
- `getMatchStatusUpdateTemplate()` - Match status update

Each template includes:
- Professional HTML version
- Plain text fallback
- Consistent branding (red color scheme: #DC2626)
- Clear calls to action
- Mobile-responsive design

## Testing Email Sending

### Test 1: Verify Configuration

```typescript
// In browser console (after app loads)
import { sendEmailWithNodemailer } from './lib/nodemailerService';

const result = await sendEmailWithNodemailer({
  to: 'your-test-email@example.com',
  subject: 'Test Email',
  html: '<h1>Hello from Nodemailer!</h1>',
  text: 'Hello from Nodemailer!'
});

console.log(result);
```

**Expected result:**
```json
{
  "success": true,
  "messageId": "gmail_1234567890",
  "message": "Email sent successfully via Gmail"
}
```

### Test 2: Verify Edge Function Logs

```bash
npx supabase functions fetch-logs send-verification-email
```

**Look for:**
- ✅ Email sent successfully messages
- ❌ Error messages if sending failed
- Timestamps of each attempt

### Test 3: Full Sign-Up Flow

1. Open your app at http://localhost:5173
2. Click "Sign Up"
3. Fill in all fields with test data
4. Submit the form
5. Check your email inbox for verification code
6. Enter the code in the dialog
7. Verify that you receive a welcome email

## Troubleshooting

### Issue: "Email service returned 500"

**Cause:** Edge Function error

**Fix:**
1. Check logs: `npx supabase functions fetch-logs send-verification-email`
2. Look for error messages
3. Verify all secrets are set correctly

### Issue: "Gmail credentials not configured"

**Cause:** GMAIL_USER or GMAIL_PASSWORD not set in Supabase Secrets

**Fix:**
1. Go to Supabase Dashboard
2. Settings → Edge Functions → Secrets
3. Verify GMAIL_USER and GMAIL_PASSWORD are set
4. Redeploy function: `npx supabase functions deploy send-verification-email`

### Issue: "Invalid email address format"

**Cause:** Email validation failed

**Fix:**
- Verify email format is correct
- Remove any extra whitespace
- Use lowercase email addresses

### Issue: "SMTP connection timeout"

**Cause:** SMTP credentials or server incorrect

**Fix:**
1. Test SMTP credentials with third-party tool (e.g., SMTP Test)
2. Verify SMTP_HOST is correct
3. Verify SMTP_PORT matches your provider (587 or 465)
4. Check if SMTP_SECURE matches the port (false for 587, true for 465)

### Issue: "SendGrid API key invalid"

**Cause:** Incorrect or expired API key

**Fix:**
1. Go to SendGrid Settings → API Keys
2. Create a new API key
3. Update SENDGRID_API_KEY in Supabase Secrets
4. Redeploy function

## Email Sending Workflow Summary

```
┌─────────────────────────────────────────────────────────────┐
│                    Organ Donation System                    │
│                    Email Sending Workflow                   │
└─────────────────────────────────────────────────────────────┘

1. USER ACTION
   ├─ Sign Up
   ├─ Reset Password
   ├─ Match Found
   └─ Admin Notification

2. FRONTEND (React)
   ├─ Collect user data
   ├─ Validate input
   └─ Call sendEmailWithNodemailer()

3. SUPABASE EDGE FUNCTION
   ├─ Receive email payload
   ├─ Load email credentials from Secrets
   ├─ Select provider (Gmail/SMTP/SendGrid)
   └─ Send email

4. EMAIL PROVIDER
   ├─ Gmail: SMTP at smtp.gmail.com:587
   ├─ Custom SMTP: Your configured server
   └─ SendGrid: API at api.sendgrid.com/v3/mail/send

5. USER
   └─ Receives email in inbox

SECURITY:
✓ Credentials never exposed in code
✓ Only backend sends emails
✓ Secure token-based verification
✓ Error logging without exposing secrets
✓ Rate limiting via Supabase
```

## Available Email Functions

### sendEmailWithNodemailer(payload)
**Core function** - Sends generic email

```typescript
const result = await sendEmailWithNodemailer({
  to: 'user@example.com',
  subject: 'Test',
  html: '<h1>Hello</h1>',
  text: 'Hello'
});
```

### sendVerificationEmailWithNodemailer(email, code)
**Email verification** - Sends OTP code

```typescript
const result = await sendVerificationEmailWithNodemailer(
  'user@example.com',
  '123456'
);
```

### sendPasswordResetEmail(email, resetLink, userName?)
**Password reset** - Sends secure reset link

```typescript
const result = await sendPasswordResetEmail(
  'user@example.com',
  'https://app.com/reset?token=xxx',
  'John Doe'
);
```

### sendWelcomeEmailWithNodemailer(email, displayName, role)
**Welcome email** - Sends welcome message

```typescript
const result = await sendWelcomeEmailWithNodemailer(
  'user@example.com',
  'John Doe',
  'donor' // or 'recipient', 'hospital', 'admin'
);
```

### sendMatchNotificationEmail(email, matchDetails)
**Match notification** - Sends match found alert

```typescript
const result = await sendMatchNotificationEmail(
  'recipient@example.com',
  {
    name: 'John',
    organType: 'Kidney',
    compatibilityScore: 92
  }
);
```

### sendAdminNewDonorNotification(adminEmail, donorName, organType)
**Admin notification** - Alerts admin to new donor

```typescript
const result = await sendAdminNewDonorNotification(
  'admin@example.com',
  'Alice Smith',
  'Heart'
);
```

### sendAdminNewRecipientNotification(adminEmail, recipientName, organNeeded, urgency)
**Admin notification** - Alerts admin to new recipient

```typescript
const result = await sendAdminNewRecipientNotification(
  'admin@example.com',
  'Bob Johnson',
  'Liver',
  'critical'
);
```

### sendMatchStatusUpdate(email, name, organType, status, message?)
**Status update** - Sends match status update

```typescript
const result = await sendMatchStatusUpdate(
  'user@example.com',
  'John Doe',
  'Kidney',
  'approved',
  'Your match has been approved by our medical team.'
);
```

## Next Steps

1. ✅ Choose your email provider
2. ✅ Add secrets to Supabase
3. ✅ Deploy edge function
4. ✅ Test email sending
5. ✅ Integrate into auth flow
6. ✅ Test complete signup flow
7. ✅ Monitor logs for errors

## Support

For issues or questions:
- Check function logs: `npx supabase functions fetch-logs send-verification-email`
- Review email templates: `src/lib/emailTemplates.ts`
- Check integration points: `src/lib/nodemailerService.ts`
- Verify Supabase secrets are correct

## Environment Variables Reference

### Frontend (.env.local)
```
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGc...
```

### Supabase Secrets (Dashboard)

**Gmail:**
```
SMTP_SERVICE=gmail
GMAIL_USER=your-email@gmail.com
GMAIL_PASSWORD=xxxx xxxx xxxx xxxx
SMTP_FROM_EMAIL=your-email@gmail.com
```

**SMTP:**
```
SMTP_SERVICE=smtp
SMTP_HOST=smtp.yourdomain.com
SMTP_PORT=587
SMTP_USER=your-username
SMTP_PASSWORD=your-password
SMTP_SECURE=false
SMTP_FROM_EMAIL=noreply@yourdomain.com
```

**SendGrid:**
```
SMTP_SERVICE=sendgrid
SENDGRID_API_KEY=SG.xxxxx
SMTP_FROM_EMAIL=noreply@yourdomain.com
```
