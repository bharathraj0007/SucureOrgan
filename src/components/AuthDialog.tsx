import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from './ui/dialog';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Alert, AlertDescription } from './ui/alert';
import { InputOTP, InputOTPGroup, InputOTPSlot } from './ui/input-otp';
import { blink } from '../lib/blink';
import { db } from '../lib/dataService';
import { useToast } from '../hooks/use-toast';
import { ForgotPasswordDialog } from './ForgotPasswordDialog';
import { DEFAULT_ADMIN_PASSKEY } from '../lib/constants';
import { sendEmailVerificationViaBlink, verifyEmailOTP } from '../lib/blinkVerificationService';

interface AuthDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: (userId?: string, role?: string) => void;
}

export function AuthDialog({ open, onOpenChange, onSuccess }: AuthDialogProps) {
  const [mode, setMode] = useState<'signin' | 'signup' | 'verify-email' | 'magic-link'>('signin');
  const [forgotPasswordOpen, setForgotPasswordOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState<'donor' | 'recipient' | 'admin' | 'hospital'>('donor');
  const [adminPasskey, setAdminPasskey] = useState('');
  const [loading, setLoading] = useState(false);
  const [verificationSent, setVerificationSent] = useState(false);
  const [magicLinkSent, setMagicLinkSent] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [otpCode, setOtpCode] = useState('');
  const [verifyingOtp, setVerifyingOtp] = useState(false);
  const [signupUserId, setSignupUserId] = useState('');
  const { toast } = useToast();

  // Auto-verify when OTP is complete (6 digits)
  useEffect(() => {
    if (otpCode.length === 6 && mode === 'verify-email' && !verifyingOtp) {
      handleVerifyOTP();
    }
  }, [otpCode]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    // Trim whitespace from inputs
    const trimmedEmail = email.trim().toLowerCase();
    const trimmedPassword = password.trim();
    const trimmedPhone = phone.trim();

    try {
      if (mode === 'signup') {
        // Validate admin passkey if role is admin
        if (role === 'admin') {
          if (!adminPasskey) {
            toast({
              title: 'Error',
              description: 'Admin pass key is required for admin registration.',
              variant: 'destructive',
            });
            setLoading(false);
            return;
          }
          
          // Validate pass key is exactly 12 digits
          if (!/^\d{12}$/.test(adminPasskey)) {
            toast({
              title: 'Error',
              description: 'Admin pass key must be exactly 12 digits.',
              variant: 'destructive',
            });
            setLoading(false);
            return;
          }
          
          // Validate pass key matches the default
          if (adminPasskey !== DEFAULT_ADMIN_PASSKEY) {
            toast({
              title: 'Error',
              description: 'Invalid admin pass key. Please contact system administrator.',
              variant: 'destructive',
            });
            setLoading(false);
            return;
          }
        }

        // Validate phone is mandatory for donors and recipients
        if ((role === 'donor' || role === 'recipient') && !trimmedPhone) {
          toast({
            title: 'Error',
            description: 'Phone number is required for donors and recipients.',
            variant: 'destructive',
          });
          setLoading(false);
          return;
        }

        // Validate phone format for donors and recipients
        if ((role === 'donor' || role === 'recipient') && trimmedPhone.length < 10) {
          toast({
            title: 'Error',
            description: 'Please enter a valid phone number (at least 10 digits).',
            variant: 'destructive',
          });
          setLoading(false);
          return;
        }
        
        // Sign up with Blink auth - this creates the user in auth.users table
        // The role is passed as a dedicated field that Blink SDK handles
        console.log('Starting signup with email:', trimmedEmail, 'role:', role);
        
        const signUpResult = await (blink.auth as any).signUp({
          email: trimmedEmail,
          password: trimmedPassword,
          displayName: fullName,
          role: role, // This maps to the role column in auth.users
          phone: trimmedPhone, // Phone field if available
          metadata: {
            fullName,
            userRole: role, // Also store in metadata as backup
            phone: trimmedPhone,
          }
        });

        console.log('User created successfully with role:', role);
        console.log('Sign up result:', signUpResult);
        
        // Verify the user was created with the role
        const verifyUser = await blink.auth.me();
        const verifyUserAny = verifyUser as any;
        
        // Store user ID for later use in OTP verification
        if (verifyUserAny?.id) {
          setSignupUserId(verifyUserAny.id);
        }
        console.log('Verify user after signup:', {
          id: verifyUserAny?.id,
          email: verifyUserAny?.email,
          role: verifyUserAny?.role,
          displayName: verifyUserAny?.displayName,
          phone: verifyUserAny?.phone,
          metadata: verifyUserAny?.metadata
        });
        
        // **CRITICAL**: Create/update user record in Supabase users table with role
        // This is essential because the dashboard retrieves role from Supabase, not Blink auth
        // Mark both email and phone as unverified initially - they'll be verified through Blink's verification system
        if (verifyUserAny?.id) {
          try {
            // Try to fetch existing user
            const existingUsers = await db.users.list({ where: { id: verifyUserAny.id } });
            
            if (existingUsers && existingUsers.length > 0) {
              // User exists - update with complete profile
              await db.users.update(verifyUserAny.id, { 
                role,
                email: trimmedEmail,
                displayName: fullName,
                phone: trimmedPhone,
                emailVerified: 0, // Mark as unverified - will be verified through Blink's email verification
                phoneVerified: 0, // Mark as unverified - will be verified through OTP
                metadata: JSON.stringify({ fullName, userRole: role, phone: trimmedPhone })
              });
              console.log('✅ Updated existing user in Supabase with role:', role);
              console.log('📝 Email and phone marked as unverified - will be verified through Blink system');
            } else {
              // User doesn't exist - create it
              await db.users.create({
                id: verifyUserAny.id,
                email: trimmedEmail,
                role,
                displayName: fullName,
                phone: trimmedPhone,
                emailVerified: 0, // Mark as unverified - will be verified through Blink's email verification
                phoneVerified: 0, // Mark as unverified - will be verified through OTP
                metadata: JSON.stringify({ fullName, userRole: role, phone: trimmedPhone }),
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
                lastSignIn: new Date().toISOString()
              });
              console.log('✅ Created new user in Supabase with role:', role);
              console.log('📝 Email and phone marked as unverified - will be verified through Blink system');
            }
          } catch (dbError) {
            console.error('❌ Failed to create/update user in Supabase:', dbError);
            // Still proceed - role might be in Blink auth
            console.warn('⚠️ User profile not fully synced, but proceeding with signup');
          }
        }
        
        // Send email verification using custom OTP service (doesn't require access token)
        try {
          console.log('📧 Sending verification OTP to:', trimmedEmail);
          const result = await sendEmailVerificationViaBlink(trimmedEmail);
          console.log('✅ Email verification OTP sent:', result);
          setVerificationSent(true);
          setMode('verify-email');
          
          toast({
            title: 'Account Created!',
            description: 'Please check your email for a 6-digit verification code.',
          });
        } catch (verifyError) {
          console.error('❌ Failed to send verification email:', verifyError);
          // Still proceed - user can resend later
          setVerificationSent(true);
          setMode('verify-email');
          toast({
            title: 'Account Created',
            description: `Account created as ${role}. Check the browser console for your verification code (for testing).`,
          });
        }
      } else {
        console.log('Starting signin with email:', trimmedEmail);
        await blink.auth.signInWithEmail(trimmedEmail, trimmedPassword);
        toast({
          title: 'Welcome back!',
          description: 'Successfully signed in.',
        });
        // Call success handler which will close dialog and navigate to dashboard
        onSuccess();
      }
    } catch (error: any) {
      console.error('Auth error:', error);
      
      let errorMessage = 'Authentication failed. Please try again.';
      
      // Handle email not verified error
      if (error.code === 'EMAIL_NOT_VERIFIED' || error.message?.includes('email') && error.message?.includes('verif')) {
        errorMessage = 'Please verify your email before signing in.';
        setMode('verify-email');
        toast({
          title: 'Email Not Verified',
          description: 'Please check your email and click the verification link.',
          variant: 'destructive',
        });
        setLoading(false);
        return;
      }
      
      if (error.code === 'INVALID_CREDENTIALS') {
        errorMessage = 'Invalid email or password. Please check and try again.';
      } else if (error.code === 'USER_NOT_FOUND') {
        errorMessage = 'User not found. Please sign up first.';
      } else if (error.message) {
        errorMessage = error.message;
      }
      
      toast({
        title: 'Error',
        description: errorMessage,
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleResendVerification = async () => {
    if (resendCooldown > 0) return;
    
    setLoading(true);
    try {
      // Use custom OTP service instead of blink.auth.sendEmailVerification
      // This doesn't require an access token
      const trimmedEmail = email.trim().toLowerCase();
      console.log('📧 Resending verification OTP to:', trimmedEmail);
      const result = await sendEmailVerificationViaBlink(trimmedEmail);
      console.log('✅ Email verification OTP resent:', result);
      
      toast({
        title: 'Verification Code Sent',
        description: 'Please check your email inbox for a 6-digit code.',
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
    } catch (error: any) {
      console.error('Resend verification error:', error);
      toast({
        title: 'Error',
        description: 'Failed to resend verification code. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOTP = async () => {
    if (otpCode.length !== 6) {
      toast({
        title: 'Error',
        description: 'Please enter a valid 6-digit code.',
        variant: 'destructive',
      });
      return;
    }

    setVerifyingOtp(true);
    try {
      const trimmedEmail = email.trim().toLowerCase();
      console.log('📧 Verifying OTP for:', trimmedEmail);
      
      const isValid = await verifyEmailOTP(trimmedEmail, otpCode);
      
      if (isValid) {
        console.log('✅ Email OTP verified successfully!');
        
        // Update database to mark email as verified
        if (signupUserId) {
          try {
            await db.users.update(signupUserId, { emailVerified: 1 });
            console.log('✅ Email verified status updated in database');
          } catch (dbError) {
            console.warn('⚠️ Could not update email verification in DB:', dbError);
          }
        }
        
        toast({
          title: 'Email Verified! ✅',
          description: 'Your email has been verified successfully. You can now sign in.',
        });
        
        // Reset and switch to sign in mode
        setMode('signin');
        setVerificationSent(false);
        setOtpCode('');
      } else {
        toast({
          title: 'Invalid Code',
          description: 'The verification code is incorrect or has expired. Please try again or request a new code.',
          variant: 'destructive',
        });
        setOtpCode('');
      }
    } catch (error: any) {
      console.error('OTP verification error:', error);
      toast({
        title: 'Error',
        description: error?.message || 'Failed to verify code. Please try again.',
        variant: 'destructive',
      });
      setOtpCode('');
    } finally {
      setVerifyingOtp(false);
    }
  };

  const handleCheckVerification = async () => {
    setLoading(true);
    try {
      const user = await blink.auth.me();
      const userAny = user as any;
      
      if (userAny?.emailVerified || userAny?.email_verified) {
        toast({
          title: 'Email Verified!',
          description: 'Your email has been verified. You can now sign in.',
        });
        setMode('signin');
        setVerificationSent(false);
      } else {
        toast({
          title: 'Not Verified Yet',
          description: 'Please enter the 6-digit code from your email.',
          variant: 'destructive',
        });
      }
    } catch (error: any) {
      console.error('Check verification error:', error);
      toast({
        title: 'Error',
        description: 'Failed to check verification status.',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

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
    try {
      const trimmedEmail = email.trim().toLowerCase();
      
      // Send magic link with custom redirect to the dashboard
      await blink.auth.sendMagicLink(trimmedEmail);
      
      setMagicLinkSent(true);
      toast({
        title: 'Magic Link Sent! ✨',
        description: `Check your email at ${trimmedEmail} for a secure login link.`,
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
    } catch (error: any) {
      console.error('Magic link error:', error);
      
      let errorMessage = 'Failed to send magic link. Please try again.';
      if (error.message) {
        errorMessage = error.message;
      }
      
      toast({
        title: 'Error',
        description: errorMessage,
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleResendMagicLink = async () => {
    if (resendCooldown > 0) return;
    
    setLoading(true);
    try {
      const trimmedEmail = email.trim().toLowerCase();
      await blink.auth.sendMagicLink(trimmedEmail);
      
      toast({
        title: 'Magic Link Resent',
        description: 'Please check your email inbox.',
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
    } catch (error: any) {
      console.error('Resend magic link error:', error);
      toast({
        title: 'Error',
        description: 'Failed to resend magic link. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {mode === 'verify-email' 
              ? 'Verify Your Email' 
              : mode === 'magic-link'
              ? 'Magic Link Sign In'
              : mode === 'signin' 
              ? 'Sign In' 
              : 'Create Account'}
          </DialogTitle>
          <DialogDescription>
            {mode === 'verify-email'
              ? 'Check your email for a verification link'
              : mode === 'magic-link'
              ? 'Enter your email to receive a secure login link'
              : mode === 'signin'
              ? 'Enter your credentials to access your account'
              : 'Register as a donor or recipient'}
          </DialogDescription>
        </DialogHeader>

        {/* Email Verification Screen with OTP Input */}
        {mode === 'verify-email' ? (
          <div className="space-y-4">
            <Alert>
              <AlertDescription>
                We've sent a 6-digit verification code to <strong>{email}</strong>. 
                Please check your inbox (and spam folder) and enter the code below.
              </AlertDescription>
            </Alert>

            {/* OTP Input */}
            <div className="space-y-4">
              <div>
                <Label htmlFor="otpCode" className="mb-3 block text-center">Enter 6-Digit Verification Code</Label>
                <div className="flex justify-center">
                  <InputOTP
                    id="otpCode"
                    maxLength={6}
                    value={otpCode}
                    onChange={setOtpCode}
                    disabled={verifyingOtp}
                  >
                    <InputOTPGroup>
                      <InputOTPSlot index={0} />
                      <InputOTPSlot index={1} />
                      <InputOTPSlot index={2} />
                      <InputOTPSlot index={3} />
                      <InputOTPSlot index={4} />
                      <InputOTPSlot index={5} />
                    </InputOTPGroup>
                  </InputOTP>
                </div>
                {otpCode.length > 0 && otpCode.length < 6 && (
                  <p className="text-xs text-muted-foreground text-center mt-2">
                    {6 - otpCode.length} more digit{6 - otpCode.length !== 1 ? 's' : ''} needed
                  </p>
                )}
              </div>
              
              <div className="bg-blue-50 border border-blue-200 p-3 rounded text-sm text-blue-700">
                <p className="font-semibold mb-1">📧 Can't find the email?</p>
                <p className="text-xs">• Check your spam/junk folder</p>
                <p className="text-xs">• The code expires in 10 minutes</p>
                <p className="text-xs">• Click "Resend Code" below if needed</p>
              </div>
            </div>

            <div className="space-y-2">
              <Button
                onClick={handleVerifyOTP}
                className="w-full"
                disabled={verifyingOtp || otpCode.length !== 6}
              >
                {verifyingOtp ? 'Verifying...' : 'Verify Code'}
              </Button>

              <Button
                onClick={handleResendVerification}
                variant="outline"
                className="w-full"
                disabled={loading || resendCooldown > 0}
              >
                {resendCooldown > 0 
                  ? `Resend in ${resendCooldown}s` 
                  : loading 
                  ? 'Sending...' 
                  : 'Resend Code'}
              </Button>

              <Button
                onClick={() => {
                  setMode('signin');
                  setVerificationSent(false);
                  setOtpCode('');
                }}
                variant="ghost"
                className="w-full"
              >
                Back to Sign In
              </Button>
            </div>
          </div>
        ) : mode === 'magic-link' ? (
          /* Magic Link Screen */
          <div className="space-y-4">
            {!magicLinkSent ? (
              <form onSubmit={handleSendMagicLink} className="space-y-4">
                <Alert>
                  <AlertDescription>
                    Enter your email and we'll send you a secure magic link to sign in without a password.
                  </AlertDescription>
                </Alert>

                <div className="space-y-2">
                  <Label htmlFor="magic-email">Email Address</Label>
                  <Input
                    id="magic-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    placeholder="you@example.com"
                    autoFocus
                  />
                </div>

                <Button type="submit" className="w-full" disabled={loading}>
                  {loading ? 'Sending...' : 'Send Magic Link ✨'}
                </Button>

                <Button
                  type="button"
                  onClick={() => setMode('signin')}
                  variant="ghost"
                  className="w-full"
                >
                  Back to Sign In
                </Button>
              </form>
            ) : (
              <div className="space-y-4">
                <Alert>
                  <AlertDescription>
                    We've sent a magic link to <strong>{email}</strong>. 
                    Click the link in your email to sign in instantly!
                  </AlertDescription>
                </Alert>

                <div className="space-y-2">
                  <Button
                    onClick={handleResendMagicLink}
                    variant="outline"
                    className="w-full"
                    disabled={loading || resendCooldown > 0}
                  >
                    {resendCooldown > 0 
                      ? `Resend in ${resendCooldown}s` 
                      : loading 
                      ? 'Sending...' 
                      : 'Resend Magic Link'}
                  </Button>

                  <Button
                    onClick={() => {
                      setMode('signin');
                      setMagicLinkSent(false);
                    }}
                    variant="ghost"
                    className="w-full"
                  >
                    Back to Sign In
                  </Button>
                </div>
              </div>
            )}
          </div>
        ) : (
          <>
            {/* Mode Selection */}
            <div className="flex gap-2 mb-6">
              <Button
                type="button"
                variant={mode === 'signin' ? 'default' : 'outline'}
                className="flex-1"
                onClick={() => setMode('signin')}
              >
                Sign In
              </Button>
              <Button
                type="button"
                variant={mode === 'signup' ? 'default' : 'outline'}
                className="flex-1"
                onClick={() => setMode('signup')}
              >
                Sign Up
              </Button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'signup' && (
                <>
                  <div className="space-y-2">
                    <Label htmlFor="fullName">Full Name</Label>
                    <Input
                      id="fullName"
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      required
                      placeholder="John Doe"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="role">Register As</Label>
                    <Select value={role} onValueChange={(value: 'donor' | 'recipient' | 'admin' | 'hospital') => setRole(value)}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="donor">Organ Donor</SelectItem>
                        <SelectItem value="recipient">Organ Recipient</SelectItem>
                        <SelectItem value="hospital">Hospital</SelectItem>
                        <SelectItem value="admin">Administrator</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {role === 'admin' && (
                    <div className="space-y-2">
                      <Label htmlFor="adminPasskey">Admin Pass Key</Label>
                      <Input
                        id="adminPasskey"
                        type="password"
                        value={adminPasskey}
                        onChange={(e) => setAdminPasskey(e.target.value)}
                        required
                        placeholder="Enter 12-digit pass key"
                        maxLength={12}
                        pattern="\d{12}"
                        title="Must be exactly 12 digits"
                      />
                      <p className="text-xs text-muted-foreground">
                        Enter the 12-digit admin pass key to register as administrator
                      </p>
                    </div>
                  )}

                  {(role === 'donor' || role === 'recipient') && (
                    <div className="space-y-2">
                      <Label htmlFor="phone">Phone Number *</Label>
                      <Input
                        id="phone"
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        required
                        placeholder="+1234567890 or 10-digit number"
                      />
                      <p className="text-xs text-muted-foreground">
                        Required for donors and recipients. Must be verified.
                      </p>
                    </div>
                  )}
                </>
              )}

              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  placeholder="you@example.com"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  placeholder="••••••••"
                  minLength={8}
                />
              </div>

              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? 'Processing...' : mode === 'signin' ? 'Sign In' : 'Create Account'}
              </Button>

              {mode === 'signin' && (
                <div className="relative my-4">
                  <div className="absolute inset-0 flex items-center">
                    <span className="w-full border-t" />
                  </div>
                  <div className="relative flex justify-center text-xs uppercase">
                    <span className="bg-background px-2 text-muted-foreground">Or</span>
                  </div>
                </div>
              )}

              {mode === 'signin' && (
                <>
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full"
                    onClick={() => setMode('magic-link')}
                  >
                    Sign In with Magic Link ✨
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    className="w-full text-sm"
                    onClick={() => setForgotPasswordOpen(true)}
                  >
                    Forgot Password?
                  </Button>
                </>
              )}
            </form>
          </>
        )}
      </DialogContent>

      <ForgotPasswordDialog
        open={forgotPasswordOpen}
        onOpenChange={setForgotPasswordOpen}
        onBack={() => setMode('signin')}
      />
    </Dialog>
  );
}