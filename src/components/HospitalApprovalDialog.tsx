import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from './ui/dialog';
import { Button } from './ui/button';
import { Textarea } from './ui/textarea';
import { Label } from './ui/label';
import { Alert, AlertDescription } from './ui/alert';
import { AlertCircle, CheckCircle2, XCircle } from 'lucide-react';

interface Hospital {
  id: string;
  hospitalName: string;
  location: string;
  contactPerson: string;
  contactEmail: string;
  contactPhone: string;
}

interface HospitalApprovalDialogProps {
  hospital: Hospital | null;
  isOpen: boolean;
  mode: 'approve' | 'reject' | null;
  onClose: () => void;
  onConfirm: (hospitalId: string, notes: string) => Promise<void>;
  isLoading?: boolean;
}

export function HospitalApprovalDialog({
  hospital,
  isOpen,
  mode,
  onClose,
  onConfirm,
  isLoading = false,
}: HospitalApprovalDialogProps) {
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) setNotes('');
  }, [isOpen]);

  const handleConfirm = async () => {
    if (!hospital) return;
    setSubmitting(true);
    try {
      await onConfirm(hospital.id, notes);
      setNotes('');
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = () => {
    setNotes('');
    onClose();
  };

  if (!hospital || !mode) return null;

  const isApprove = mode === 'approve';
  const title = isApprove ? 'Approve Hospital Registration' : 'Reject Hospital Registration';
  const description = isApprove
    ? 'Approve this hospital registration and grant them access to the system.'
    : 'Reject this hospital registration and notify them of the decision.';

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[520px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {isApprove ? (
              <CheckCircle2 className="h-5 w-5 text-green-600" />
            ) : (
              <XCircle className="h-5 w-5 text-red-600" />
            )}
            {title}
          </DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <Alert className="border-blue-200 bg-blue-50 dark:bg-blue-950 dark:border-blue-800">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              <div className="space-y-2">
                <div>
                  <p className="text-sm font-semibold">{hospital.hospitalName}</p>
                  <p className="text-xs text-muted-foreground">{hospital.location}</p>
                </div>
                <div className="text-xs space-y-1">
                  <p>
                    <span className="font-medium">Contact:</span> {hospital.contactPerson}
                  </p>
                  <p>
                    <span className="font-medium">Email:</span> {hospital.contactEmail}
                  </p>
                  <p>
                    <span className="font-medium">Phone:</span> {hospital.contactPhone}
                  </p>
                </div>
              </div>
            </AlertDescription>
          </Alert>

          <div className="space-y-2">
            <Label htmlFor="notes">{isApprove ? 'Approval Notes (Optional)' : 'Reason for Rejection *'}</Label>
            <Textarea
              id="notes"
              placeholder={
                isApprove
                  ? 'Add any notes about this approval...'
                  : 'Please provide a detailed reason for rejecting this hospital registration...'
              }
              value={notes}
              onChange={(e) => setNotes((e.target as HTMLTextAreaElement).value)}
              className="h-24"
              disabled={submitting}
            />
            <p className="text-xs text-muted-foreground">
              {isApprove
                ? 'These notes will be logged in audit records.'
                : 'The hospital will receive this reason in their notification (if configured).'}
            </p>
          </div>

          {!isApprove && !notes.trim() && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                Please provide a reason for rejection. This will be recorded in the audit log.
              </AlertDescription>
            </Alert>
          )}
        </div>

        <DialogFooter className="flex gap-2">
          <Button variant="outline" onClick={handleClose} disabled={submitting}>
            Cancel
          </Button>

          <Button onClick={handleConfirm} disabled={submitting || (!isApprove && !notes.trim())} variant={isApprove ? 'default' : 'destructive'}>
            {submitting ? (isApprove ? 'Approving...' : 'Rejecting...') : isApprove ? 'Approve Hospital' : 'Reject Hospital'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
