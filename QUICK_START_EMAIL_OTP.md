# Email OTP Verification - Quick Start Guide

## 🚀 Quick Overview

**What it does**: Users verify their email with a 6-digit code → Get approved automatically

**When it happens**: Right after user signs up

**Result**: User approved and ready to access the system

---

## 📱 User Experience (Step by Step)

### Step 1: User Signs Up
```
┌──────────────────────────────────┐
│    Create Account Form           │
├──────────────────────────────────┤
│ Name:     John Doe               │
│ Email:    john@example.com       │
│ Password: ••••••••               │
│ Role:     Donor ▼                │
│ Phone:    +1234567890           │
│                                  │
│  [ Create Account ]              │
└──────────────────────────────────┘
          ↓ User clicks button
```

### Step 2: OTP Dialog Opens
```
┌──────────────────────────────────┐
│  ✉️ Verify Your Email Address    │
├──────────────────────────────────┤
│ Enter the 6-digit code sent to   │
│ john@example.com                 │
│                                  │
│    ┌───┬───┬───┬───┬───┬───┐   │
│    │ 1 │ 2 │ 3 │ 4 │ 5 │ 6 │   │
│    └───┴───┴───┴───┴───┴───┘   │
│                                  │
│ ✅ After verification you'll be  │
│    approved automatically        │
│                                  │
│ [ Verify & Approve ] [Resend]   │
└──────────────────────────────────┘
          ↓ OTP sent to email
```

### Step 3: Email Arrives
```
┌──────────────────────────────────┐
│  📧 Email Inbox                  │
├──────────────────────────────────┤
│ From: noreply@organsystem.com   │
│ Subject: Your Verification Code  │
│                                  │
│ ┌────────────────────────────┐  │
│ │  Verification Code         │  │
│ │                            │  │
│ │       1 2 3 4 5 6          │  │
│ │                            │  │
│ │  Expires in 10 minutes     │  │
│ └────────────────────────────┘  │
└──────────────────────────────────┘
          ↓ User copies code
```

### Step 4: User Enters Code
```
┌──────────────────────────────────┐
│  ✉️ Verify Your Email Address    │
├──────────────────────────────────┤
│ Enter the 6-digit code sent to   │
│ john@example.com                 │
│                                  │
│    ┌───┬───┬───┬───┬───┬───┐   │
│    │ 1 │ 2 │ 3 │ 4 │ 5 │ 6 │ ✓  │
│    └───┴───┴───┴───┴───┴───┘   │
│                                  │
│ [ Verify & Approve ] [Resend]   │
└──────────────────────────────────┘
          ↓ Clicks Verify
```

### Step 5: Success!
```
┌──────────────────────────────────┐
│  ✅ Verification Complete!       │
├──────────────────────────────────┤
│ Your email has been verified.    │
│ You can now sign in.             │
│                                  │
│          [ OK ]                  │
└──────────────────────────────────┘
          ↓
┌──────────────────────────────────┐
│    Sign In                       │
├──────────────────────────────────┤
│ Email:    john@example.com       │
│ Password: ••••••••               │
│                                  │
│  [ Sign In ]                     │
└──────────────────────────────────┘
```

---

## 🔧 Setup (One-Time Configuration)

### Prerequisites
- Supabase project connected
- Edge Function deployed: `send-verification-email`

### Configure Email Service

#### Option 1: Gmail (Recommended for Testing)

1. **Get Gmail App Password**:
   - Go to: https://myaccount.google.com/security
   - Enable 2-Step Verification
   - Go to: https://myaccount.google.com/apppasswords
   - Select "Mail" and "Other (Custom name)"
   - Copy the 16-character password

2. **Add to Supabase Secrets**:
   - Go to Supabase Dashboard
   - Project Settings → Edge Functions → Secrets
   - Add these secrets:
   ```
   SMTP_SERVICE = gmail
   GMAIL_USER = your-email@gmail.com
   GMAIL_PASSWORD = xxxx-xxxx-xxxx-xxxx (16-char app password)
   SMTP_FROM_EMAIL = your-email@gmail.com
   ```

3. **Deploy Edge Function**:
   ```bash
   cd supabase/functions
   supabase functions deploy send-verification-email
   ```

#### Option 2: SendGrid (Recommended for Production)

1. **Get SendGrid API Key**:
   - Sign up at: https://sendgrid.com
   - Go to: Settings → API Keys → Create API Key
   - Copy the API key

2. **Add to Supabase Secrets**:
   ```
   SENDGRID_API_KEY = SG.xxxxxx
   SMTP_FROM_EMAIL = verified-sender@yourdomain.com
   ```

3. **Verify Sender**:
   - Go to SendGrid Dashboard
   - Settings → Sender Authentication
   - Verify your email or domain

---

## 📋 Testing

### Test the Complete Flow

1. **Sign Up**:
   ```
   Name: Test User
   Email: your-real-email@gmail.com  ← Use your actual email!
   Password: TestPass123!
   Role: Donor
   Phone: +1234567890
   ```

2. **Wait for Dialog**: EmailOTPVerificationDialog should open automatically

3. **Check Email**: Look for email in inbox (check spam folder too)

4. **Enter OTP**: Type the 6-digit code from email

5. **Verify Success**: Should see "Verification Complete!" message

6. **Sign In**: Use same email/password to sign in

7. **Access Dashboard**: Should reach dashboard successfully

### Verify in Database

Check user is approved:
```sql
SELECT email, email_verified, created_at 
FROM users 
WHERE email = 'your-real-email@gmail.com';
```

Expected: `email_verified = 1` ✅

---

## 💡 Tips for Users

### What to Tell Your Users

**During Signup**:
> "After creating your account, you'll receive a verification code via email. Please check your inbox (and spam folder) for the code."

**In OTP Dialog**:
> "We've sent a 6-digit code to your email. Enter it here to verify your account and gain access."

**If Code Not Received**:
> "1. Check your spam/junk folder
> 2. Wait a minute (email might be delayed)
> 3. Click 'Resend' to get a new code"

**If Code Expired**:
> "Codes expire after 10 minutes. Click 'Resend' to get a new code."

---

## 🎯 Key Features

### For Users
- ✅ Simple 6-digit code entry
- ✅ Clear visual feedback
- ✅ Helpful tips and instructions
- ✅ Easy resend if needed
- ✅ Works on mobile and desktop

### For Admins
- ✅ Automatic user approval
- ✅ No manual verification needed
- ✅ Prevents fake emails
- ✅ Audit trail in database
- ✅ Configurable SMTP settings

### Security
- ✅ OTP expires in 10 minutes
- ✅ Maximum 5 attempts per OTP
- ✅ Rate limiting on resend
- ✅ Server-side validation
- ✅ Secure email delivery

---

## 🐛 Troubleshooting

### Email Not Received

**Check these in order**:

1. ✅ Spam/junk folder
2. ✅ Email address spelling
3. ✅ SMTP secrets configured in Supabase
4. ✅ Edge Function deployed
5. ✅ Supabase Edge Function logs

**How to Check Logs**:
```bash
supabase functions logs send-verification-email --follow
```

Or in Supabase Dashboard:
- Edge Functions → send-verification-email → Logs

### Invalid Code Error

**Possible causes**:
- ❌ Typo in code
- ❌ Code expired (>10 minutes old)
- ❌ Too many attempts (>5)
- ❌ Wrong email

**Solution**: Click "Resend" to get a new code

### Still Shows Not Approved

**Check**:
```sql
SELECT id, email, email_verified, created_at 
FROM users 
WHERE email = 'user@example.com';
```

If `email_verified = 0`:
- ❌ Verification not completed
- Solution: Complete OTP verification

If `email_verified = 1` but still not working:
- ❌ Check role assignment
- ❌ Check sign-in credentials
- ❌ Clear browser cache and cookies

---

## 📊 What Gets Stored

### Database Record After Verification

```json
{
  "id": "uuid-here",
  "email": "john@example.com",
  "email_verified": 1,        ← APPROVED!
  "phone": "+1234567890",
  "phone_verified": 0,
  "role": "donor",
  "display_name": "John Doe",
  "created_at": "2024-01-15T10:30:00Z",
  "updated_at": "2024-01-15T10:30:00Z"
}
```

**Key Field**: `email_verified = 1` means user is **verified AND approved**

---

## 🎨 Component Usage

### Basic Usage

```typescript
import { EmailOTPVerificationDialog } from '@/components/EmailOTPVerificationDialog';

function MyComponent() {
  const [otpOpen, setOtpOpen] = useState(false);
  
  return (
    <EmailOTPVerificationDialog
      open={otpOpen}
      onOpenChange={setOtpOpen}
      userId="user-id-here"
      userEmail="user@example.com"
      onSuccess={() => {
        toast({ title: 'Verified!', description: 'You can now sign in.' });
        setOtpOpen(false);
        navigateToSignin();
      }}
    />
  );
}
```

### With Auth Flow

```typescript
// After successful signup
if (userCreated) {
  setCurrentUserId(user.id);
  setAuthDialogOpen(false);
  setOtpDialogOpen(true);  // Opens OTP verification
}
```

---

## ✅ Success Criteria

Your implementation is working correctly when:

1. ✅ User signs up successfully
2. ✅ EmailOTPVerificationDialog opens automatically
3. ✅ Email with OTP arrives (check inbox/spam)
4. ✅ User enters correct OTP → Success message
5. ✅ Database shows `email_verified = 1`
6. ✅ User can sign in
7. ✅ User accesses dashboard

---

## 📞 Support

### Quick Reference Links

- **Full Documentation**: `EMAIL_OTP_VERIFICATION_GUIDE.md`
- **Integration Guide**: `HOW_TO_INTEGRATE_EMAIL_OTP.md`
- **Implementation Summary**: `EMAIL_OTP_IMPLEMENTATION_SUMMARY.md`

### Common Commands

**Deploy Edge Function**:
```bash
supabase functions deploy send-verification-email
```

**View Logs**:
```bash
supabase functions logs send-verification-email
```

**Test Email Service**:
```bash
curl -X POST https://your-project.supabase.co/functions/v1/send-verification-email \
  -H "Authorization: Bearer YOUR_ANON_KEY" \
  -H "Content-Type: application/json" \
  -d '{"to":"test@example.com","subject":"Test","html":"<p>Test</p>"}'
```

---

## 🎉 You're Ready!

The email OTP verification system is fully implemented and ready to use. Users can now:

1. Sign up with their email
2. Receive OTP via email
3. Enter OTP in web app
4. Get approved automatically
5. Sign in and access the system

**Next Step**: Configure SMTP secrets in Supabase and test the complete flow!
