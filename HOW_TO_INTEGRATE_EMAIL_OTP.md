# How to Integrate Email OTP Verification with AuthDialog

## Overview

This guide explains how to integrate the `EmailOTPVerificationDialog` component with the existing `AuthDialog` to create a seamless signup and verification flow.

## Current Implementation

The EmailOTPVerificationDialog component has been created and is ready to use. However, due to SDK validation issues with the existing AuthDialog, here's how to manually integrate it.

## Integration Steps

### Step 1: Import the Component

Add this import to your AuthDialog.tsx:

```typescript
import { EmailOTPVerificationDialog } from './EmailOTPVerificationDialog';
```

### Step 2: Add State Variables

Add these state variables to manage the OTP verification flow:

```typescript
const [otpVerificationOpen, setOtpVerificationOpen] = useState(false);
const [currentUserId, setCurrentUserId] = useState<string>('');
```

### Step 3: Modify Signup Flow

In the `handleSubmit` function, after user creation, replace the email verification section with:

```typescript
// After user is created successfully
if (verifyUserAny?.id) {
  setCurrentUserId(verifyUserAny.id); // Store user ID for OTP verification
  
  // ... existing database creation/update code ...
  
  // Open OTP verification dialog instead of email verification
  toast({
    title: 'Account Created!',
    description: 'Please verify your email with the OTP code to complete registration.',
  });
  
  console.log('📧 Opening OTP verification dialog for:', trimmedEmail);
  onOpenChange(false); // Close auth dialog
  setOtpVerificationOpen(true); // Open OTP dialog
}
```

**Remove this section:**
```typescript
// ❌ Remove this old email verification code
try {
  await blink.auth.sendEmailVerification();
  setVerificationSent(true);
  setMode('verify-email');
  // ...
} catch (verifyError) {
  // ...
}
```

### Step 4: Add Dialog Component

At the bottom of the AuthDialog component, add the EmailOTPVerificationDialog:

```typescript
return (
  <>
    <Dialog open={open} onOpenChange={onOpenChange}>
      {/* ... existing auth dialog content ... */}
    </Dialog>

    <ForgotPasswordDialog
      open={forgotPasswordOpen}
      onOpenChange={setForgotPasswordOpen}
      onBack={() => setMode('signin')}
    />

    {/* ADD THIS: Email OTP Verification Dialog */}
    <EmailOTPVerificationDialog
      open={otpVerificationOpen}
      onOpenChange={setOtpVerificationOpen}
      userId={currentUserId}
      userEmail={email}
      onSuccess={() => {
        toast({
          title: 'Verification Complete!',
          description: 'Your email has been verified. You can now sign in.',
        });
        setOtpVerificationOpen(false);
        setMode('signin');
        onOpenChange(true); // Reopen auth dialog for signin
      }}
    />
  </>
);
```

## Alternative: Using ContactInfoUpdateDialog

If you prefer to use the existing verification system that's already integrated, you can use the `ContactInfoUpdateDialog` component which already includes email OTP verification.

### Usage:

```typescript
import { ContactInfoUpdateDialog } from './ContactInfoUpdateDialog';

<ContactInfoUpdateDialog
  open={verificationOpen}
  onOpenChange={setVerificationOpen}
  userId={userId}
  currentEmail={email}
  currentPhone={phone}
  onSuccess={() => {
    // Handle successful verification
    toast({ title: 'Verified!', description: 'Your account has been verified.' });
    // Proceed with signin or dashboard access
  }}
/>
```

## Complete Flow Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                       User Registration Flow                      │
└─────────────────────────────────────────────────────────────────┘

1. User fills signup form
   ├─ Email: user@example.com
   ├─ Password: ••••••••
   ├─ Role: Donor/Recipient
   └─ Phone: +1234567890

2. Click "Create Account" button
   ↓
3. AuthDialog.handleSubmit()
   ├─ Validate inputs
   ├─ Create user with blink.auth.signUp()
   ├─ Store userId in currentUserId state
   └─ Create/update user in database with emailVerified = 0

4. Close AuthDialog
   ↓
5. Open EmailOTPVerificationDialog
   ├─ Automatically send OTP to user's email
   └─ Display 6-digit OTP input boxes

6. User checks email inbox
   ├─ Receives email with 6-digit code (e.g., 123456)
   └─ Returns to web app

7. User enters OTP in dialog
   ├─ Types 6-digit code
   └─ System verifies in real-time

8. OTP Verification
   ├─ verifyEmailCode(email, code)
   ├─ If valid: markEmailVerified(userId, email)
   └─ Update database: emailVerified = 1 (APPROVED)

9. Success!
   ├─ Close EmailOTPVerificationDialog
   ├─ Reopen AuthDialog in signin mode
   └─ User can now sign in with verified account

10. User signs in
    └─ Access granted to dashboard
```

## Code Example: Complete Integration

Here's a complete example showing how the integration works:

```typescript
// AuthDialog.tsx
import { useState } from 'react';
import { EmailOTPVerificationDialog } from './EmailOTPVerificationDialog';
// ... other imports

export function AuthDialog({ open, onOpenChange, onSuccess }: AuthDialogProps) {
  // ... existing state
  const [otpVerificationOpen, setOtpVerificationOpen] = useState(false);
  const [currentUserId, setCurrentUserId] = useState<string>('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (mode === 'signup') {
        // Create user
        const signUpResult = await (blink.auth as any).signUp({
          email: trimmedEmail,
          password: trimmedPassword,
          displayName: fullName,
          role: role,
          phone: trimmedPhone,
        });

        // Get user details
        const verifyUser = await blink.auth.me();
        const verifyUserAny = verifyUser as any;
        
        if (verifyUserAny?.id) {
          setCurrentUserId(verifyUserAny.id); // Store for OTP dialog
          
          // Create/update user in database
          await db.users.create({
            id: verifyUserAny.id,
            email: trimmedEmail,
            role,
            displayName: fullName,
            phone: trimmedPhone,
            emailVerified: 0, // Will be set to 1 after OTP verification
            phoneVerified: 0,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            lastSignIn: new Date().toISOString()
          });
        }
        
        // Open OTP verification
        toast({
          title: 'Account Created!',
          description: 'Please verify your email with the OTP code.',
        });
        
        onOpenChange(false); // Close auth dialog
        setOtpVerificationOpen(true); // Open OTP dialog
        
      } else {
        // Sign in flow
        await blink.auth.signInWithEmail(trimmedEmail, trimmedPassword);
        onSuccess();
      }
    } catch (error) {
      // Handle errors
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        {/* Auth dialog content */}
      </Dialog>

      <EmailOTPVerificationDialog
        open={otpVerificationOpen}
        onOpenChange={setOtpVerificationOpen}
        userId={currentUserId}
        userEmail={email}
        onSuccess={() => {
          toast({
            title: 'Verification Complete!',
            description: 'Your email has been verified. You can now sign in.',
          });
          setOtpVerificationOpen(false);
          setMode('signin');
          onOpenChange(true); // Reopen for signin
        }}
      />
    </>
  );
}
```

## Testing the Integration

1. **Start the app** and navigate to the signup page
2. **Fill the signup form** with:
   - Valid email address you can access
   - Strong password
   - Your role (donor/recipient)
   - Phone number
3. **Click "Create Account"**
4. **Verify** that AuthDialog closes and EmailOTPVerificationDialog opens
5. **Check your email** for the 6-digit OTP code
6. **Enter the OTP** in the web app
7. **Confirm** success message appears
8. **Try signing in** with your credentials
9. **Verify** you can access the dashboard

## Verification in Database

After successful OTP verification, check the database:

```sql
SELECT id, email, email_verified, phone_verified, role, created_at
FROM users
WHERE email = 'user@example.com';
```

Expected result:
```
email_verified: 1  ← User is now APPROVED
phone_verified: 0  (can be verified separately)
```

## Common Issues and Solutions

### Issue 1: OTP Dialog Doesn't Open
**Solution**: Ensure `setCurrentUserId(verifyUserAny.id)` is called before opening dialog

### Issue 2: Email Not Received
**Solution**: 
- Check Supabase Edge Function is deployed
- Verify SMTP credentials in Supabase secrets
- Check spam folder
- Look in browser console for OTP (dev mode)

### Issue 3: OTP Verification Fails
**Solution**:
- Verify OTP within 10 minutes
- Check for typos
- Try resending OTP
- Check browser console for errors

### Issue 4: User Not Approved After Verification
**Solution**:
- Check `markEmailVerified()` is called in onSuccess
- Verify database update succeeded
- Check for errors in console

## Best Practices

1. **Clear State**: Reset OTP dialog state after successful verification
2. **Error Handling**: Show user-friendly error messages
3. **Loading States**: Disable buttons during API calls
4. **Validation**: Validate email format before opening OTP dialog
5. **Security**: Never log OTP codes in production
6. **UX**: Provide clear instructions and visual feedback
7. **Accessibility**: Ensure OTP input is keyboard accessible

## Summary

The EmailOTPVerificationDialog provides a secure and user-friendly way to verify emails and automatically approve users. Key points:

✅ Integrates seamlessly with existing AuthDialog
✅ Sends OTP to user's email automatically
✅ Provides 6-digit input with real-time validation
✅ Automatically approves users upon successful verification
✅ Includes resend functionality with cooldown
✅ Handles errors gracefully with helpful messages

When properly integrated, users will have a smooth signup experience:
1. Sign up → 2. Receive OTP → 3. Verify → 4. Approved → 5. Sign in
