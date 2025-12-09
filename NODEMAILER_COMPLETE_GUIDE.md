# NodeMailer Complete Implementation Guide
# Organ Donation Management System

## 🎯 Overview

Your organ donation management system now has a **complete, production-ready email infrastructure** using NodeMailer via Supabase Edge Functions. This guide covers everything you need to know to configure, deploy, and use the email system.

---

## 📋 Table of Contents

1. [Architecture](#architecture)
2. [Features](#features)
3. [Quick Start](#quick-start)
4. [Configuration Options](#configuration-options)
5. [Email Templates](#email-templates)
6. [Integration Points](#integration-points)
7. [Deployment](#deployment)
8. [Testing](#testing)
9. [Troubleshooting](#troubleshooting)
10. [Best Practices](#best-practices)

---

## 🏗 Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│  React Frontend (Browser)                                       │
│  ├─ User triggers email (verification, registration, etc.)     │
│  ├─ Calls: sendVerificationEmailWithNodemailer()              │
│  │          sendWelcomeEmailWithNodemailer()                   │
│  │          sendMatchNotificationEmail()                       │
│  └─ HTTP POST → Supabase Edge Function                        │
└────────────────────────┬────────────────────────────────────────┘
                         │ (HTTPS + Auth Header)
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│  Supabase Edge Function                                         │
│  └─ supabase/functions/send-verification-email/index.ts        │
│     ├─ Validates request (email format, required fields)       │
│     ├─ Reads SMTP credentials from environment secrets         │
│     ├─ Determines email service (Gmail/SMTP/SendGrid)          │
│     └─ Uses denomailer (SMTP client) or SendGrid API          │
└────────────────────────┬────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│  Email Service Provider                                         │
│  ├─ Gmail (smtp.gmail.com:587)                                │
│  ├─ Custom SMTP (your-server.com:587)                         │
│  └─ SendGrid (api.sendgrid.com)                               │
└────────────────────────┬────────────────────────────────────────┘
                         │
                         ▼
                   User's Inbox ✉️
```

### Key Security Features

✅ **Zero Client-Side Credentials** - All SMTP credentials stored server-side only  
✅ **Authentication Required** - Edge Function requires Supabase anon key  
✅ **Input Validation** - Email format and required fields validated  
✅ **Error Sanitization** - Safe error messages, no credential leaks  
✅ **HTTPS Only** - All communication encrypted  

---

## ✨ Features

### Email Service Support

- **Gmail** - Using App Passwords (recommended for testing)
- **Custom SMTP** - Any SMTP-compatible provider (Mailgun, Postmark, Amazon SES, etc.)
- **SendGrid** - Via REST API (high deliverability)

### Email Capabilities

- ✅ HTML and plain text emails
- ✅ Multiple recipients (to, cc, bcc)
- ✅ Custom sender addresses
- ✅ Reply-to addresses
- ✅ Professional templates with branding
- ✅ Responsive design (mobile-friendly)
- ✅ Attachment support (coming soon)

### Professional Templates Included

1. **Email Verification** - OTP code with expiry
2. **Welcome Email** - Role-based welcome messages
3. **Match Notification** - Urgent organ match alerts
4. **Password Reset** - Secure password reset links
5. **Admin Notifications** - New donor/recipient alerts
6. **Match Status Updates** - Approved/rejected/pending notifications

---

## 🚀 Quick Start

### Step 1: Choose Your Email Service

#### Option A: Gmail (5 minutes, great for testing)

1. **Enable 2-Factor Authentication** on your Gmail account
2. **Generate App Password:**
   - Go to: https://myaccount.google.com/apppasswords
   - Select "Mail" and "Other (Custom name)"
   - Name it "Organ Donation System"
   - Copy the 16-character password (e.g., `abcd efgh ijkl mnop`)

3. **Add to Supabase:**
   - Go to Supabase Dashboard → Your Project
   - Navigate to: **Settings → Edge Functions → Environment Variables**
   - Click "Add Variable" for each:

   ```bash
   SMTP_SERVICE = gmail
   GMAIL_USER = your-email@gmail.com
   GMAIL_PASSWORD = abcdefghijklmnop
   SMTP_FROM_EMAIL = your-email@gmail.com
   ```

#### Option B: SendGrid (production recommended)

1. **Sign up** at https://sendgrid.com (free tier: 100 emails/day)
2. **Create API Key:**
   - Go to: Settings → API Keys → Create API Key
   - Name: "Organ Donation System"
   - Permissions: "Full Access" or "Mail Send" only
   - Copy the API key (starts with `SG.`)

3. **Add to Supabase:**
   ```bash
   SMTP_SERVICE = sendgrid
   SENDGRID_API_KEY = SG.xxxxxxxxxxxxxxxxxxxxx
   SMTP_FROM_EMAIL = noreply@yourdomain.com
   ```

#### Option C: Custom SMTP (any provider)

For Mailgun, Postmark, Amazon SES, or your own SMTP server:

```bash
SMTP_SERVICE = smtp
SMTP_HOST = smtp.yourdomain.com
SMTP_PORT = 587
SMTP_USER = your-smtp-username
SMTP_PASSWORD = your-smtp-password
SMTP_SECURE = false
SMTP_FROM_EMAIL = noreply@yourdomain.com
```

### Step 2: Deploy Edge Function

```bash
# Install Supabase CLI (if not already installed)
npm install -g supabase

# Login to Supabase
supabase login

# Link your project (get Reference ID from Supabase dashboard)
supabase link --project-ref YOUR_PROJECT_ID

# Deploy the email function
supabase functions deploy send-verification-email

# View function logs to verify deployment
supabase functions logs send-verification-email
```

### Step 3: Test Email Sending

Test from your browser console or React component:

```typescript
import { sendVerificationEmailWithNodemailer } from '@/lib/nodemailerService';

// Test email verification
const result = await sendVerificationEmailWithNodemailer(
  'your-test-email@example.com',
  '123456'
);

console.log(result);
// { success: true, messageId: "...", message: "Email sent successfully" }
```

---

## ⚙️ Configuration Options

### Environment Variables Reference

| Variable | Required For | Description | Example |
|----------|-------------|-------------|---------|
| `SMTP_SERVICE` | All | Email service to use | `gmail`, `smtp`, `sendgrid` |
| `GMAIL_USER` | Gmail | Gmail account email | `user@gmail.com` |
| `GMAIL_PASSWORD` | Gmail | Gmail App Password (16 chars) | `abcdefghijklmnop` |
| `SMTP_HOST` | Custom SMTP | SMTP server hostname | `smtp.mailgun.org` |
| `SMTP_PORT` | Custom SMTP | SMTP server port | `587` (usually) |
| `SMTP_USER` | Custom SMTP | SMTP username | `postmaster@yourdomain.com` |
| `SMTP_PASSWORD` | Custom SMTP | SMTP password | `your-password` |
| `SMTP_SECURE` | Custom SMTP | Use SSL/TLS | `true` or `false` |
| `SENDGRID_API_KEY` | SendGrid | SendGrid API key | `SG.xxxxxxx` |
| `SMTP_FROM_EMAIL` | All | Default sender email | `noreply@yourdomain.com` |

### Setting Environment Variables in Supabase

1. **Via Dashboard:**
   - Go to: Settings → Edge Functions → Environment Variables
   - Click "Add Variable"
   - Enter name and value
   - Click "Save"

2. **Via CLI:**
   ```bash
   supabase secrets set SMTP_SERVICE=gmail
   supabase secrets set GMAIL_USER=your-email@gmail.com
   supabase secrets set GMAIL_PASSWORD=your-app-password
   supabase secrets set SMTP_FROM_EMAIL=your-email@gmail.com
   ```

3. **Verify secrets are set:**
   ```bash
   supabase secrets list
   ```

---

## 📧 Email Templates

All templates are in `src/lib/emailTemplates.ts`. They include:

### 1. Email Verification (`getVerificationEmailTemplate`)

```typescript
import { sendVerificationEmailWithNodemailer } from '@/lib/nodemailerService';

await sendVerificationEmailWithNodemailer('user@example.com', '123456');
```

**Features:**
- Large OTP code display
- 10-minute expiry notice
- Red brand gradient
- Mobile-responsive

### 2. Welcome Email (`getWelcomeEmailTemplate`)

```typescript
import { sendWelcomeEmailWithNodemailer } from '@/lib/nodemailerService';

await sendWelcomeEmailWithNodemailer(
  'user@example.com',
  'John Doe',
  'donor' // or 'recipient', 'hospital', 'admin'
);
```

**Features:**
- Role-specific messages
- Dashboard link
- Professional branding

### 3. Match Notification (`getMatchNotificationTemplate`)

```typescript
import { sendMatchNotificationEmail } from '@/lib/nodemailerService';

await sendMatchNotificationEmail('user@example.com', {
  name: 'John Doe',
  organType: 'Kidney',
  compatibilityScore: 95
});
```

**Features:**
- Urgent call-to-action
- Compatibility score
- Time-sensitive warning
- Green success gradient

### 4. Password Reset (`getPasswordResetEmailTemplate`)

```typescript
import { sendPasswordResetEmail } from '@/lib/nodemailerService';

await sendPasswordResetEmail(
  'user@example.com',
  'https://app.com/reset?token=xxx',
  'John Doe'
);
```

**Features:**
- Secure reset link
- 24-hour expiry
- Security warnings

### 5. Admin Notifications

```typescript
import {
  sendAdminNewDonorNotification,
  sendAdminNewRecipientNotification
} from '@/lib/nodemailerService';

// New donor
await sendAdminNewDonorNotification(
  'admin@hospital.com',
  'John Doe',
  'Kidney'
);

// New recipient
await sendAdminNewRecipientNotification(
  'admin@hospital.com',
  'Jane Smith',
  'Liver',
  'critical'
);
```

### 6. Match Status Updates

```typescript
import { sendMatchStatusUpdate } from '@/lib/nodemailerService';

await sendMatchStatusUpdate(
  'user@example.com',
  'John Doe',
  'Kidney',
  'approved', // or 'rejected', 'pending'
  'Your match has been approved by Dr. Smith.'
);
```

---

## 🔗 Integration Points

### Where Emails Are Sent

1. **User Registration** → `sendWelcomeEmailWithNodemailer()`
2. **Email Verification** → `sendVerificationEmailWithNodemailer()`
3. **Password Reset** → `sendPasswordResetEmail()`
4. **Organ Match Found** → `sendMatchNotificationEmail()`
5. **New Donor Registration** → `sendAdminNewDonorNotification()`
6. **New Recipient Registration** → `sendAdminNewRecipientNotification()`
7. **Match Status Change** → `sendMatchStatusUpdate()`

### Example Integration

```typescript
// In your registration component
import { sendWelcomeEmailWithNodemailer } from '@/lib/nodemailerService';
import { toast } from 'sonner';

async function handleRegistration(email: string, displayName: string, role: string) {
  try {
    // Create user account
    const user = await createUser(email, displayName, role);
    
    // Send welcome email
    const emailResult = await sendWelcomeEmailWithNodemailer(
      email,
      displayName,
      role as 'donor' | 'recipient' | 'hospital' | 'admin'
    );
    
    if (emailResult.success) {
      toast.success('Welcome email sent!');
    } else {
      console.error('Email failed:', emailResult.error);
      // Don't block registration if email fails
    }
  } catch (error) {
    console.error('Registration error:', error);
    toast.error('Registration failed');
  }
}
```

---

## 🚢 Deployment

### Initial Deployment

```bash
# 1. Ensure Supabase CLI is installed
npm install -g supabase

# 2. Login to Supabase
supabase login

# 3. Link project (get Reference ID from dashboard)
supabase link --project-ref YOUR_PROJECT_REF

# 4. Deploy function
supabase functions deploy send-verification-email

# 5. Check deployment status
supabase functions list
```

### Updating the Function

After making changes to `supabase/functions/send-verification-email/index.ts`:

```bash
# Redeploy
supabase functions deploy send-verification-email

# View logs
supabase functions logs send-verification-email --follow
```

### Production Checklist

- [ ] Email service credentials configured in Supabase
- [ ] Edge Function deployed successfully
- [ ] Test emails sent and received
- [ ] SPF/DKIM records configured (if using custom domain)
- [ ] `SMTP_FROM_EMAIL` matches your verified domain
- [ ] Rate limits understood (Gmail: 500/day, SendGrid free: 100/day)
- [ ] Error handling tested
- [ ] Function logs monitored

---

## 🧪 Testing

### Test from Browser Console

```javascript
// Open browser console on your app
const result = await fetch(
  'https://YOUR_PROJECT.supabase.co/functions/v1/send-verification-email',
  {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer YOUR_SUPABASE_ANON_KEY'
    },
    body: JSON.stringify({
      to: 'test@example.com',
      subject: 'Test Email',
      html: '<h1>Hello World</h1>',
      text: 'Hello World'
    })
  }
);

const data = await result.json();
console.log(data);
```

### Test from Terminal

```bash
curl -X POST \
  'https://YOUR_PROJECT.supabase.co/functions/v1/send-verification-email' \
  -H 'Authorization: Bearer YOUR_SUPABASE_ANON_KEY' \
  -H 'Content-Type: application/json' \
  -d '{
    "to": "test@example.com",
    "subject": "Test Email",
    "html": "<h1>Hello</h1>",
    "text": "Hello"
  }'
```

### Test Using Component

```typescript
import { sendVerificationEmailWithNodemailer } from '@/lib/nodemailerService';

function TestEmailButton() {
  const [loading, setLoading] = useState(false);
  
  const handleTest = async () => {
    setLoading(true);
    try {
      const result = await sendVerificationEmailWithNodemailer(
        'your-email@example.com',
        '123456'
      );
      
      if (result.success) {
        alert('✅ Email sent! Check your inbox.');
      } else {
        alert(`❌ Failed: ${result.error}`);
      }
    } finally {
      setLoading(false);
    }
  };
  
  return (
    <button onClick={handleTest} disabled={loading}>
      {loading ? 'Sending...' : 'Send Test Email'}
    </button>
  );
}
```

---

## 🐛 Troubleshooting

### Common Issues

| Issue | Cause | Solution |
|-------|-------|----------|
| `Supabase configuration missing` | Missing env vars in `.env.local` | Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` |
| `Gmail credentials not configured` | Missing Supabase secrets | Set `GMAIL_USER` and `GMAIL_PASSWORD` in dashboard |
| `Invalid email address` | Malformed email | Validate email format before sending |
| `Email service returned 404` | Function not deployed | Run `supabase functions deploy send-verification-email` |
| Emails not arriving | Spam folder / rate limit | Check spam, verify sending limits not exceeded |
| `Authentication failed` (Gmail) | Using regular password | Use App Password, not account password |
| `Connection timeout` | Firewall / port blocked | Try port 465 instead of 587, or use SendGrid |

### Debugging Steps

1. **Check Function Logs:**
   ```bash
   supabase functions logs send-verification-email --follow
   ```

2. **Verify Environment Variables:**
   ```bash
   supabase secrets list
   ```

3. **Test Edge Function Directly:**
   ```bash
   curl -X POST https://YOUR_PROJECT.supabase.co/functions/v1/send-verification-email \
     -H "Authorization: Bearer YOUR_KEY" \
     -H "Content-Type: application/json" \
     -d '{"to":"test@example.com","subject":"Test","html":"<p>Test</p>","text":"Test"}'
   ```

4. **Check Email Provider Dashboard:**
   - Gmail: Check "Sent" folder
   - SendGrid: Check Activity Feed
   - Custom SMTP: Check provider logs

---

## 🎯 Best Practices

### Security

1. **Never commit secrets** - Always use Supabase secrets, never `.env` files
2. **Use App Passwords** - For Gmail, never use main account password
3. **Verify sender domain** - Configure SPF/DKIM records for production
4. **Rate limit** - Implement client-side rate limiting to prevent abuse
5. **Validate inputs** - Always validate email addresses before sending

### Deliverability

1. **Use verified sender** - Configure `SMTP_FROM_EMAIL` with verified domain
2. **Include unsubscribe** - For marketing emails (if applicable)
3. **Test spam score** - Use tools like mail-tester.com
4. **Monitor bounces** - Track failed deliveries
5. **Warm up domain** - Start with low volumes, gradually increase

### Performance

1. **Don't block UI** - Send emails asynchronously
2. **Handle failures gracefully** - Don't stop user flow if email fails
3. **Batch when possible** - Group notifications
4. **Use queues** - For high-volume sending (future enhancement)
5. **Monitor quotas** - Track daily sending limits

### Template Maintenance

1. **Test in multiple clients** - Gmail, Outlook, Apple Mail
2. **Use inline CSS** - For email client compatibility
3. **Provide text version** - Always include plain text alternative
4. **Keep mobile-friendly** - Responsive design required
5. **Update branding consistently** - Use `src/lib/emailTemplates.ts`

---

## 📞 Support

### Need Help?

- **Documentation:** This file + `NODEMAILER_SETUP.md`
- **Supabase Docs:** https://supabase.com/docs/guides/functions
- **Gmail App Passwords:** https://support.google.com/accounts/answer/185833
- **SendGrid Docs:** https://sendgrid.com/docs/

### Common Provider Links

- **Gmail SMTP:** https://support.google.com/mail/answer/7126229
- **SendGrid:** https://sendgrid.com
- **Mailgun:** https://www.mailgun.com
- **Postmark:** https://postmarkapp.com
- **Amazon SES:** https://aws.amazon.com/ses

---

## 🎉 Summary

Your Organ Donation Management System now has:

✅ **Complete email infrastructure** with NodeMailer  
✅ **Multiple provider support** (Gmail, SMTP, SendGrid)  
✅ **Professional HTML templates** for all email types  
✅ **Secure server-side sending** via Supabase Edge Functions  
✅ **Production-ready** with error handling and validation  
✅ **Easy to extend** with new templates and features  

**Next Steps:**
1. Configure your email service (5 minutes)
2. Deploy the Edge Function (1 minute)
3. Test email sending (2 minutes)
4. Monitor and iterate based on logs

**You're ready to send emails!** 🚀
