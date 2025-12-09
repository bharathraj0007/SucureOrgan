import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from './ui/dialog';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Alert, AlertDescription } from './ui/alert';
import { sendPasswordResetEmail } from '../lib/passwordResetService';
import { useToast } from '../hooks/use-toast';

interface ForgotPasswordDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onBack?: () => void;
}

export function ForgotPasswordDialog({ open, onOpenChange, onBack }: ForgotPasswordDialogProps) {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [resetSent, setResetSent] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const { toast } = useToast();

  const handleSendReset = async (e: React.FormEvent) => {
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

      // Send password reset email using our custom service
      // This generates a secure token, stores it, and sends an email
      const result = await sendPasswordResetEmail(trimmedEmail);

      if (result.success) {
        setResetSent(true);
        toast({
          title: 'Reset Link Sent! 📧',
          description: `Check your email at ${trimmedEmail} for a password reset link. The link expires in 24 hours.`,
        });
      } else {
        throw new Error(result.message);
      }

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
      console.error('Password reset error:', error);

      let errorMessage = 'Failed to send reset link. Please try again.';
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

  const handleResendReset = async () => {
    if (resendCooldown > 0) return;

    setLoading(true);
    try {
      const trimmedEmail = email.trim().toLowerCase();
      const result = await sendPasswordResetEmail(trimmedEmail);

      if (result.success) {
        toast({
          title: 'Reset Link Resent',
          description: 'Please check your email inbox.',
        });
      } else {
        throw new Error(result.message);
      }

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
      console.error('Resend reset error:', error);
      toast({
        title: 'Error',
        description: 'Failed to resend reset link. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setEmail('');
    setResetSent(false);
    setResendCooldown(0);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Reset Your Password</DialogTitle>
          <DialogDescription>
            {resetSent
              ? 'Check your email for the reset link'
              : 'Enter your email to receive a password reset link'}
          </DialogDescription>
        </DialogHeader>

        {!resetSent ? (
          <form onSubmit={handleSendReset} className="space-y-4">
            <Alert>
              <AlertDescription>
                We'll send you a secure link to reset your password. The link expires in 24 hours.
              </AlertDescription>
            </Alert>

            <div className="space-y-2">
              <Label htmlFor="reset-email">Email Address</Label>
              <Input
                id="reset-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder="you@example.com"
                autoFocus
              />
            </div>

            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? 'Sending...' : 'Send Reset Link'}
            </Button>

            <Button
              type="button"
              onClick={() => {
                handleClose();
                onBack?.();
              }}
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
                We've sent a password reset link to <strong>{email}</strong>.
                Click the link in your email to create a new password.
              </AlertDescription>
            </Alert>

            <div className="space-y-2">
              <Button
                onClick={handleResendReset}
                variant="outline"
                className="w-full"
                disabled={loading || resendCooldown > 0}
              >
                {resendCooldown > 0
                  ? `Resend in ${resendCooldown}s`
                  : loading
                  ? 'Sending...'
                  : 'Resend Reset Link'}
              </Button>

              <Button
                onClick={() => {
                  handleClose();
                  onBack?.();
                }}
                variant="ghost"
                className="w-full"
              >
                Back to Sign In
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
