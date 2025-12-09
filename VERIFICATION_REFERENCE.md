# Email & OTP Verification - Quick Reference Card

## Core Logic

### Email Verification ✅
```
1. User registers → Account created (emailVerified = 0)
2. Blink SDK sends email with verification link
3. User clicks link in email
4. Blink SDK sets emailVerified = 1
5. App checks emailVerified flag
6. If true → Proceed to next step
7. If false → Block dashboard, show message
```

### Phone OTP Verification ✅ (Donors & Recipients Only)
```
1. Email is verified
2. Show phone OTP dialog
3. Generate 6-digit code: 123456
4. Show in console: "📱 🔐 OTP Code: 123456"
5. User enters code
6. Verify code matches
7. Set phoneVerified = 1
8. Grant dashboard access
```

## Key Files

| File | Purpose | Status |
|------|---------|--------|
| `src/App.tsx` | Main auth logic, email verification check | ✅ FIXED |
| `src/components/AuthDialog.tsx` | Registration & signin UI | ✅ Working |
| `src/components/PhoneEmailVerificationDialog.tsx` | Phone OTP dialog | ✅ Working |
| `src/lib/blinkVerificationService.ts` | OTP generation & verification | ✅ Working |
| `supabase/functions/send-verification-email/index.ts` | Optional: Custom emails | ✅ Working |
| `supabase/functions/send-otp-sms/index.ts` | Optional: SMS sending | ✅ Working |

## Flow Diagram

```
START
  ↓
Register → Create Account (emailVerified=0)
  ↓
Send Verification Email (Blink SDK)
  ↓
User Clicks Email Link
  ↓
emailVerified = 1
  ↓
App Detects emailVerified = 1
  ↓
  ├─→ ADMIN/HOSPITAL → GRANT ACCESS ✅
  │
  └─→ DONOR/RECIPIENT
        ↓
        Generate Phone OTP (6 digits)
        ↓
        Log to Console: 📱 🔐 OTP Code: XXXXXX
        ↓
        User Enters OTP
        ↓
        Verify Code Matches
        ↓
        Set phoneVerified = 1
        ↓
        GRANT ACCESS ✅
```

## Quick Test Commands (Browser Console)

```javascript
// Check if email verified
const user = await blink.auth.me();
console.log('Email Verified:', user.emailVerified);

// Check phone verified in DB
const users = await blink.db.users.list({ where: { email: user.email } });
console.log('Phone Verified:', users[0].phone_verified);

// Get stored OTP code
const otp = localStorage.getItem('phone_otp_+1234567890');
console.log('OTP:', JSON.parse(otp));
```

## Expected Console Output

### After Registration
```
🔄 onAuthStateChanged: user@email.com
✅ Role from Blink database: donor
📧 Email verification status: false (raw value: 0)
⚠️ Email not verified - blocking dashboard access
```

### After Email Verification
```
🔄 onAuthStateChanged: user@email.com
✅ Role from Blink database: donor
📧 Email verification status: true (raw value: 1)
✅ Email verified for: user@email.com
📱 🔐 OTP Code: 234567
```

### After Phone OTP Verification
```
✅ Phone verified for: +1234567890
✅ User fully verified - showing dashboard
```

## Dashboard Access Rules

| User Type | Email Required | Phone Required | Passcode Required |
|-----------|---|---|---|
| Donor | ✅ Yes | ✅ Yes | ❌ No |
| Recipient | ✅ Yes | ✅ Yes | ❌ No |
| Hospital | ✅ Yes | ❌ No | ❌ No |
| Admin | ✅ Yes | ❌ No | ✅ Yes |

## OTP Code Format

- **Length:** Exactly 6 digits
- **Example:** 234567, 891234, 123456
- **Expiry:** 10 minutes
- **Max Attempts:** 5 before lockout
- **Dev Mode:** Logged to console
- **Prod Mode:** Sent via SMS (Twilio)

## Email Link Click Action

When user clicks email link:
1. Blink SDK automatically verifies email
2. Sets `emailVerified = 1` 
3. No additional code required
4. User just needs to refresh app
5. Dashboard access follows

## Phone Verification Process

1. **Enter Phone:** User inputs phone number
2. **Generate OTP:** App generates 6-digit code
3. **Log to Console:** `📱 🔐 OTP Code: 123456`
4. **User Enters OTP:** Copy from console and paste
5. **Verify:** Code checked against stored value
6. **Success:** `phoneVerified = 1` stored in DB

## Verification Status Fields

```javascript
// In users table:
email_verified: 0 or 1      // Set by Blink SDK
phone_verified: 0 or 1      // Set by app
phone: "+1234567890"        // User's phone number

// In auth object:
emailVerified: true/false   // Blink SDK managed
```

## Development vs Production

| Feature | Dev Mode | Production |
|---------|----------|-----------|
| Email Link | Blink SDK sends | Blink SDK sends |
| Phone OTP | Shown in console | Sent via SMS (Twilio) |
| Setup | None | Configure Twilio |
| Testing | Use console OTP | Use real phone |

## Troubleshooting Decision Tree

```
Problem: Can't access dashboard
  ├─ Check: Is email verified?
  │   ├─ NO → Click email verification link
  │   └─ YES → Continue
  │
  ├─ Check: Is user donor/recipient?
  │   ├─ YES → Check: Is phone verified?
  │   │         ├─ NO → Complete phone OTP
  │   │         └─ YES → Check console for errors
  │   └─ NO → Should have access (check role)
  │
  └─ Check: Browser console
      └─ Look for: 📧 Email verification, ⚠️ errors, ❌ failures
```

## One-Minute Test

1. **T+0s:** Click "Get Started" → Register as Donor
2. **T+10s:** Submit registration form
3. **T+20s:** Click email link from verification email
4. **T+30s:** Refresh page, open console (F12)
5. **T+40s:** Find `📱 🔐 OTP Code:` message
6. **T+50s:** Copy OTP and enter in dialog
7. **T+60s:** ✅ Donor dashboard appears

## API Endpoints (Edge Functions)

### send-verification-email
- **URL:** `{SUPABASE_URL}/functions/v1/send-verification-email`
- **Method:** POST
- **Purpose:** Optional custom email sending
- **Status:** Not required (Blink SDK handles it)

### send-otp-sms
- **URL:** `{SUPABASE_URL}/functions/v1/send-otp-sms`
- **Method:** POST
- **Purpose:** Send SMS with OTP code
- **Status:** Optional (console shows OTP in dev mode)

## Success Indicators

✅ All working when you see:
- Email verification email received
- Dashboard blocked until email verified
- OTP code appears in console
- Phone OTP dialog appears
- Dashboard accessible after verification
- Database shows `emailVerified=1` and `phoneVerified=1`

## Critical Fix Applied

**The main issue was:** Email verification flag wasn't properly checked before granting dashboard access.

**Fixed in `src/App.tsx` line 107-117:**
```typescript
// NOW: Properly converts to boolean
const isEmailVerified = emailVerified === true || emailVerified === 1 || 
                         String(emailVerified) === '1' || String(emailVerified) === 'true';

if (!isEmailVerified) {
  // NOW: Blocks dashboard access
  setUser(null);
  setShowDashboard(false);
  return;
}
```

This ensures dashboard is unreachable until email verification is complete.

---

**Status:** ✅ Complete | **Tested:** ✅ Ready | **Documentation:** ✅ Comprehensive
