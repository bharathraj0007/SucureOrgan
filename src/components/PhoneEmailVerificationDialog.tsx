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
  sendEmailVerificationViaBlink,
  verifyEmailOTP,
} from '../lib/blinkVerificationService';
import { db } from '../lib/dataService';

interface PhoneEmailVerificationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  userId: string;
  userEmail: string;
  userPhone?: string;
  onSuccess: () => void;
}

type VerificationStep = 'phone-input' | 'email-otp' | 'phone-code';

export function PhoneEmailVerificationDialog({
  open,
  onOpenChange,
  userId,
  userEmail,
  userPhone = '',
  onSuccess,
}: PhoneEmailVerificationDialogProps) {
  const [step, setStep] = useState<VerificationStep>('phone-input');
  const [phone, setPhone] = useState(userPhone);
  const [phoneCode, setPhoneCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [timer, setTimer] = useState(0);
  const [devModeOtp, setDevModeOtp] = useState<string | null>(null);

  const [emailOtpCode, setEmailOtpCode] = useState('');
  const { toast } = useToast();

  // Timer for resend OTP button
  useEffect(() => {
    if (timer > 0) {
      const interval = setInterval(() => setTimer((t) => t - 1), 1000);
      return () => clearInterval(interval);
    }
  }, [timer]);

  const handlePhoneSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const trimmedPhone = phone.trim();

      // Validate phone format
      if (!trimmedPhone || trimmedPhone.length < 10) {
        toast({
          title: 'Error',
          description: 'Please enter a valid phone number (at least 10 digits).',
          variant: 'destructive',
        });
        setLoading(false);
        return;
      }

      // Send email verification via Blink SDK notifications
      console.log('📧 Sending email verification via Blink SDK...');
      const result = await sendEmailVerificationViaBlink(userEmail);
      console.log('📧 Email OTP result:', result);

      toast({
        title: 'Email Verification Code Sent',
        description: `A verification code has been sent to ${userEmail}. Check your inbox and spam folder.`,
        duration: 10000,
      });

      // Move to email OTP verification step
      setStep('email-otp');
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

  const handleEmailOtpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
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

      // Verify email OTP code - pass userId to update database
      console.log('📧 Verifying email OTP code...');
      const isEmailValid = await verifyEmailOTP(userEmail, emailOtpCode, userId);

      if (!isEmailValid) {
        toast({
          title: 'Error',
          description: 'Invalid email verification code. Please try again.',
          variant: 'destructive',
        });
        setLoading(false);
        return;
      }

      console.log('✅ Email verified successfully!');
      toast({
        title: 'Success',
        description: 'Email verified successfully!',
      });

      // Move to phone OTP step
      console.log('📱 Sending phone OTP...');
      const phoneResult = await sendPhoneOTPViaSMS(phone);
      setTimer(60);

      // If dev mode, store the OTP to display to user prominently
      if (phoneResult.devMode) {
        setDevModeOtp(phoneResult.otp);
        console.log('%c📱 DEV MODE: Phone OTP = ' + phoneResult.otp, 'color: #22C55E; font-weight: bold; font-size: 20px; background: #FEF3C7; padding: 8px 16px; border-radius: 4px');
        toast({
          title: '⚠️ DEV MODE - Phone Verification',
          description: `SMS not configured. Your OTP code is: ${phoneResult.otp}`,
          duration: 60000, // Show for 60 seconds in dev mode
        });
      } else {
        setDevModeOtp(null);
        toast({
          title: 'Phone Verification Code Sent',
          description: `A verification code has been sent to ${phone}. Check your SMS.`,
          duration: 10000,
        });
      }

      setStep('phone-code');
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

      // Verify phone code - pass userId to update database
      const isPhoneValid = await verifyPhoneOTP(phone, phoneCode, userId);

      if (!isPhoneValid) {
        toast({
          title: 'Error',
          description: 'Invalid phone verification code. Please try again.',
          variant: 'destructive',
        });
        setLoading(false);
        return;
      }

      // Update user's phone number in database
      await db.users.update(userId, { phone });

      toast({
        title: 'Success',
        description: 'Phone verified successfully! You are now fully verified.',
      });

      // Close dialog and call success handler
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

      const phoneResult = await sendPhoneOTPViaSMS(trimmedPhone);
      
      if (phoneResult.devMode) {
        setDevModeOtp(phoneResult.otp);
        console.log('%c📱 DEV MODE: Resent Phone OTP = ' + phoneResult.otp, 'color: #22C55E; font-weight: bold; font-size: 20px; background: #FEF3C7; padding: 8px 16px; border-radius: 4px');
        toast({
          title: '⚠️ DEV MODE - Code Resent',
          description: `Your new OTP code is: ${phoneResult.otp}`,
          duration: 60000, // Show for 60 seconds in dev mode
        });
      } else {
        setDevModeOtp(null);
        toast({
          title: 'Success',
          description: `Phone verification code has been resent to ${trimmedPhone}.`,
          duration: 10000,
        });
      }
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
          <DialogTitle>Verify Your Contact Information</DialogTitle>
          <DialogDescription>
            Please verify your email and phone number to continue
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Step 1: Phone Input */}
          {step === 'phone-input' && (
            <form onSubmit={handlePhoneSubmit} className="space-y-4">
              <Card className="p-4 bg-blue-50 border-blue-200">
                <p className="text-sm text-blue-800">
                  <strong>Step 1 of 3:</strong> Enter your phone number
                </p>
              </Card>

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
                  Enter a valid phone number. You'll receive a verification code.
                </p>
              </div>

              <div className="space-y-2">
                <Label className="text-sm text-muted-foreground">Email</Label>
                <div className="p-2 bg-gray-100 rounded text-sm">{userEmail}</div>
                <p className="text-xs text-muted-foreground">
                  A verification code will be sent to this email address
                </p>
              </div>

              <div className="bg-blue-50 border border-blue-300 p-3 rounded text-sm text-blue-800">
                <p className="font-semibold mb-1">💰 OTP Setup is FREE</p>
                <p className="text-xs">All phone and email verification through OTP is completely free. No charges will be applied to your account.</p>
              </div>

              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? 'Sending verification...' : 'Continue to Email Verification'}
              </Button>
            </form>
          )}

          {/* Step 2: Email OTP Verification */}
          {step === 'email-otp' && (
            <form onSubmit={handleEmailOtpSubmit} className="space-y-4">
              <Card className="p-4 bg-green-50 border-green-200">
                <p className="text-sm text-green-800">
                  <strong>Step 2 of 3:</strong> Verify your email
                </p>
              </Card>

              <div className="space-y-4">
                <div>
                  <Label htmlFor="emailCode" className="mb-3 block">Enter 6-Digit Email Verification Code</Label>
                  <p className="text-sm text-muted-foreground mb-3">
                    We've sent a 6-digit verification code to <strong>{userEmail}</strong>. Enter it below.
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
                
                <div className="bg-blue-50 border border-blue-200 p-3 rounded text-sm text-blue-700">
                  <p className="font-semibold mb-1">📧 Verification Sent:</p>
                  <p className="text-xs">• A 6-digit verification code has been sent to your email</p>
                  <p className="text-xs">• Check your inbox and spam folder</p>
                  <p className="text-xs">• Enter the code in the 6 boxes above to verify</p>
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

              <div className="bg-blue-50 border border-blue-300 p-3 rounded text-sm text-blue-800">
                <p className="font-semibold mb-1">💰 OTP Setup is FREE</p>
                <p className="text-xs">All phone and email verification through OTP is completely free. No charges will be applied to your account.</p>
              </div>

              <Button 
                type="submit" 
                className="w-full" 
                disabled={loading || emailOtpCode.length !== 6}
              >
                {loading ? 'Verifying...' : 'Verify Email & Continue'}
              </Button>

              <p className="text-xs text-muted-foreground text-center">
                {emailOtpCode.length > 0 && emailOtpCode.length < 6 ? `${6 - emailOtpCode.length} more digit${6 - emailOtpCode.length !== 1 ? 's' : ''} needed` : ''}
              </p>
            </form>
          )}

          {/* Step 3: Phone Code Verification */}
          {step === 'phone-code' && (
            <form onSubmit={handlePhoneCodeSubmit} className="space-y-4">
              <Card className="p-4 bg-purple-50 border-purple-200">
                <p className="text-sm text-purple-800">
                  <strong>Step 3 of 3:</strong> Verify your phone
                </p>
              </Card>

              <div className="space-y-4">
                <div>
                  <Label htmlFor="phoneCode" className="mb-3 block">Enter 6-Digit Verification Code</Label>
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
                
                {devModeOtp ? (
                  <div className="bg-yellow-50 border-2 border-yellow-400 p-4 rounded-lg text-sm text-yellow-800 shadow-md">
                    <p className="font-bold mb-2 text-base">⚠️ DEV MODE ACTIVE - SMS Not Configured</p>
                    <p className="text-xs mb-3">• Twilio is not set up, so SMS was not sent to your phone</p>
                    <div className="bg-yellow-100 border border-yellow-300 p-4 rounded-lg text-center mb-3">
                      <p className="text-xs text-yellow-700 mb-1">Your Phone Verification Code:</p>
                      <p className="text-3xl font-bold font-mono tracking-widest text-yellow-900">
                        {devModeOtp}
                      </p>
                    </div>
                    <p className="text-xs">• Copy this code and enter it in the boxes above</p>
                    <p className="text-xs mt-1">• This code is also visible in browser console (F12)</p>
                  </div>
                ) : (
                  <div className="bg-blue-50 border border-blue-200 p-3 rounded text-sm text-blue-700">
                    <p className="font-semibold mb-1">📱 Verification Sent:</p>
                    <p className="text-xs">• A 6-digit verification code has been sent to your phone via SMS</p>
                    <p className="text-xs">• Enter the code in the 6 boxes above to verify</p>
                  </div>
                )}
              </div>

              <div className="bg-blue-50 border border-blue-300 p-3 rounded text-sm text-blue-800">
                <p className="font-semibold mb-1">💰 OTP Setup is FREE</p>
                <p className="text-xs">All phone and email verification through OTP is completely free. No charges will be applied to your account.</p>
              </div>

              <div className="flex gap-2">
                <Button type="submit" className="flex-1" disabled={loading || phoneCode.length !== 6}>
                  {loading ? 'Verifying...' : 'Verify Phone'}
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