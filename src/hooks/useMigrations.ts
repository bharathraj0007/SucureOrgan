/**
 * Hook for managing automatic migrations with user confirmation
 * 
 * Usage in components:
 * const { migrationStatus, isMigrating, showConfirmation, confirmMigration, skipMigrations } = useMigrations();
 */

import { useState, useEffect } from 'react';
import { runMigrations, checkMigrationStatus } from '../lib/migrations';

export interface MigrationStatus {
  success: boolean;
  executedCount: number;
  totalCount: number;
  errors: string[];
}

export function useMigrations() {
  const [migrationStatus, setMigrationStatus] = useState<MigrationStatus | null>(null);
  const [isMigrating, setIsMigrating] = useState(false);
  const [hasChecked, setHasChecked] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [migrationCompleted, setMigrationCompleted] = useState(false);

  useEffect(() => {
    async function checkMigrations() {
      try {
        console.log('[useMigrations] Checking migration status...');
        
        // Check if migrations are needed
        const status = await checkMigrationStatus();
        
        if (status.migrationsNeeded.length > 0 && !migrationCompleted) {
          console.log('[useMigrations] 📋 Migrations needed:', status.migrationsNeeded);
          // Show confirmation dialog instead of auto-running
          setShowConfirmation(true);
        } else {
          console.log('[useMigrations] ✅ All migrations already executed or none needed');
          setHasChecked(true);
        }
      } catch (error) {
        console.error('[useMigrations] ❌ Migration check failed:', error);
        setHasChecked(true);
      }
    }

    checkMigrations();
  }, [migrationCompleted]);

  const confirmMigration = async () => {
    try {
      console.log('[useMigrations] User confirmed - starting migrations...');
      setIsMigrating(true);
      setShowConfirmation(false);
      
      // Run migrations
      const result = await runMigrations();
      setMigrationStatus(result);
      setMigrationCompleted(true);
      
      if (result.success) {
        console.log('[useMigrations] ✅ Migrations completed successfully');
      } else if (result.errors.length > 0) {
        console.warn('[useMigrations] ⚠️ Some migrations need attention:', result.errors);
      }
    } catch (error) {
      console.error('[useMigrations] ❌ Migration execution failed:', error);
      setMigrationStatus({
        success: false,
        executedCount: 0,
        totalCount: 0,
        errors: [error instanceof Error ? error.message : String(error)],
      });
    } finally {
      setIsMigrating(false);
      setHasChecked(true);
    }
  };

  const skipMigrations = () => {
    console.log('[useMigrations] User skipped migrations for now');
    setShowConfirmation(false);
    setHasChecked(true);
    setMigrationCompleted(true);
  };

  return {
    migrationStatus,
    isMigrating,
    hasChecked,
    showConfirmation,
    confirmMigration,
    skipMigrations,
    checkMigrationStatus,
  };
}

/**
 * Hook for checking if app is ready (migrations done + auth initialized)
 */
export function useAppReady(authLoading: boolean) {
  const { isMigrating } = useMigrations();
  
  const isReady = !authLoading && !isMigrating;
  
  return { isReady, isMigrating, authLoading };
}
