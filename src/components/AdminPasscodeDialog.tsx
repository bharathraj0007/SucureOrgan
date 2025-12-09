import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from './ui/dialog';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Alert, AlertDescription } from './ui/alert';
import { Lock, AlertCircle } from 'lucide-react';

interface AdminPasscodeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

// Admin passcode: 123456789012 (12 digits)
const ADMIN_PASSCODE = '123456789012';

export function AdminPasscodeDialog({
  open,
  onOpenChange,
  onSuccess,
}: AdminPasscodeDialogProps) {
  const [passcode, setPasscode] = useState('');
  const [error, setError] = useState('');
  const [attempts, setAttempts] = useState(0);

  const handlePasscodeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.replace(/\D/g, ''); // Only allow digits
    if (value.length <= 12) {
      setPasscode(value);
      setError('');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (passcode.length !== 12) {
      setError('Passcode must be exactly 12 digits');
      return;
    }

    if (passcode === ADMIN_PASSCODE) {
      setError('');
      setPasscode('');
      setAttempts(0);
      onSuccess();
      onOpenChange(false);
    } else {
      const newAttempts = attempts + 1;
      setAttempts(newAttempts);
      setError(
        `Invalid passcode. Attempt ${newAttempts}/3. Please contact the system administrator if you need access.`
      );
      setPasscode('');

      if (newAttempts >= 3) {
        setTimeout(() => {
          onOpenChange(false);
          setAttempts(0);
        }, 2000);
      }
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-3 mb-2">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10">
              <Lock className="h-6 w-6 text-destructive" />
            </div>
            <div>
              <DialogTitle>Admin Access Required</DialogTitle>
              <DialogDescription className="mt-1">
                Enter the 12-digit passcode to access the admin panel
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 mt-4">
          <div className="space-y-2">
            <Label htmlFor="passcode">Admin Passcode</Label>
            <Input
              id="passcode"
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              placeholder="Enter 12-digit passcode"
              value={passcode}
              onChange={handlePasscodeChange}
              maxLength={12}
              className="text-center text-lg tracking-widest font-mono"
              autoFocus
              disabled={attempts >= 3}
            />
            <p className="text-xs text-muted-foreground text-center">
              {passcode.length}/12 digits entered
            </p>
          </div>

          {error && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <div className="flex flex-col gap-2">
            <Button
              type="submit"
              className="w-full"
              disabled={passcode.length !== 12 || attempts >= 3}
            >
              {attempts >= 3 ? 'Access Denied' : 'Verify Passcode'}
            </Button>
            <Button
              type="button"
              variant="outline"
              className="w-full"
              onClick={() => {
                onOpenChange(false);
                setPasscode('');
                setError('');
                setAttempts(0);
              }}
            >
              Cancel
            </Button>
          </div>

          <div className="text-xs text-muted-foreground text-center pt-2">
            <p>For security purposes, you have 3 attempts.</p>
            <p className="mt-1">Contact the system administrator for assistance.</p>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
