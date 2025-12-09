import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogHeader, AlertDialogTitle } from './ui/alert-dialog';
import { AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';

interface MigrationConfirmationDialogProps {
  open: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  isLoading?: boolean;
}

export function MigrationConfirmationDialog({
  open,
  onConfirm,
  onCancel,
  isLoading = false,
}: MigrationConfirmationDialogProps) {
  return (
    <AlertDialog open={open}>
      <AlertDialogContent className="max-w-md">
        <AlertDialogHeader>
          <div className="flex items-center gap-3">
            {isLoading ? (
              <Loader2 className="h-5 w-5 text-primary animate-spin" />
            ) : (
              <AlertCircle className="h-5 w-5 text-primary" />
            )}
            <AlertDialogTitle>
              {isLoading ? 'Initializing Database' : 'Initialize Database Migrations'}
            </AlertDialogTitle>
          </div>
          <AlertDialogDescription className="mt-4 space-y-4">
            <p className="text-sm">
              The application detected that database migrations need to be executed to set up the Organ Donation Management System.
            </p>
            
            <div className="bg-secondary/50 p-3 rounded-lg space-y-3 text-sm">
              <p className="font-semibold text-secondary-foreground">Migrations will:</p>
              <div className="space-y-2 ml-2">
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-600 flex-shrink-0 mt-0.5" />
                  <span className="text-secondary-foreground/80">Create database tables (users, donors, recipients, etc.)</span>
                </div>
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-600 flex-shrink-0 mt-0.5" />
                  <span className="text-secondary-foreground/80">Enable Row Level Security (RLS) policies</span>
                </div>
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-600 flex-shrink-0 mt-0.5" />
                  <span className="text-secondary-foreground/80">Set up proper data access controls and indexes</span>
                </div>
              </div>
            </div>
            
            <div className="bg-blue-50 border border-blue-200 p-3 rounded-lg text-xs text-blue-900">
              <p className="font-semibold mb-1">ℹ️ One-time operation</p>
              <p>This runs only once. Future app starts will skip already-executed migrations and load faster.</p>
            </div>

            {isLoading && (
              <div className="bg-amber-50 border border-amber-200 p-3 rounded-lg text-xs text-amber-900">
                <p className="flex items-center gap-2">
                  <Loader2 className="h-3 w-3 animate-spin" />
                  <span>Executing migrations... This may take a moment.</span>
                </p>
              </div>
            )}
          </AlertDialogDescription>
        </AlertDialogHeader>
        
        <div className="flex gap-3 justify-end pt-4">
          <AlertDialogCancel 
            onClick={onCancel} 
            disabled={isLoading}
            className="text-sm"
          >
            {isLoading ? 'Processing...' : 'Skip for Now'}
          </AlertDialogCancel>
          <AlertDialogAction 
            onClick={onConfirm} 
            disabled={isLoading} 
            className="bg-primary hover:bg-primary/90 text-sm"
          >
            {isLoading ? (
              <span className="flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin" />
                Running...
              </span>
            ) : (
              'Run Migrations'
            )}
          </AlertDialogAction>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  );
}
