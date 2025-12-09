# OTP Delivery Setup Guide

## Overview
The app now has **real OTP delivery** for email and phone verification. Previously, OTPs were only logged to console. This guide explains the setup and how to enable SMS delivery.

## Email OTP Delivery ✅ (Already Working)

Email OTP is now sent via **Blink SDK's notification system**, which means:
- ✅ OTPs are automatically sent to user email addresses
- ✅ Beautiful HTML-formatted emails with the 6-digit code
- ✅ 10-minute expiration window
- ✅ Works immediately without additional setup

**How it works:**
1. User enters phone number and clicks "Send Verification Codes"
2. Email OTP is generated (e.g., `123456`)
3. `blink.notifications.email()` sends the email to user's inbox
4. User receives email with the code and enters it to verify

**No action needed** - Email delivery is fully functional!

---

## Phone SMS Delivery 📱 (Optional - Requires Twilio)

SMS OTP is handled by a Supabase Edge Function that calls your SMS provider.

### Current Status
- Edge Function deployed: `send-otp-sms` ✅
- SMS sending capability: **Not active** (requires credentials)

### To Enable SMS Delivery, Choose One:

#### Option A: Twilio (Recommended) 
Twilio is the easiest SMS provider to set up.

**Step 1: Get Twilio Account**
1. Go to https://www.twilio.com/console
2. Sign up for a free Twilio account (includes $15 free credits)
3. From the Console Dashboard, note:
   - **Account SID** (top right)
   - **Auth Token** (top right, click to reveal)
   - **Phone Number** (Twilio number assigned to you, e.g., +1234567890)

**Step 2: Add Secrets to Supabase**
1. Go to Supabase Dashboard → Project → Settings → Secrets
2. Add these 3 secrets:
   - Name: `TWILIO_ACCOUNT_SID`, Value: `your-account-sid`
   - Name: `TWILIO_AUTH_TOKEN`, Value: `your-auth-token`
   - Name: `TWILIO_PHONE_NUMBER`, Value: `+1234567890`

**Step 3: Deploy Edge Function**
The function is already deployed, but it will now use your Twilio credentials automatically.

**Step 4: Test**
1. Sign up as a donor/recipient
2. Enter your real phone number
3. Check your phone for the SMS with the OTP code

---

#### Option B: AWS SNS
If you prefer AWS:
1. Set up AWS SNS in your account
2. Create SNS topic for SMS
3. Modify `supabase/functions/send-otp-sms/index.ts` to use AWS SDK
4. Add AWS credentials to Supabase secrets

---

#### Option C: Firebase SMS Authentication
Firebase has built-in phone verification. You could integrate their solution instead of Twilio.

---

### Current Development Behavior (Without SMS Provider)

When SMS credentials are not configured:
- ✅ Email OTP still works normally
- ℹ️ Phone OTP logs to console and shows mock message
- ℹ️ Verification still succeeds (since OTP is logged to browser console)

**For Testing in Development:**
1. Sign up with real email (receives real OTP)
2. Enter any phone number (OTP logs to browser console)
3. Check browser console → Look for: `📱 [DEV MODE] Phone OTP for +1234567890: 123456`
4. Copy the code and paste it in the phone verification field

---

## Email OTP Implementation Details

**File:** `src/lib/verificationService.ts`

**Code:**
```typescript
async function sendEmailOTP(email: string, code: string): Promise<void> {
  const { blink } = await import('./blink');
  
  const result = await blink.notifications.email({
    to: email,
    subject: 'Your Email Verification Code',
    html: `...formatted HTML with ${code}...`,
    text: `Plain text fallback with ${code}`,
  });

  if (result.success) {
    console.log(`✅ Email OTP sent to ${email}`);
  } else {
    throw new Error('Email sending failed');
  }
}
```

**Flow:**
1. Generate 6-digit OTP
2. Store in memory with 10-minute expiry
3. Send via `blink.notifications.email()`
4. User receives in inbox
5. User enters code and clicks "Verify Email"
6. `verifyEmailCode()` checks if code matches and hasn't expired
7. Mark email as verified in database

---

## Phone SMS Implementation Details

**File:** `supabase/functions/send-otp-sms/index.ts`

**Flow:**
1. Generate 6-digit OTP
2. Store in memory with 10-minute expiry
3. POST to Supabase Edge Function with phone + code
4. Edge Function calls Twilio API (if credentials available)
5. User receives SMS
6. User enters code and clicks "Verify Phone"
7. `verifyPhoneCode()` checks if code matches and hasn't expired
8. Mark phone as verified in database

**Current Code Path:**
```
[Client sends phone + OTP code]
         ↓
supabase/functions/send-otp-sms/index.ts
         ↓
(If Twilio credentials available)
         ↓
Twilio API
         ↓
User receives SMS
```

---

## Troubleshooting

### "Email OTP not received"
- Check spam/junk folder
- Check that `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are set in `.env.local`
- Check browser console for errors
- Verify Blink SDK is properly initialized

### "Phone OTP not received"
- **If SMS provider not configured:** 
  - Check browser console for OTP code (logs to dev console)
  - Open browser DevTools → Console tab
  - Look for: `📱 [DEV MODE] Phone OTP for...`
  
- **If SMS provider configured (Twilio):**
  - Verify Twilio credentials are correct in Supabase Secrets
  - Check Twilio Console → Logs for failed attempts
  - Verify phone number format (should include country code, e.g., +1234567890)
  - Ensure Twilio account has credits

### "OTP expired"
- OTP expires after 10 minutes
- Click "Resend" button to get new code

### "Max attempts exceeded"
- Limited to 5 wrong attempts per OTP
- Click "Resend" to get new code

---

## Testing Checklist

- [ ] Email OTP sends and receives
- [ ] Email OTP code is valid when entered
- [ ] Phone OTP appears in dev console (without SMS provider)
- [ ] Phone OTP appears in SMS (with Twilio configured)
- [ ] OTP expires after 10 minutes
- [ ] Resend button works and resets timer
- [ ] Wrong OTP code shows error message
- [ ] Verification status saved to database
- [ ] Users can only access dashboard after both email and phone verified

---

## Database Verification Status

After successful verification, the `users` table is updated:
```sql
UPDATE users 
SET email_verified = 1, phone_verified = 1 
WHERE id = 'user-id'
```

Check verification status:
```sql
SELECT email_verified, phone_verified FROM users WHERE email = 'user@example.com';
```

---

## Security Notes

1. **OTP Storage:** Stored in memory with 10-minute expiry
2. **Max Attempts:** 5 failed attempts per OTP
3. **OTP Length:** 6 digits (secure enough for 10-minute window)
4. **Email Sending:** Via Blink SDK (secure, no credentials exposed)
5. **SMS Sending:** Via Supabase Edge Function (credentials never reach client)
6. **HTTPS Only:** All communications are encrypted

---

## Next Steps

1. **For Production Email:** Already working! No action needed.
2. **For Production SMS:** Set up Twilio account and add secrets to Supabase.
3. **Optional:** Implement SMS provider fallback (e.g., if Twilio fails, use AWS SNS).
4. **Optional:** Add rate limiting to prevent OTP spam.

---

## Support

If OTP delivery isn't working:
1. Check browser console for error messages
2. Verify `.env.local` has Supabase credentials
3. Check Supabase project is properly linked
4. For SMS, ensure Twilio credentials are added to Supabase Secrets
5. Open DevTools → Network tab to see API calls

