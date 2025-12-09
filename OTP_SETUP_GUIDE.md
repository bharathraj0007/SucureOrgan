# OTP Setup Guide - Email and SMS Delivery

## Overview

This organ donation management system uses **real OTP delivery** for user verification. OTPs are no longer just logged to console - they are sent directly to users' email addresses and phone numbers.

## Current Setup Status

✅ **Email OTP**: Configured and ready (requires SMTP setup)  
✅ **SMS OTP**: Configured and ready (requires Twilio setup)  
✅ **Edge Functions**: Deployed in Supabase  
⚠️ **Credentials**: Need to be added by admin

---

## How OTP Delivery Works

### Email OTP Flow
1. User requests email verification
2. System generates 6-digit OTP
3. OTP is sent via Supabase Edge Function → SMTP Server → User's Email
4. User enters OTP to verify

### SMS OTP Flow  
1. User requests phone verification
2. System generates 6-digit OTP
3. OTP is sent via Supabase Edge Function → Twilio API → User's Phone
4. User enters OTP to verify

---

## Setting Up Email Delivery (SMTP)

### Option 1: Gmail (Recommended for Testing)

**Step 1: Enable 2-Factor Authentication**
1. Go to https://myaccount.google.com/security
2. Enable 2-Step Verification

**Step 2: Generate App Password**
1. Go to https://myaccount.google.com/apppasswords
2. Select "Mail" and "Other (Custom name)"
3. Name it "Organ Donation System"
4. Click "Generate"
5. Copy the 16-character password (e.g., `abcd efgh ijkl mnop`)

**Step 3: Add Secrets to Supabase**
1. Go to Supabase Dashboard → Your Project → Settings → Secrets
2. Add these secrets:
   - `SMTP_SERVICE` = `gmail`
   - `GMAIL_USER` = `your-email@gmail.com`
   - `GMAIL_PASSWORD` = `your-16-char-app-password`

### Option 2: SendGrid (Recommended for Production)

**Step 1: Get SendGrid API Key**
1. Sign up at https://sendgrid.com
2. Go to Settings → API Keys
3. Click "Create API Key"
4. Give it full access permissions
5. Copy the API key (starts with `SG.`)

**Step 2: Add Secret to Supabase**
1. Go to Supabase Dashboard → Settings → Secrets
2. Add this secret:
   - `SENDGRID_API_KEY` = `SG.your-api-key`

### Option 3: Custom SMTP Server

**Add these secrets to Supabase:**
- `SMTP_HOST` = `smtp.your-server.com`
- `SMTP_PORT` = `587`
- `SMTP_USER` = `your-username`
- `SMTP_PASSWORD` = `your-password`
- `SMTP_SECURE` = `false` (use `true` for port 465)

---

## Setting Up SMS Delivery (Twilio)

### Step 1: Get Twilio Account

1. Go to https://www.twilio.com/try-twilio
2. Sign up for a free account ($15 free credit)
3. Verify your email and phone number

### Step 2: Get Twilio Credentials

1. Go to https://console.twilio.com
2. From the Dashboard, note these values:
   - **Account SID** (e.g., `ACxxxxxxxxxxxxx`)
   - **Auth Token** (click "View" to reveal)
3. Go to Phone Numbers → Buy a Number
4. Choose a number with SMS capability
5. Note your **Twilio Phone Number** (e.g., `+1234567890`)

### Step 3: Add Secrets to Supabase

1. Go to Supabase Dashboard → Your Project → Settings → Secrets
2. Add these 3 secrets:
   - `TWILIO_ACCOUNT_SID` = `ACxxxxxxxxxxxxx`
   - `TWILIO_AUTH_TOKEN` = `your-auth-token`
   - `TWILIO_PHONE_NUMBER` = `+1234567890`

---

## Testing OTP Delivery

### Test Email OTP

1. Open your app
2. Sign up as a new user
3. Enter your real email address
4. Click "Send Verification Code"
5. **Check your email inbox** (and spam folder)
6. You should receive an email with a 6-digit code
7. Enter the code to verify

### Test SMS OTP

1. Continue from email verification
2. Enter your real phone number (with country code, e.g., `+12345678900`)
3. Click "Send Code"
4. **Check your phone for SMS**
5. You should receive a text message with a 6-digit code
6. Enter the code to verify

---

## Development Mode (Without Credentials)

If SMTP/Twilio credentials are not configured, the system falls back to **development mode**:

- **Email OTP**: Attempts to send via edge function, falls back to console log if SMTP not configured
- **SMS OTP**: Logs to browser console with message `📱 [DEV MODE] Phone OTP for +1234567890: 123456`

**To use in development:**
1. Open browser Developer Tools (F12)
2. Go to Console tab
3. Look for OTP codes logged there
4. Copy and paste the code to verify

---

## Security & Production Readiness

### Security Features ✅
- OTP codes are 6 digits (100,000 - 999,999)
- Codes expire after 10 minutes
- Maximum 5 verification attempts per code
- OTPs are transmitted via secure HTTPS
- SMTP/Twilio credentials stored securely in Supabase Secrets (never in client code)

### Production Checklist
- [ ] SMTP credentials added to Supabase Secrets
- [ ] Twilio credentials added to Supabase Secrets
- [ ] Test email delivery with real email address
- [ ] Test SMS delivery with real phone number
- [ ] Verify OTP expiration (wait 10 minutes and try old code)
- [ ] Verify max attempts (enter wrong code 5 times)
- [ ] Check Twilio account has sufficient credits
- [ ] Configure sending limits/rate limiting if needed

---

## Troubleshooting

### Email OTP Not Received

**Check:**
1. Spam/junk folder in email
2. SMTP credentials are correct in Supabase Secrets
3. Gmail App Password has correct format (no spaces: `abcdefghijklmnop`)
4. SendGrid API key is valid and has permissions
5. Browser console for error messages

**Common Issues:**
- Gmail: "Username and Password not accepted" → Use App Password, not regular password
- SendGrid: "Forbidden" → API key needs "Mail Send" permission
- No email: Check Supabase Edge Function logs

### SMS OTP Not Received

**Check:**
1. Phone number format includes country code (e.g., `+12345678900`)
2. Twilio credentials are correct in Supabase Secrets
3. Twilio phone number is SMS-capable
4. Twilio account has credits remaining
5. Browser console for "[DEV MODE]" messages

**Common Issues:**
- "Invalid phone number" → Must include country code with `+`
- "Insufficient credits" → Add more funds to Twilio account
- "Unverified number" → On free Twilio trial, can only send to verified numbers

### OTP Shows in Console Instead of Email/SMS

This means credentials are not configured. See "Development Mode" section above.

**Fix:**
1. Go to Supabase Dashboard → Settings → Secrets
2. Add SMTP credentials (for email) and/or Twilio credentials (for SMS)
3. Edge functions will automatically use the credentials once added
4. No code changes or redeployment needed

---

## Edge Function URLs

Your Supabase edge functions are deployed at:
- **Email**: `https://hirqccnviqtgboofafau.supabase.co/functions/v1/send-verification-email`
- **SMS**: `https://hirqccnviqtgboofafau.supabase.co/functions/v1/send-otp-sms`

These are called automatically by the verification service when users request OTP codes.

---

## Cost Estimation

### Email Costs
- **Gmail**: Free (with app password)
- **SendGrid**: Free tier includes 100 emails/day
- **Custom SMTP**: Depends on provider

### SMS Costs (Twilio)
- **Free Trial**: $15 credit (≈500 SMS in USA)
- **Production**: ~$0.0075 per SMS in USA
- **Monthly Base**: $0 (pay-per-use)

**Example**: 1000 users/month × 1 SMS each = ~$7.50/month

---

## Support

If OTPs are still not being delivered after following this guide:

1. Check Supabase Edge Function logs (Dashboard → Edge Functions → Logs)
2. Check browser console for detailed error messages
3. Verify all secrets are named exactly as shown (case-sensitive)
4. Test with a different email/phone number
5. Contact support with error logs

---

## Next Steps After Setup

Once OTPs are working:
1. ✅ Users can register and verify their accounts
2. ✅ Email and phone verification is required before dashboard access
3. ✅ System is production-ready for real users
4. Consider adding rate limiting for OTP requests
5. Monitor Twilio/SMTP usage and costs
