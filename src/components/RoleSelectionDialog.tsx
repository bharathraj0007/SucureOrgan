import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from './ui/dialog';
import { Button } from './ui/button';
import { Label } from './ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { blink } from '../lib/blink';
import { db } from '../lib/dataService';
import { useToast } from '../hooks/use-toast';

interface RoleSelectionDialogProps {
  open: boolean;
  userEmail: string;
  onRoleSelected: () => void;
}

export function RoleSelectionDialog({ open, userEmail, onRoleSelected }: RoleSelectionDialogProps) {
  const [role, setRole] = useState<'donor' | 'recipient' | 'admin'>('donor');
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      // Update the user's role in the database directly
      const me = await blink.auth.me();
      await db.users.update(me?.id || '', { role });

      toast({
        title: 'Success!',
        description: 'Your role has been set. Please refresh the page.',
      });

      // Force a page reload to refresh auth state
      setTimeout(() => {
        window.location.reload();
      }, 1000);
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to set role. Please try again.',
        variant: 'destructive',
      });
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={() => {}}>
      <DialogContent className="sm:max-w-md" onPointerDownOutside={(e) => e.preventDefault()} onEscapeKeyDown={(e) => e.preventDefault()}>
        <DialogHeader>
          <DialogTitle>Select Your Role</DialogTitle>
          <DialogDescription>
            Your account ({userEmail}) is missing a role assignment. Please select your role to continue.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="role">I am a</Label>
            <Select value={role} onValueChange={(value: 'donor' | 'recipient' | 'admin') => setRole(value)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="donor">Organ Donor</SelectItem>
                <SelectItem value="recipient">Organ Recipient</SelectItem>
                <SelectItem value="admin">Administrator</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? 'Saving...' : 'Continue'}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
