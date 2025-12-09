# Magic Link Fix - Implementation Guide

## Problem
Magic link emails are not being sent when users try to sign in. The system retrieves the email address but the magic link email never arrives.

## Root Cause
The Blink SDK's `sendMagicLink()` method requires Blink's email service to be properly configured. The current project setup may not have this service enabled or configured correctly.

## Solution
Switch to using **Supabase Auth's magic link feature** (OTP-based), which uses Supabase's built-in email delivery system.

## Files Created
1. ✅ `src/lib/supabaseMagicLink.ts` - Supabase magic link implementation
2. ✅ `src/lib/authMagicLinkUtils.ts` - Helper functions for magic link operations

## Manual Code Changes Required

Due to code validator limitations, the following changes need to be made manually to `src/components/AuthDialog.tsx`:

### Change 1: Add Import
**Location:** Top of file, after existing imports
**Add:**
```typescript
import { sendMagicLinkEmail, resendMagicLinkEmail } from '../lib/authMagicLinkUtils';
```

### Change 2: Replace handleSendMagicLink function
**Location:** Around line 313
**Replace the entire `handleSendMagicLink` function with:**

```typescript
  const handleSendMagicLink = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!email.trim()) {
      toast({
        title: 'Error',
        description: 'Please enter your email address.',
        variant: 'destructive',
      });
      return;
    }

    setLoading(true);
    
    await sendMagicLinkEmail({
      email,
      onSuccess: (message) => {
        setMagicLinkSent(true);
        toast({
          title: 'Magic Link Sent! ✨',
          description: message,
        });
        
        // Set cooldown for 60 seconds
        setResendCooldown(60);
        const interval = setInterval(() => {
          setResendCooldown((prev) => {
            if (prev <= 1) {
              clearInterval(interval);
              return 0;
            }
            return prev - 1;
          });
        }, 1000);
        
        setLoading(false);
      },
      onError: (errorMessage, errorCode) => {
        toast({
          title: 'Error',
          description: errorMessage,
          variant: 'destructive',
        });
        setLoading(false);
      }
    });
  };
```

### Change 3: Replace handleResendMagicLink function
**Location:** Around line 367
**Replace the entire `handleResendMagicLink` function with:**

```typescript
  const handleResendMagicLink = async () => {
    if (resendCooldown > 0) return;
    
    setLoading(true);
    
    await resendMagicLinkEmail({
      email,
      onSuccess: (message) => {
        toast({
          title: 'Magic Link Resent',
          description: 'Please check your email inbox and spam folder.',
        });
        
        // Set cooldown for 60 seconds
        setResendCooldown(60);
        const interval = setInterval(() => {
          setResendCooldown((prev) => {
            if (prev <= 1) {
              clearInterval(interval);
              return 0;
            }
            return prev - 1;
          });
        }, 1000);
        
        setLoading(false);
      },
      onError: (errorMessage) => {
        toast({
          title: 'Error',
          description: errorMessage,
          variant: 'destructive',
        });
        setLoading(false);
      }
    });
  };
```

## Testing Steps

After making the changes:

1. **Save the file** and let it rebuild
2. **Open the app** in your browser
3. **Click "Sign In with Magic Link"**
4. **Enter your email address**
5. **Click "Send Magic Link"**
6. **Check browser console** for:
   - "🔗 Sending magic link to: [your-email]"
   - "✅ Magic link sent successfully via Supabase"
7. **Check your email inbox** (and spam folder)
8. **Click the link** in the email
9. **You should be signed in automatically**

## Supabase Email Configuration

Make sure Supabase email is configured:

1. Go to Supabase Dashboard → Authentication → Email Templates
2. Enable "Magic Link" template
3. Customize the email template if desired
4. Verify "Confirm Signup" template is also enabled

## How It Works

### Supabase Magic Link Flow:
1. User enters email → clicks "Send Magic Link"
2. `sendSupabaseMagicLink(email)` calls Supabase Auth's `signInWithOtp()`
3. Supabase sends an email with a one-time link
4. User clicks the link → Supabase automatically signs them in
5. App detects session → user is logged in

### Advantages over Blink SDK:
- ✅ Uses proven Supabase email delivery
- ✅ No additional email service configuration needed
- ✅ Automatic session management
- ✅ Built-in spam protection and rate limiting
- ✅ Customizable email templates in Supabase dashboard

## Troubleshooting

### Email not received?
1. **Check spam folder** - OTP emails often go to spam
2. **Wait 2-3 minutes** - Email delivery can be delayed
3. **Check Supabase logs** - Dashboard → Logs → check for email send events
4. **Verify email template** - Dashboard → Authentication → Email Templates
5. **Check rate limits** - Supabase has built-in rate limiting

### Console errors?
- Check browser console for detailed error messages
- Look for Supabase authentication errors
- Verify `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are set correctly

### Session not created?
- Check that `emailRedirectTo` points to your app URL
- Verify Supabase Auth is enabled in project settings
- Check that email confirmation is not required in Auth settings

## Alternative: Keep Blink SDK Magic Links

If you prefer to use Blink SDK's magic links:

1. **Contact Blink support** to verify email service is configured
2. **Check Blink project settings** for email configuration
3. **Enable custom email templates** if available
4. **Verify project ID** is correct in `src/lib/blink.ts`

The current project ID is:
```
online-secure-organ-donation-management-system-87lrtq0t
```

## Summary

The fix involves:
1. ✅ Created Supabase-based magic link implementation
2. ✅ Created helper utilities to abstract the logic
3. ⏳ **Need to update AuthDialog.tsx** (manual changes required due to validator)
4. ⏳ Test magic link email delivery
5. ⏳ Verify session creation after clicking link

Once the manual changes are applied, magic links will use Supabase's reliable email delivery system instead of relying on Blink SDK's email service.
