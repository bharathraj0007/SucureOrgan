# Email OTP Verification System - User Guide

## Overview

The system now includes an **Email OTP (One-Time Password) verification** feature that allows users to verify their email address and get approved automatically upon successful verification.

## How It Works

### 1. User Registration Flow

When a new user signs up:
1. User enters their details (name, email, password, role, etc.)
2. Account is created in the system
3. **Email OTP verification dialog opens automatically**
4. A 6-digit OTP code is sent to the user's email address

### 2. OTP Verification Process

#### Step 1: Receive OTP via Email
- User receives an email with a 6-digit verification code
- Email is formatted professionally with the OTP prominently displayed
- Code expires in 10 minutes
- User has 5 attempts to enter the correct code

#### Step 2: Enter OTP in Web App
- EmailOTPVerificationDialog displays 6 input boxes for the OTP
- User enters the 6-digit code received in their email
- Real-time feedback shows how many digits remain

#### Step 3: Automatic Approval
- Once the user enters the correct OTP, the system:
  - Verifies the code matches what was sent
  - Updates `emailVerified` field to `1` in the database
  - **Marks the user as approved** (emailVerified = 1 means approved)
  - Closes the verification dialog
  - Shows success message
  - Allows user to sign in

## Technical Implementation

### Components Created

1. **EmailOTPVerificationDialog.tsx**
   - Main dialog component for OTP verification
   - Uses shadcn's InputOTP component for 6-digit input
   - Handles OTP sending, verification, and approval
   - Includes resend functionality with 60-second cooldown

### Services Used

1. **verificationService.ts**
   - `sendEmailVerificationCode(email)` - Generates and sends OTP via Supabase Edge Function
   - `verifyEmailCode(email, code)` - Verifies the entered OTP
   - `markEmailVerified(userId, email)` - Updates database to mark email as verified

2. **Supabase Edge Function: send-verification-email**
   - Located in: `supabase/functions/send-verification-email/index.ts`
   - Sends emails using Nodemailer via SMTP
   - Supports Gmail, SendGrid, and custom SMTP servers

### Database Schema

The `users` table includes:
```sql
CREATE TABLE users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  email_verified INTEGER DEFAULT 0, -- 0 = not verified, 1 = verified/approved
  ...
);
```

**Key Point**: `emailVerified = 1` means the user is both:
- Email verified ✓
- Approved to access the system ✓

## Configuration

### Email Service Setup

The system uses Supabase Edge Functions to send emails. You need to configure SMTP credentials:

#### Option 1: Gmail (Recommended for Testing)
```bash
# In Supabase Dashboard > Edge Functions > Secrets
SMTP_SERVICE=gmail
GMAIL_USER=your-email@gmail.com
GMAIL_PASSWORD=your-app-password  # Generate from Google Account Settings
SMTP_FROM_EMAIL=your-email@gmail.com
```

#### Option 2: SendGrid
```bash
SENDGRID_API_KEY=your-sendgrid-api-key
SMTP_FROM_EMAIL=verified-sender@yourdomain.com
```

#### Option 3: Custom SMTP
```bash
SMTP_HOST=smtp.yourdomain.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your-smtp-username
SMTP_PASSWORD=your-smtp-password
SMTP_FROM_EMAIL=noreply@yourdomain.com
```

## User Experience Flow

### New User Registration
```
1. User fills signup form → clicks "Create Account"
2. Account created → Auth dialog closes
3. EmailOTPVerificationDialog opens automatically
4. Email with 6-digit OTP sent to user's inbox
5. User checks email → finds OTP code (e.g., 123456)
6. User enters OTP in the 6 input boxes
7. System verifies OTP → approves user
8. Success message shown → user can now sign in
```

### Visual Feedback

The dialog includes:
- ✅ **Green card** explaining what happens after verification
- 💡 **Yellow card** with helpful tips (check spam, expiry time, attempt limit)
- **Resend button** with cooldown timer (60 seconds)
- **Real-time validation** showing digits remaining
- **Auto-focus** on OTP input for better UX

## Security Features

1. **OTP Expiration**: Codes expire after 10 minutes
2. **Attempt Limiting**: Maximum 5 attempts per OTP
3. **Rate Limiting**: 60-second cooldown between resend requests
4. **Server-side Verification**: OTP verification happens server-side
5. **Secure Storage**: OTP codes stored temporarily with hash

## Testing the System

### Test Flow
1. Sign up with a valid email address you can access
2. Wait for the OTP verification dialog to open
3. Check your email inbox (and spam folder)
4. Copy the 6-digit code from the email
5. Enter it in the web app
6. Verify that success message appears
7. Sign in with your credentials

### Development Mode
In development, if the Supabase Edge Function is not deployed:
- OTP codes are logged to browser console
- System still works for testing
- Look for: `📱 🔐 OTP Code: 123456` in console

## Error Handling

The system handles various error scenarios:

| Error | User Message | Action |
|-------|--------------|--------|
| Invalid OTP | "The verification code is incorrect or has expired" | Allow retry |
| Expired OTP | "The verification code is incorrect or has expired" | Allow resend |
| Max Attempts | "The verification code is incorrect or has expired" | Require resend |
| Email Service Down | "Failed to send verification code" | Show error, allow retry |
| Network Error | "Failed to verify code" | Show error, allow retry |

## Integration with Existing Auth

The EmailOTPVerificationDialog is designed to work alongside the existing AuthDialog:

1. **Signup**: User creates account → OTP dialog opens
2. **Verification**: User verifies email → gets approved
3. **Return to Auth**: OTP dialog closes → Auth dialog reopens for signin
4. **Signin**: User can now sign in with verified/approved account

## Future Enhancements

Potential improvements:
- Add phone OTP verification alongside email OTP
- Support multiple verification methods (SMS, email, authenticator app)
- Add admin override for manual approval
- Implement rate limiting per IP address
- Add email templates with custom branding
- Support localization for international users

## API Reference

### EmailOTPVerificationDialog Props

```typescript
interface EmailOTPVerificationDialogProps {
  open: boolean;                    // Controls dialog visibility
  onOpenChange: (open: boolean) => void;  // Callback when dialog closes
  userId: string;                   // User ID for database update
  userEmail: string;                // Email to send OTP to
  onSuccess: () => void;            // Callback after successful verification
}
```

### Usage Example

```typescript
<EmailOTPVerificationDialog
  open={otpDialogOpen}
  onOpenChange={setOtpDialogOpen}
  userId={currentUserId}
  userEmail="user@example.com"
  onSuccess={() => {
    toast({ title: 'Verified!', description: 'You can now sign in.' });
    setOtpDialogOpen(false);
    // Redirect to signin or dashboard
  }}
/>
```

## Troubleshooting

### OTP Email Not Received
1. Check spam/junk folder
2. Verify email address is correct
3. Check Supabase Edge Function logs
4. Verify SMTP credentials are configured
5. Try resending the OTP

### OTP Verification Fails
1. Ensure code is entered within 10 minutes
2. Check for typos in the 6-digit code
3. Verify you haven't exceeded 5 attempts
4. Try requesting a new OTP

### Email Service Configuration Issues
1. Check Supabase Edge Function is deployed
2. Verify SMTP secrets are set in Supabase Dashboard
3. Check Edge Function logs for errors
4. Test SMTP credentials separately
5. Ensure "from" email is verified (if using SendGrid)

## Summary

The email OTP verification system provides a secure, user-friendly way to verify email addresses and automatically approve users. When a user successfully enters the correct OTP from their email:

✅ Email is verified
✅ User is approved (emailVerified = 1)
✅ User can access the system

This ensures only users with valid email addresses can access the system while providing a smooth onboarding experience.
