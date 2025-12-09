/**
 * Data Migration Script: Blink Database → Supabase
 * 
 * This script migrates all data from Blink's SQLite database to Supabase PostgreSQL.
 * It handles all tables and preserves data integrity and relationships.
 * 
 * USAGE:
 * npm run migrate:blink-to-supabase
 * 
 * IMPORTANT:
 * - Backup Supabase data before running (if any exists)
 * - This script will INSERT data (not replace existing)
 * - Run in development environment first
 */

import { blink } from '../src/lib/blink';
import { supabasePromise } from '../src/lib/supabase';

// Migration report
interface MigrationReport {
  table: string;
  recordsExported: number;
  recordsImported: number;
  errors: string[];
  status: 'success' | 'partial' | 'failed';
}

const migrationReport: MigrationReport[] = [];

/**
 * Helper to log migration progress
 */
function logProgress(message: string, type: 'info' | 'success' | 'error' | 'warning' = 'info') {
  const prefix = {
    info: '📋',
    success: '✅',
    error: '❌',
    warning: '⚠️'
  }[type];
  console.log(`${prefix} ${message}`);
}

/**
 * Export data from Blink database
 */
async function exportFromBlink(tableName: string): Promise<any[]> {
  try {
    logProgress(`Exporting data from Blink table: ${tableName}`, 'info');
    
    // Use Blink SDK to fetch all records from the table
    const records = await (blink.db as any)[tableName].list({ limit: 10000 });
    
    logProgress(`Exported ${records.length} records from ${tableName}`, 'success');
    return records;
  } catch (error) {
    logProgress(`Failed to export from ${tableName}: ${error}`, 'error');
    return [];
  }
}

/**
 * Import data to Supabase
 */
async function importToSupabase(tableName: string, records: any[]): Promise<number> {
  if (records.length === 0) {
    logProgress(`No records to import for ${tableName}`, 'warning');
    return 0;
  }

  try {
    const supabase = await supabasePromise;
    if (!supabase) {
      throw new Error('Supabase client not initialized');
    }

    logProgress(`Importing ${records.length} records to Supabase table: ${tableName}`, 'info');

    // Convert camelCase to snake_case for PostgreSQL
    const convertedRecords = records.map(record => convertToSnakeCase(record));

    // Insert in batches of 100 to avoid payload size limits
    const batchSize = 100;
    let totalImported = 0;
    const errors: string[] = [];

    for (let i = 0; i < convertedRecords.length; i += batchSize) {
      const batch = convertedRecords.slice(i, i + batchSize);
      
      const { data, error } = await supabase
        .from(tableName)
        .insert(batch)
        .select();

      if (error) {
        logProgress(`Batch ${Math.floor(i / batchSize) + 1} error: ${error.message}`, 'error');
        errors.push(`Batch ${Math.floor(i / batchSize) + 1}: ${error.message}`);
        // Continue with next batch despite errors
      } else {
        totalImported += data?.length || batch.length;
        logProgress(`Batch ${Math.floor(i / batchSize) + 1} imported: ${data?.length || batch.length} records`, 'success');
      }
    }

    return totalImported;
  } catch (error) {
    logProgress(`Failed to import to ${tableName}: ${error}`, 'error');
    throw error;
  }
}

/**
 * Convert camelCase object keys to snake_case for PostgreSQL
 */
function convertToSnakeCase(obj: any): any {
  if (obj === null || obj === undefined) return obj;
  if (typeof obj !== 'object') return obj;
  if (Array.isArray(obj)) return obj.map(convertToSnakeCase);

  const converted: any = {};
  for (const [key, value] of Object.entries(obj)) {
    const snakeKey = key.replace(/[A-Z]/g, letter => `_${letter.toLowerCase()}`);
    converted[snakeKey] = typeof value === 'object' ? convertToSnakeCase(value) : value;
  }
  return converted;
}

/**
 * Migrate a single table
 */
async function migrateTable(tableName: string): Promise<MigrationReport> {
  const report: MigrationReport = {
    table: tableName,
    recordsExported: 0,
    recordsImported: 0,
    errors: [],
    status: 'failed'
  };

  try {
    // Step 1: Export from Blink
    const records = await exportFromBlink(tableName);
    report.recordsExported = records.length;

    if (records.length === 0) {
      report.status = 'success';
      logProgress(`Table ${tableName} is empty - skipping`, 'warning');
      return report;
    }

    // Step 2: Import to Supabase
    const imported = await importToSupabase(tableName, records);
    report.recordsImported = imported;

    // Step 3: Determine status
    if (imported === records.length) {
      report.status = 'success';
      logProgress(`✅ Successfully migrated ${tableName}: ${imported}/${records.length} records`, 'success');
    } else if (imported > 0) {
      report.status = 'partial';
      report.errors.push(`Only ${imported}/${records.length} records imported`);
      logProgress(`⚠️ Partially migrated ${tableName}: ${imported}/${records.length} records`, 'warning');
    } else {
      report.status = 'failed';
      report.errors.push('No records imported');
      logProgress(`❌ Failed to migrate ${tableName}`, 'error');
    }

    return report;
  } catch (error) {
    report.errors.push(String(error));
    logProgress(`❌ Error migrating ${tableName}: ${error}`, 'error');
    return report;
  }
}

/**
 * Main migration function
 */
async function migrateAllData() {
  console.log('\n🚀 Starting Data Migration: Blink DB → Supabase\n');
  console.log('=' .repeat(60));

  // Tables to migrate (in order to preserve foreign key relationships)
  const tables = [
    'users',
    'donors',
    'recipients',
    'organ_matches',
    'messages',
    'notifications',
    'audit_logs',
    'email_verification_tokens',
    'magic_link_tokens',
    'password_reset_tokens'
  ];

  // Migrate each table
  for (const table of tables) {
    console.log('\n' + '-'.repeat(60));
    const report = await migrateTable(table);
    migrationReport.push(report);
    await new Promise(resolve => setTimeout(resolve, 500)); // Small delay between tables
  }

  // Print final report
  console.log('\n\n' + '='.repeat(60));
  console.log('📊 MIGRATION REPORT');
  console.log('='.repeat(60) + '\n');

  let totalExported = 0;
  let totalImported = 0;
  let successCount = 0;
  let failedCount = 0;

  migrationReport.forEach(report => {
    totalExported += report.recordsExported;
    totalImported += report.recordsImported;
    if (report.status === 'success') successCount++;
    if (report.status === 'failed') failedCount++;

    const statusIcon = {
      success: '✅',
      partial: '⚠️',
      failed: '❌'
    }[report.status];

    console.log(`${statusIcon} ${report.table.padEnd(25)} ${report.recordsImported}/${report.recordsExported} records`);
    if (report.errors.length > 0) {
      report.errors.forEach(err => console.log(`   └─ Error: ${err}`));
    }
  });

  console.log('\n' + '-'.repeat(60));
  console.log(`Total Records Exported: ${totalExported}`);
  console.log(`Total Records Imported: ${totalImported}`);
  console.log(`Success Rate: ${totalExported > 0 ? Math.round((totalImported / totalExported) * 100) : 0}%`);
  console.log(`Tables Successful: ${successCount}/${tables.length}`);
  console.log(`Tables Failed: ${failedCount}/${tables.length}`);
  console.log('='.repeat(60) + '\n');

  if (totalImported === totalExported && totalExported > 0) {
    console.log('🎉 Migration completed successfully!\n');
  } else if (totalImported > 0) {
    console.log('⚠️ Migration completed with some issues. Please review the report above.\n');
  } else {
    console.log('❌ Migration failed. Please check the errors above.\n');
  }
}

// Run migration
migrateAllData().catch(error => {
  console.error('💥 Fatal error during migration:', error);
  process.exit(1);
});
