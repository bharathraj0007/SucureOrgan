import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from './ui/dialog';
import { Button } from './ui/button';
import { Label } from './ui/label';
import { Card } from './ui/card';
import { useToast } from '../hooks/use-toast';
import { InputOTP, InputOTPGroup, InputOTPSlot } from './ui/input-otp';
import { sendEmailVerificationCode, verifyEmailCode, markEmailVerified } from '../lib/verificationService';
import { db } from '../lib/dataService';

interface EmailOTPVerificationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  userId: string;
  userEmail: string;
  onSuccess: () => void;
}

export function EmailOTPVerificationDialog({
  open,
  onOpenChange,
  userId,
  userEmail,
  onSuccess,
}: EmailOTPVerificationDialogProps) {
  const [otpCode, setOtpCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [timer, setTimer] = useState(0);
  const { toast } = useToast();

  // Timer for resend OTP button
  useEffect(() => {
    if (timer > 0) {
      const interval = setInterval(() => setTimer((t) => t - 1), 1000);
      return () => clearInterval(interval);
    }
  }, [timer]);

  // Send OTP when dialog opens
  useEffect(() => {
    if (open && userEmail) {
      handleSendOTP();
    }
  }, [open, userEmail]);

  const handleSendOTP = async () => {
    setLoading(true);
    try {
      await sendEmailVerificationCode(userEmail);
      
      toast({
        title: 'OTP Sent!',
        description: `A 6-digit verification code has been sent to ${userEmail}. Check your inbox and spam folder.`,
        duration: 10000,
      });
      
      setTimer(60); // Set cooldown for 60 seconds
    } catch (error: any) {
      console.error('Error sending email OTP:', error);
      toast({
        title: 'Error',
        description: error?.message || 'Failed to send verification code. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOTP = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (!otpCode || otpCode.length !== 6) {
        toast({
          title: 'Error',
          description: 'Please enter a valid 6-digit code.',
          variant: 'destructive',
        });
        setLoading(false);
        return;
      }

      // Verify the OTP code
      const isValid = verifyEmailCode(userEmail, otpCode);

      if (!isValid) {
        toast({
          title: 'Invalid Code',
          description: 'The verification code is incorrect or has expired. Please try again.',
          variant: 'destructive',
        });
        setLoading(false);
        setOtpCode(''); // Clear the input
        return;
      }

      // Mark email as verified in database
      await markEmailVerified(userId, userEmail);

      // Update user's approval status (email_verified = 1 means approved)
      await db.users.update(userId, {
        emailVerified: 1,
      });

      console.log('✅ Email verified and user approved for:', userEmail);

      toast({
        title: 'Success!',
        description: 'Your email has been verified. You are now approved to access the system.',
      });

      // Close dialog and call success handler
      onOpenChange(false);
      onSuccess();
    } catch (error: any) {
      console.error('Error verifying email OTP:', error);
      toast({
        title: 'Error',
        description: error?.message || 'Failed to verify code. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleResendOTP = async () => {
    if (timer > 0) return;
    
    setOtpCode(''); // Clear current input
    await handleSendOTP();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Verify Your Email Address</DialogTitle>
          <DialogDescription>
            Enter the 6-digit code sent to your email to complete verification
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleVerifyOTP} className="space-y-4">
          <Card className="p-4 bg-blue-50 border-blue-200">
            <p className="text-sm text-blue-800">
              <strong>📧 Verification Required:</strong> Check your email for the verification code
            </p>
          </Card>

          <div className="space-y-4">
            <div>
              <Label htmlFor="otpCode" className="mb-3 block">Enter 6-Digit Verification Code</Label>
              <p className="text-sm text-muted-foreground mb-3">
                We've sent a 6-digit code to <strong>{userEmail}</strong>
              </p>
              <div className="flex justify-center">
                <InputOTP
                  id="otpCode"
                  maxLength={6}
                  value={otpCode}
                  onChange={setOtpCode}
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
            
            <div className="bg-green-50 border border-green-200 p-3 rounded text-sm text-green-700">
              <p className="font-semibold mb-1">✅ What happens after verification?</p>
              <p className="text-xs">• Your email will be marked as verified</p>
              <p className="text-xs">• Your account will be approved automatically</p>
              <p className="text-xs">• You'll gain full access to the system</p>
            </div>

            <div className="bg-yellow-50 border border-yellow-200 p-3 rounded text-sm text-yellow-700">
              <p className="font-semibold mb-1">💡 Tips:</p>
              <p className="text-xs">• Check your spam/junk folder if you don't see the email</p>
              <p className="text-xs">• The code expires in 10 minutes</p>
              <p className="text-xs">• You have 5 attempts to enter the correct code</p>
            </div>

            <div className="bg-blue-50 border border-blue-300 p-3 rounded text-sm text-blue-800">
              <p className="font-semibold mb-1">💰 OTP Setup is FREE</p>
              <p className="text-xs">All email verification through OTP is completely free. No charges will be applied to your account.</p>
            </div>
          </div>

          <div className="flex gap-2">
            <Button 
              type="submit" 
              className="flex-1" 
              disabled={loading || otpCode.length !== 6}
            >
              {loading ? 'Verifying...' : 'Verify & Approve'}
            </Button>
            <Button
              type="button"
              variant="outline"
              className="flex-1"
              onClick={handleResendOTP}
              disabled={timer > 0 || loading}
            >
              {timer > 0 ? `Resend in ${timer}s` : 'Resend Code'}
            </Button>
          </div>

          {otpCode.length > 0 && otpCode.length < 6 && (
            <p className="text-xs text-muted-foreground text-center">
              {6 - otpCode.length} more digit{6 - otpCode.length !== 1 ? 's' : ''} needed
            </p>
          )}
        </form>
      </DialogContent>
    </Dialog>
  );
}