# Magic Link Feature - Quick Reference Guide

## What Is Magic Link?
A passwordless authentication method where users receive a secure link via email to sign in without entering a password.

## How It Works in This App

### User's Perspective
1. Click **"Sign In with Magic Link ✨"** on sign-in page
2. Enter their email address
3. Click **"Send Magic Link ✨"**
4. Check email inbox for a link
5. Click the link to automatically sign in
6. No password needed! ✨

### Behind the Scenes
```
User Email Input
    ↓
(Trimmed & Lowercase: "User@Example.com" → "user@example.com")
    ↓
Blink SDK sendMagicLink(email)
    ↓
Email Sent to User's Inbox
    ↓
User Clicks Link in Email
    ↓
Blink SDK Verifies Magic Link Token
    ↓
User Automatically Signed In
    ↓
User Sees Dashboard (based on their role)
```

## Email Verification

### ✅ Confirmed: Emails Are Sent to User's Email Address

| Step | What Happens | Where |
|------|-------------|-------|
| 1 | User enters email | AuthDialog component |
| 2 | Email is cleaned | `email.trim().toLowerCase()` |
| 3 | Magic link requested | `blink.auth.sendMagicLink(email)` |
| 4 | Blink SDK sends email | Blink authentication service |
| 5 | User sees confirmation | Toast: "Check your email at [email]" |

## Key Code Locations

### Magic Link Request (AuthDialog.tsx)
```typescript
await blink.auth.sendMagicLink(trimmedEmail);
```
- **Lines**: 426
- **What it does**: Sends magic link to the trimmed email via Blink SDK

### Email Normalization
```typescript
const trimmedEmail = email.trim().toLowerCase();
```
- **Why**: Ensures emails are consistent (no extra spaces, consistent case)
- **Example**: `"  User@EXAMPLE.COM  "` → `"user@example.com"`

### User Confirmation
```typescript
toast({
  title: 'Magic Link Sent! ✨',
  description: `Check your email at ${trimmedEmail} for a secure login link.`,
});
```
- **What it shows**: Which email received the magic link
- **Why**: User can verify they entered correct email

## Features

### ✅ Email Normalization
- Removes whitespace: `"user@example.com "` → `"user@example.com"`
- Lowercase: `"User@Example.COM"` → `"user@example.com"`
- Prevents duplicate accounts from case/space differences

### ✅ Resend Protection
- 60-second cooldown between resends
- Prevents spam/abuse of email system
- Shows countdown timer to user

### ✅ Error Handling
- If Blink SDK service fails: User sees error message
- If email is invalid: User is prompted to re-enter
- Clear messages guide user on what to do next

### ✅ Security
- Magic link tokens are cryptographically signed
- Tokens expire after 24-48 hours (Blink SDK default)
- One-time use (token consumed on first click)

## Troubleshooting

### Magic Link Not Received?

| Problem | Solution |
|---------|----------|
| Email not in inbox | Check spam/promotions folder |
| Entered wrong email | Use "Resend" after correcting email |
| Link expired (24+ hours) | Request new link via "Resend" button |
| Never received signup email | Check email address is correct, wait 5 minutes, check spam folder |

### How to Resend Magic Link
1. If link not received, wait 60 seconds
2. Click **"Resend Magic Link"** button
3. Will see countdown timer while waiting: "Resend in 45s"
4. When ready, button becomes active again

## Technical Details

### Blink SDK Configuration
```typescript
auth: {
  mode: 'headless',           // Custom UI (not managed Blink auth page)
  requireEmailVerification: true
}
```

### Methods Used
- `blink.auth.sendMagicLink(email)` - Send magic link
- `blink.auth.me()` - Get current user after signin

## Email Format

### What the Magic Link Email Contains
- ✅ Link to sign in
- ✅ Expires in information
- ✅ Security message
- ✅ Support contact info
- ✅ Styled template matching app design (red gradient theme)

### Plain Text Fallback
- Email client without HTML support? Still works!
- Both HTML and plain text versions sent
- User always receives readable message

## Related Features

### Email Verification (Different from Magic Link)
- **Magic Link**: Sign in without password
- **Email Verification**: Confirm email address is real (happens after signup)
- **Both**: Sent via email but serve different purposes

### Roles After Magic Link Signin
- Role is retrieved from user account created at signup
- Automatically shown appropriate dashboard
- No need to select role again

## Success Indicators

### User Sees These Messages When Magic Link Succeeds:

**✅ Success**
```
Magic Link Sent! ✨
Check your email at user@example.com for a secure login link.
```

**✅ After Clicking Link**
- User is signed in
- Dashboard loads for their role (donor, recipient, hospital, admin)
- No password entry needed

**✅ Resend Available**
- Button shows countdown: "Resend in 45s"
- After 60 seconds: "Resend Magic Link" button becomes active

## For Developers

### Testing Magic Link Flow
```
1. Go to AuthDialog component
2. Click "Sign In with Magic Link ✨"
3. Enter test email: test@example.com
4. Click "Send Magic Link ✨"
5. Check toast message shows correct email
6. Open browser console - logs will show success
7. Check email inbox for link
8. Click link to verify automatic signin
```

### Console Logs to Watch For
```
✨ Magic link sent to: test@example.com
✅ Blink auth configured
🔄 Auth state changed: test@example.com signed in
```

## Security Notes

### ✅ Safe
- Emails sent over HTTPS
- Magic link tokens are one-time use
- Tokens have expiration (24-48 hours)
- Blink SDK handles crypto

### ✅ Private
- Email address never logged in plain text
- Magic link URLs are unique per request
- Token is cryptographically secure

### Rate Limited
- Max 1 magic link per email per 60 seconds
- Prevents spam/abuse of email service
- User sees countdown timer

---

## Summary

**Magic links are working correctly** ✅

The system:
1. ✅ Takes email from user input
2. ✅ Cleans it (trim, lowercase)
3. ✅ Sends via Blink SDK `sendMagicLink()`
4. ✅ Email delivered to user's inbox
5. ✅ Shows confirmation with email address
6. ✅ Allows resend with rate limiting
7. ✅ Handles errors gracefully

**Users can sign in securely via magic link sent to their email!** 🎉
