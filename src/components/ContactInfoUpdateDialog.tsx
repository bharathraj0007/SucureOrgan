import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from './ui/dialog';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Card } from './ui/card';
import { useToast } from '../hooks/use-toast';
import { InputOTP, InputOTPGroup, InputOTPSlot } from './ui/input-otp';
import {
  sendPhoneOTPViaSMS,
  verifyPhoneOTP,
  markPhoneVerifiedInDB,
  markEmailVerifiedInDB,
  sendEmailVerificationViaBlink,
  verifyEmailOTP,
} from '../lib/blinkVerificationService';

interface ContactInfoUpdateDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  userId: string;
  currentEmail: string;
  currentPhone: string;
  onSuccess: () => void;
}

type VerificationStep = 'contact-input' | 'email-verification' | 'phone-code';

export function ContactInfoUpdateDialog({
  open,
  onOpenChange,
  userId,
  currentEmail,
  currentPhone,
  onSuccess,
}: ContactInfoUpdateDialogProps) {
  const [step, setStep] = useState<VerificationStep>('contact-input');
  const [phone, setPhone] = useState(currentPhone);
  const [newEmail, setNewEmail] = useState(currentEmail);
  const [phoneCode, setPhoneCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [timer, setTimer] = useState(0);
  const [phoneOtpSent, setPhoneOtpSent] = useState(false);
  const [emailVerified, setEmailVerified] = useState(false);
  const [emailOtpCode, setEmailOtpCode] = useState('');
  const { toast } = useToast();

  useEffect(() => {
    if (timer > 0) {
      const interval = setInterval(() => setTimer((t) => t - 1), 1000);
      return () => clearInterval(interval);
    }
  }, [timer]);

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const trimmedPhone = phone.trim();
      const trimmedEmail = newEmail.trim();

      if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
        toast({
          title: 'Error',
          description: 'Please enter a valid email address.',
          variant: 'destructive',
        });
        setLoading(false);
        return;
      }

      if (!trimmedPhone || trimmedPhone.length < 10) {
        toast({
          title: 'Error',
          description: 'Please enter a valid phone number (at least 10 digits).',
          variant: 'destructive',
        });
        setLoading(false);
        return;
      }

      console.log('📧 Sending email verification OTP via Blink system...');
      // Use custom OTP service instead of blink.auth.sendEmailVerification
      // This doesn't require an access token and sends an OTP code
      const result = await sendEmailVerificationViaBlink(trimmedEmail);
      console.log('✅ Email verification OTP sent:', result);

      toast({
        title: 'Verification Code Sent',
        description: `A 6-digit verification code has been sent to ${trimmedEmail}. Please check your email.`,
      });

      setStep('email-verification');
    } catch (error: any) {
      console.error('Error sending email verification:', error);
      toast({
        title: 'Error',
        description: error?.message || 'Failed to send email verification link.',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleEmailVerificationCheck = async () => {
    setLoading(true);

    try {
      if (!emailOtpCode || emailOtpCode.length !== 6) {
        toast({
          title: 'Error',
          description: 'Please enter a valid 6-digit code.',
          variant: 'destructive',
        });
        setLoading(false);
        return;
      }

      console.log('🔍 Verifying email OTP code...');
      const isVerified = await verifyEmailOTP(newEmail.trim(), emailOtpCode);

      if (isVerified) {
        setEmailVerified(true);
        toast({
          title: 'Success',
          description: 'Email verified successfully!',
        });

        await markEmailVerifiedInDB(userId, newEmail.trim());

        console.log('📱 Sending phone OTP...');
        await sendPhoneOTPViaSMS(phone.trim());
        setPhoneOtpSent(true);
        setTimer(60);

        toast({
          title: 'Phone Verification Code Sent',
          description: `A verification code has been sent to ${phone.trim()}. Please check your SMS.`,
        });

        setStep('phone-code');
      } else {
        toast({
          title: 'Invalid Code',
          description: 'The verification code is incorrect. Please try again.',
          variant: 'destructive',
        });
      }
    } catch (error: any) {
      console.error('Error verifying email OTP:', error);
      toast({
        title: 'Error',
        description: error?.message || 'Failed to verify email code.',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handlePhoneCodeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (!phoneCode || phoneCode.length !== 6) {
        toast({
          title: 'Error',
          description: 'Please enter a valid 6-digit code.',
          variant: 'destructive',
        });
        setLoading(false);
        return;
      }

      const isPhoneValid = await verifyPhoneOTP(phone.trim(), phoneCode);

      if (!isPhoneValid) {
        toast({
          title: 'Error',
          description: 'Invalid phone verification code. Please try again.',
          variant: 'destructive',
        });
        setLoading(false);
        return;
      }

      await markPhoneVerifiedInDB(userId, phone.trim());

      toast({
        title: 'Success!',
        description: 'Your contact information has been verified and updated successfully.',
      });

      onOpenChange(false);
      onSuccess();
    } catch (error: any) {
      console.error('Error verifying phone code:', error);
      toast({
        title: 'Error',
        description: error?.message || 'Failed to verify phone code.',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleResendPhone = async () => {
    try {
      const trimmedPhone = phone.trim();
      if (!trimmedPhone || trimmedPhone.length < 10) {
        toast({
          title: 'Error',
          description: 'Please enter a valid phone number.',
          variant: 'destructive',
        });
        return;
      }

      await sendPhoneOTPViaSMS(trimmedPhone);
      toast({
        title: 'Success',
        description: 'Phone verification code resent.',
      });
      setTimer(60);
    } catch (error: any) {
      toast({
        title: 'Error',
        description: 'Failed to resend code.',
        variant: 'destructive',
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Update & Verify Contact Information</DialogTitle>
          <DialogDescription>
            Verify your email and phone number to continue
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {step === 'contact-input' && (
            <form onSubmit={handleContactSubmit} className="space-y-4">
              <Card className="p-4 bg-blue-50 border-blue-200">
                <p className="text-sm text-blue-800">
                  <strong>Step 1 of 3:</strong> Update your contact information
                </p>
              </Card>

              <div className="space-y-2">
                <Label htmlFor="email">Email Address</Label>
                <Input
                  id="email"
                  type="email"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="your.email@example.com"
                  required
                  disabled={loading}
                />
                <p className="text-xs text-muted-foreground">
                  A verification link will be sent to this email address.
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="phone">Phone Number</Label>
                <Input
                  id="phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+1234567890 or 10-digit number"
                  required
                  disabled={loading}
                />
                <p className="text-xs text-muted-foreground">
                  You'll receive a verification code via SMS.
                </p>
              </div>

              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? 'Sending verification...' : 'Continue to Email Verification'}
              </Button>
            </form>
          )}

          {step === 'email-verification' && (
            <form onSubmit={(e) => { e.preventDefault(); handleEmailVerificationCheck(); }} className="space-y-4">
              <Card className="p-4 bg-green-50 border-green-200">
                <p className="text-sm text-green-800">
                  <strong>Step 2 of 3:</strong> Verify your email
                </p>
              </Card>

              <div className="space-y-4">
                <div>
                  <Label htmlFor="emailCode" className="mb-3 block">Enter 6-Digit Email Verification Code</Label>
                  <p className="text-sm text-muted-foreground mb-3">
                    We've sent a 6-digit verification code to <strong>{newEmail}</strong>. Enter it below.
                  </p>
                  <div className="flex justify-center">
                    <InputOTP
                      id="emailCode"
                      maxLength={6}
                      value={emailOtpCode}
                      onChange={setEmailOtpCode}
                      disabled={loading}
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
                </div>
                
                <div className="p-3 bg-blue-50 border border-blue-200 rounded text-sm text-blue-700">
                  <p className="font-semibold mb-1">📧 Verification Sent:</p>
                  <p className="text-xs">• A 6-digit verification code has been sent to your email</p>
                  <p className="text-xs">• Check your inbox and spam folder</p>
                  <p className="text-xs">• Enter the code in the boxes above to verify</p>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="phone2">Phone Number (for next step)</Label>
                <Input
                  id="phone2"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+1234567890 or 10-digit number"
                  required
                  disabled={loading}
                />
              </div>

              <Button 
                type="submit" 
                className="w-full" 
                disabled={loading || emailOtpCode.length !== 6}
              >
                {loading ? 'Verifying...' : 'Verify Email & Continue'}
              </Button>

              <p className="text-xs text-muted-foreground text-center">
                {emailOtpCode.length > 0 && emailOtpCode.length < 6 ? `${6 - emailOtpCode.length} more digit${6 - emailOtpCode.length !== 1 ? 's' : ''} needed` : 'Didn\'t receive the email? Check your spam folder'}
              </p>
            </form>
          )}

          {step === 'phone-code' && (
            <form onSubmit={handlePhoneCodeSubmit} className="space-y-4">
              <Card className="p-4 bg-purple-50 border-purple-200">
                <p className="text-sm text-purple-800">
                  <strong>Step 3 of 3:</strong> Verify your phone
                </p>
              </Card>

              <div className="space-y-4">
                <div>
                  <Label htmlFor="phoneCode" className="mb-3 block">Enter 6-Digit Code Sent to {phone}</Label>
                  <div className="flex justify-center">
                    <InputOTP
                      id="phoneCode"
                      maxLength={6}
                      value={phoneCode}
                      onChange={setPhoneCode}
                      disabled={loading}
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
                </div>
              </div>

              <div className="flex gap-2">
                <Button type="submit" className="flex-1" disabled={loading || phoneCode.length !== 6}>
                  {loading ? 'Verifying...' : 'Verify & Update'}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="flex-1"
                  onClick={handleResendPhone}
                  disabled={timer > 0 || loading}
                >
                  {timer > 0 ? `Resend in ${timer}s` : 'Resend'}
                </Button>
              </div>

              <p className="text-xs text-muted-foreground text-center">
                {phoneCode.length > 0 && phoneCode.length < 6 ? `${6 - phoneCode.length} more digit${6 - phoneCode.length !== 1 ? 's' : ''} needed` : ''}
              </p>
            </form>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
