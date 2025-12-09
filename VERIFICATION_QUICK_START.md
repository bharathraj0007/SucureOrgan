# Email & Phone OTP Verification - Quick Start Guide

## What Changed?

The verification system has been fixed to properly:
1. **Block dashboard access** until email is verified
2. **Require phone OTP** for donors and recipients
3. **Show proper status messages** in browser console for debugging

## How It Works Now

### Registration Flow

```
User clicks "Create Account"
    ↓
Fills form & clicks "Create Account"
    ↓
Account created with role (donor/recipient/hospital/admin)
    ↓
Blink SDK sends verification email automatically
    ↓
User sees "Verify Your Email" screen
    ↓
User receives email with verification link (from Blink)
    ↓
User clicks link in email
    ↓
Blink SDK marks email as verified
    ↓
For ADMIN/HOSPITAL: Dashboard access granted
For DONOR/RECIPIENT: Phone OTP verification dialog appears
    ↓
User enters phone number
    ↓
OTP generated (shown in console for dev, sent via SMS in production)
    ↓
User enters OTP from email/console
    ↓
Phone verified
    ↓
Dashboard access granted
```

## Testing Instructions

### Step 1: Register as Donor/Recipient

1. Click "Get Started" button
2. Select "Sign Up" tab
3. Choose role: "Organ Donor" or "Organ Recipient"
4. Fill in details:
   - Full Name: (your name)
   - Email: (any email)
   - Password: (min 8 characters)
   - Phone: (10 digits or more)
5. Click "Create Account"

### Step 2: Verify Email (Required)

1. You'll see "Verify Your Email" screen
2. Check your email inbox (or spam folder)
3. Look for email from Blink with subject containing "verification"
4. Click the verification link in the email
5. Blink SDK will mark email as verified automatically
6. Wait a moment, then refresh the page or go back to app
7. Phone OTP dialog should appear

### Step 3: Get OTP Code (Development Mode)

**FOR DEVELOPMENT (no SMS setup):**

1. Open browser console: Press F12
2. Look for message: `📱 🔐 OTP Code: 123456` (random 6 digits)
3. Copy the OTP code
4. Paste into the 6-digit input boxes in the phone verification dialog

**FOR PRODUCTION (requires Twilio setup):**

1. User receives SMS with OTP code on their phone
2. User enters code into dialog

### Step 4: Complete Verification

1. You'll see 3 steps:
   - Step 1: Phone Input (already filled)
   - Step 2: Email Verification (enter code from email)
   - Step 3: Phone OTP (enter code from SMS/console)
2. Complete each step
3. After step 3, you'll have dashboard access

## Browser Console Output (Debugging)

Watch the console (F12) for messages like:

```
✅ Email OTP generated for: user@email.com
📱 🔐 OTP Code: 123456
✅ Email verified for: user@email.com
✅ Phone verified for: +1234567890
✅ User fully verified - showing dashboard
```

## Common Issues & Fixes

### "Email not verified"
- **Problem**: Email not received or not clicked
- **Fix**: Check spam folder, click verification link in email, wait 5-10 seconds before refreshing

### "OTP not appearing in console"
- **Problem**: OTP code not shown
- **Fix**: Open browser console (F12) before entering phone number, look for `📱 🔐 OTP Code:` message

### "Invalid OTP"
- **Problem**: Wrong code entered
- **Fix**: Check console again, copy code again, verify it's exactly 6 digits

### "Max attempts exceeded"
- **Problem**: Tried too many wrong OTPs
- **Fix**: Click "Resend" button to get new OTP code

### "Access Denied to Dashboard"
- **Problem**: One verification step was skipped
- **Fix**: Go through entire 3-step process: phone input → email verification → phone OTP

## Admin/Hospital Registration

Admins and hospital users **only need email verification** (no phone OTP):

1. Register and create account
2. Verify email (click link)
3. Dashboard access granted
4. For admin: Enter passcode (123456789012)

## Email Configuration (Optional for Production)

To send custom verification emails, configure SMTP in Supabase:

1. Go to Supabase Dashboard → Settings → Secrets
2. Add one of:

**Gmail:**
```
SMTP_SERVICE = "gmail"
GMAIL_USER = your_email@gmail.com
GMAIL_PASSWORD = your_app_password
```

**Custom SMTP:**
```
SMTP_HOST = mail.example.com
SMTP_PORT = 587
SMTP_USER = user@example.com
SMTP_PASSWORD = password
```

## SMS Configuration (Optional for Production)

To send SMS OTPs instead of console logging:

1. Sign up for Twilio at https://www.twilio.com
2. Get credentials: Account SID, Auth Token, Phone Number
3. Go to Supabase Dashboard → Settings → Secrets
4. Add:
```
TWILIO_ACCOUNT_SID = your_sid
TWILIO_AUTH_TOKEN = your_token
TWILIO_PHONE_NUMBER = +1234567890
```

## Testing All Roles

### Test as Donor
- Register with role: "Organ Donor"
- Verify email + phone OTP required
- See donor dashboard

### Test as Recipient  
- Register with role: "Organ Recipient"
- Verify email + phone OTP required
- See recipient dashboard

### Test as Hospital
- Register with role: "Hospital"
- Verify email only (no phone required)
- See hospital dashboard

### Test as Admin
- Register with role: "Administrator"
- Enter passkey: `123456789012`
- Verify email only
- See admin dashboard

## Verification Database Fields

Tracked in `users` table:

| Field | Value | Meaning |
|-------|-------|---------|
| `email_verified` | 0 | Email not verified (set by Blink SDK) |
| `email_verified` | 1 | Email verified (set by Blink SDK) |
| `phone_verified` | 0 | Phone not verified (set by app) |
| `phone_verified` | 1 | Phone verified (set by app) |

## Flow Summary for Developers

1. **Sign Up** → `AuthDialog.tsx` calls `blink.auth.signUp()`
2. **Email Verification** → Blink SDK sends email, app checks `emailVerified` flag
3. **Phone OTP (Donors/Recipients)** → `PhoneEmailVerificationDialog.tsx` generates OTP
4. **Dashboard Access** → `App.tsx` checks both flags before rendering dashboard

## Troubleshooting Console

Enable verbose logging by opening browser console and running:

```javascript
// Check current user
const user = await blink.auth.me();
console.log('Current user:', user);

// Check user in database
const users = await blink.db.users.list({ where: { email: user.email } });
console.log('User in database:', users[0]);

// Check verification status
console.log('Email verified:', users[0].email_verified);
console.log('Phone verified:', users[0].phone_verified);
```
