# Nodemailer Quick Reference

## Email System Overview

Your organ donation system now has a complete email infrastructure using Nodemailer via Supabase Edge Functions.

## Quick Setup (5 Minutes)

### 1. Choose Email Provider

**Gmail** (fastest, recommended for testing):
- Enable 2FA on Google account
- Get app password at: https://myaccount.google.com/apppasswords
- Takes: 2 minutes

**SendGrid** (professional):
- Sign up: https://sendgrid.com
- Get API key from Settings → API Keys
- Takes: 5 minutes

**Custom SMTP** (any email service):
- Get SMTP credentials from your provider
- Takes: 5 minutes

### 2. Add Secrets to Supabase

1. Open: https://app.supabase.com → Your Project
2. Go: Settings → Edge Functions → Secrets
3. Add based on your provider:

**Gmail:**
```
SMTP_SERVICE = gmail
GMAIL_USER = your-email@gmail.com
GMAIL_PASSWORD = xxxx xxxx xxxx xxxx
SMTP_FROM_EMAIL = your-email@gmail.com
```

**SendGrid:**
```
SMTP_SERVICE = sendgrid
SENDGRID_API_KEY = SG.your-key
SMTP_FROM_EMAIL = noreply@yourdomain.com
```

### 3. Deploy Function

```bash
npx supabase functions deploy send-verification-email
```

✅ Done! Email system is live.

## Available Email Functions

```typescript
// Email verification (auto-used in signup)
sendVerificationEmailWithNodemailer(email, code)

// Password reset
sendPasswordResetEmail(email, resetLink, userName?)

// Welcome email (add to signup after email verification)
sendWelcomeEmailWithNodemailer(email, displayName, role)

// Match notification
sendMatchNotificationEmail(email, {name, organType, compatibilityScore?})

// Admin notifications
sendAdminNewDonorNotification(adminEmail, donorName, organType)
sendAdminNewRecipientNotification(adminEmail, recipientName, organNeeded, urgency)

// Match status update
sendMatchStatusUpdate(email, name, organType, status, message?)
```

## Integration Points

### Already Working ✅
- Email verification (signup flow)
- Password reset (forgot password)

### Ready to Add
- Welcome email (after signup)
- Match notifications (when match created)
- Admin notifications (new registrations)
- Status updates (match status changes)

## Test Email Sending

**Browser console:**
```javascript
import { sendEmailWithNodemailer } from './lib/nodemailerService';

const result = await sendEmailWithNodemailer({
  to: 'test@example.com',
  subject: 'Test',
  html: '<h1>Hello</h1>',
  text: 'Hello'
});

console.log(result);
```

**Check logs:**
```bash
npx supabase functions fetch-logs send-verification-email
```

## Email Templates

All templates defined in: `src/lib/emailTemplates.ts`

- Professional HTML design
- Mobile responsive
- Brand colors (#DC2626 red theme)
- Plain text fallback
- Clear calls to action

## Troubleshooting

| Issue | Solution |
|-------|----------|
| "Credentials not configured" | Add secrets to Supabase dashboard |
| "Email service returned 500" | Check function logs: `npx supabase functions fetch-logs send-verification-email` |
| "Invalid email" | Verify email format, no extra whitespace |
| "SMTP timeout" | Check SMTP_HOST, SMTP_PORT, SMTP_SECURE settings |
| "SendGrid key invalid" | Create new API key at sendgrid.com |

## File Structure

```
src/lib/
  ├─ nodemailerService.ts        ← Main email functions
  └─ emailTemplates.ts            ← Email HTML/text templates

supabase/functions/
  └─ send-verification-email/
      └─ index.ts                 ← Supabase Edge Function (Deno)

.env.local.example               ← Configuration reference
```

## Email Types

| Type | Template | Recipient | When Sent |
|------|----------|-----------|-----------|
| Verification | `getVerificationEmailTemplate()` | User | During signup |
| Password Reset | `getPasswordResetEmailTemplate()` | User | Forgot password |
| Welcome | `getWelcomeEmailTemplate()` | User | After email verified |
| Match Found | `getMatchNotificationTemplate()` | Recipient | When match created |
| Admin New Donor | `getAdminNewDonorTemplate()` | Admin | New donor registers |
| Admin New Recipient | `getAdminNewRecipientTemplate()` | Admin | New recipient registers |
| Status Update | `getMatchStatusUpdateTemplate()` | User | Match status changes |

## Sending Workflow

```
User Action
  ↓
React Component
  ↓
sendEmailWithNodemailer()
  ↓
HTTP POST to Supabase Edge Function
  ↓
Edge Function receives request
  ↓
Load credentials from Supabase Secrets
  ↓
Connect to email provider (Gmail/SMTP/SendGrid)
  ↓
Send email
  ↓
Return success/error response
  ↓
React shows toast notification
```

## Email Features

✅ Multiple recipients (to, cc, bcc)
✅ HTML and plain text versions
✅ Professional templates
✅ Error handling
✅ Secure credential storage
✅ Backend-only sending
✅ Detailed logging
✅ Multiple provider support

## Next Steps

1. ✅ Setup email provider and add secrets to Supabase
2. ✅ Deploy edge function: `npx supabase functions deploy send-verification-email`
3. ✅ Test signup flow to verify email verification works
4. ✅ Add welcome email to signup flow
5. ✅ Add match notifications when matches are created
6. ✅ Add admin notifications for new registrations
7. ✅ Add status updates when match status changes

## Configuration Reference

### Supabase Secrets for Gmail
```
SMTP_SERVICE=gmail
GMAIL_USER=your-email@gmail.com
GMAIL_PASSWORD=xxxx xxxx xxxx xxxx
SMTP_FROM_EMAIL=your-email@gmail.com
```

### Supabase Secrets for SMTP
```
SMTP_SERVICE=smtp
SMTP_HOST=smtp.yourdomain.com
SMTP_PORT=587
SMTP_USER=your-username
SMTP_PASSWORD=your-password
SMTP_SECURE=false
SMTP_FROM_EMAIL=noreply@yourdomain.com
```

### Supabase Secrets for SendGrid
```
SMTP_SERVICE=sendgrid
SENDGRID_API_KEY=SG.xxxxxxxxxxxxx
SMTP_FROM_EMAIL=noreply@yourdomain.com
```

## Documentation Files

- **NODEMAILER_COMPLETE_SETUP.md** - Comprehensive setup guide
- **NODEMAILER_QUICK_REFERENCE.md** - This file
- **.env.local.example** - Configuration template

## Support

- Check logs: `npx supabase functions fetch-logs send-verification-email`
- Review code: `src/lib/nodemailerService.ts`
- Check templates: `src/lib/emailTemplates.ts`
- Full setup guide: `NODEMAILER_COMPLETE_SETUP.md`
