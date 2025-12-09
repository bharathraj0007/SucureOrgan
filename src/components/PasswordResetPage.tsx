import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Alert, AlertDescription } from './ui/alert';
import { verifyPasswordResetToken, resetPasswordWithToken } from '../lib/passwordResetService';
import { useToast } from '../hooks/use-toast';

export function PasswordResetPage() {
  const [token, setToken] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [validatingToken, setValidatingToken] = useState(true);
  const [tokenValid, setTokenValid] = useState(false);
  const [resetSuccess, setResetSuccess] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    // Extract token from URL and validate it
    const validateToken = async () => {
      const urlParams = new URLSearchParams(window.location.search);
      let resetToken = urlParams.get('reset_token');

      console.log('🔍 Checking for password reset token in URL...');
      
      if (!resetToken) {
        console.log('❌ No reset token found in URL');
        toast({
          title: 'Invalid Reset Link',
          description: 'No reset token found. Please request a new password reset link.',
          variant: 'destructive',
        });
        setValidatingToken(false);
        // Redirect after showing message
        setTimeout(() => {
          window.location.href = '/';
        }, 2000);
        return;
      }
      
      // Decode URL-encoded token
      try {
        resetToken = decodeURIComponent(resetToken);
        console.log('✅ Token decoded successfully, length:', resetToken.length);
      } catch (e) {
        console.log('ℹ️ Token was not URL encoded');
      }
      
      setToken(resetToken);
      
      // Verify the token is valid
      try {
        const verification = await verifyPasswordResetToken(resetToken);
        if (verification.valid) {
          setTokenValid(true);
          console.log('✅ Password reset token is valid');
        } else {
          toast({
            title: 'Invalid or Expired Link',
            description: verification.message,
            variant: 'destructive',
          });
          setTimeout(() => {
            window.location.href = '/';
          }, 3000);
        }
      } catch (error) {
        console.error('Token validation error:', error);
        toast({
          title: 'Error',
          description: 'Failed to validate reset link. Please try again.',
          variant: 'destructive',
        });
      } finally {
        setValidatingToken(false);
      }
    };
    
    validateToken();
  }, [toast]);

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!token) {
      toast({
        title: 'Error',
        description: 'Reset token not found. Please try again.',
        variant: 'destructive',
      });
      return;
    }

    if (newPassword !== confirmPassword) {
      toast({
        title: 'Error',
        description: 'Passwords do not match.',
        variant: 'destructive',
      });
      return;
    }

    if (newPassword.length < 8) {
      toast({
        title: 'Error',
        description: 'Password must be at least 8 characters long.',
        variant: 'destructive',
      });
      return;
    }

    setLoading(true);
    try {
      // Use our custom service to reset password with token
      const result = await resetPasswordWithToken(token, newPassword);

      if (result.success) {
        setResetSuccess(true);
        toast({
          title: 'Password Reset Successful!',
          description: 'Your password has been updated. You can now sign in with your new password.',
        });

        // Redirect to sign-in after 2 seconds
        setTimeout(() => {
          window.location.href = '/';
        }, 2000);
      } else {
        throw new Error(result.message);
      }
    } catch (error: any) {
      console.error('Password reset error:', error);
      let errorMessage = 'Failed to reset password. Please try again.';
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

  if (validatingToken || !token) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle>Validating Reset Link...</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
              <p className="text-muted-foreground">Please wait while we validate your reset link...</p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!tokenValid) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle>Invalid Reset Link</CardTitle>
          </CardHeader>
          <CardContent>
            <Alert variant="destructive">
              <AlertDescription>
                This password reset link is invalid or has expired. Please request a new one.
              </AlertDescription>
            </Alert>
            <Button
              onClick={() => { window.location.href = '/'; }}
              className="w-full mt-4"
            >
              Back to Home
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Reset Your Password</CardTitle>
          <CardDescription>
            {resetSuccess
              ? 'Password has been reset successfully!'
              : 'Enter your new password below'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {resetSuccess ? (
            <div className="space-y-4">
              <Alert>
                <AlertDescription>
                  ✅ Your password has been reset successfully. Redirecting to sign-in page...
                </AlertDescription>
              </Alert>
              <Button
                onClick={() => { window.location.href = '/'; }}
                className="w-full"
              >
                Back to Sign In
              </Button>
            </div>
          ) : (
            <form onSubmit={handleResetPassword} className="space-y-4">
              <Alert>
                <AlertDescription>
                  This link will expire in 24 hours. Please set a strong password with at least 8 characters.
                </AlertDescription>
              </Alert>

              <div className="space-y-2">
                <Label htmlFor="new-password">New Password</Label>
                <Input
                  id="new-password"
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                  placeholder="••••••••"
                  minLength={8}
                  autoFocus
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="confirm-password">Confirm Password</Label>
                <Input
                  id="confirm-password"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  placeholder="••••••••"
                  minLength={8}
                />
              </div>

              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? 'Resetting...' : 'Reset Password'}
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
