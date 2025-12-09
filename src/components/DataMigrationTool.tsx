import { useState } from 'react';
import { blink } from '@/lib/blink';
import { supabasePromise } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Progress } from '@/components/ui/progress';
import { ScrollArea } from '@/components/ui/scroll-area';
import { AlertCircle, CheckCircle, Database, Download, Upload, XCircle } from 'lucide-react';

interface MigrationLog {
  table: string;
  exported: number;
  imported: number;
  status: 'pending' | 'exporting' | 'importing' | 'success' | 'error';
  error?: string;
}

interface TableConfig {
  name: string;
  blinkName: string;
}

export function DataMigrationTool() {
  const [migrating, setMigrating] = useState(false);
  const [logs, setLogs] = useState<MigrationLog[]>([]);
  const [currentStep, setCurrentStep] = useState('');
  const [progress, setProgress] = useState(0);

  const tables: TableConfig[] = [
    { name: 'users', blinkName: 'users' },
    { name: 'donors', blinkName: 'donors' },
    { name: 'recipients', blinkName: 'recipients' },
    { name: 'hospitals', blinkName: 'hospitals' },
    { name: 'organ_matches', blinkName: 'organMatches' },
    { name: 'messages', blinkName: 'messages' },
    { name: 'notifications', blinkName: 'notifications' },
    { name: 'audit_logs', blinkName: 'auditLogs' }
  ];

  const toSnakeCase = (str: string): string => {
    return str.replace(/[A-Z]/g, letter => `_${letter.toLowerCase()}`);
  };

  const convertKeysToSnakeCase = (obj: any): any => {
    if (obj === null || obj === undefined) return obj;
    if (typeof obj !== 'object') return obj;
    if (Array.isArray(obj)) return obj.map(convertKeysToSnakeCase);

    const result: any = {};
    for (const [key, value] of Object.entries(obj)) {
      const snakeKey = toSnakeCase(key);
      result[snakeKey] = typeof value === 'object' ? convertKeysToSnakeCase(value) : value;
    }
    return result;
  };

  const exportFromBlink = async (tableName: string, blinkName: string): Promise<any[]> => {
    try {
      const table = (blink.db as any)[blinkName];
      if (!table || typeof table.list !== 'function') {
        throw new Error(`Table ${blinkName} not available in Blink SDK`);
      }

      console.log(`📤 Exporting from ${tableName}...`);
      const records = await table.list();
      console.log(`✅ Exported ${records.length} records from ${tableName}`);
      return records || [];
    } catch (error) {
      console.error(`❌ Error exporting from ${tableName}:`, error);
      throw error;
    }
  };

  const importToSupabase = async (tableName: string, records: any[]): Promise<number> => {
    if (records.length === 0) return 0;

    try {
      const supabase = await supabasePromise;
      if (!supabase) {
        throw new Error('Supabase not initialized');
      }

      console.log(`📥 Importing ${records.length} records to ${tableName}...`);
      const convertedRecords = records.map(convertKeysToSnakeCase);

      const batchSize = 100;
      let totalImported = 0;

      for (let i = 0; i < convertedRecords.length; i += batchSize) {
        const batch = convertedRecords.slice(i, i + batchSize);
        const batchNum = Math.floor(i / batchSize) + 1;
        const totalBatches = Math.ceil(convertedRecords.length / batchSize);
        console.log(`  Batch ${batchNum}/${totalBatches}: importing ${batch.length} records...`);

        const { data, error } = await supabase
          .from(tableName)
          .insert(batch)
          .select();

        if (error) {
          console.error(`  ⚠️ Batch error for ${tableName}:`, error.message);
          if (data) totalImported += data.length;
        } else {
          const batchCount = data?.length || batch.length;
          totalImported += batchCount;
          console.log(`  ✅ Batch imported: ${batchCount} records`);
        }
      }

      console.log(`✅ Imported ${totalImported} records to ${tableName}`);
      return totalImported;
    } catch (error) {
      console.error(`❌ Import error for ${tableName}:`, error);
      throw error;
    }
  };

  const migrateTable = async (tableConfig: TableConfig, index: number): Promise<MigrationLog> => {
    const log: MigrationLog = {
      table: tableConfig.name,
      exported: 0,
      imported: 0,
      status: 'exporting'
    };

    setLogs(prev => [...prev.slice(0, index), log, ...prev.slice(index + 1)]);

    try {
      setCurrentStep(`Exporting ${tableConfig.name}...`);
      const records = await exportFromBlink(tableConfig.name, tableConfig.blinkName);
      log.exported = records.length;
      log.status = 'importing';
      setLogs(prev => [...prev.slice(0, index), log, ...prev.slice(index + 1)]);

      if (records.length === 0) {
        log.status = 'success';
        setCurrentStep(`${tableConfig.name} is empty - skipped`);
        setLogs(prev => [...prev.slice(0, index), log, ...prev.slice(index + 1)]);
        return log;
      }

      setCurrentStep(`Importing ${records.length} records to ${tableConfig.name}...`);
      const imported = await importToSupabase(tableConfig.name, records);
      log.imported = imported;
      log.status = 'success';
      setLogs(prev => [...prev.slice(0, index), log, ...prev.slice(index + 1)]);

      return log;
    } catch (error: any) {
      log.status = 'error';
      log.error = error.message || 'Unknown error';
      setLogs(prev => [...prev.slice(0, index), log, ...prev.slice(index + 1)]);
      return log;
    }
  };

  const startMigration = async () => {
    setMigrating(true);
    setLogs(tables.map(table => ({
      table: table.name,
      exported: 0,
      imported: 0,
      status: 'pending'
    })));
    setProgress(0);

    try {
      for (let i = 0; i < tables.length; i++) {
        await migrateTable(tables[i], i);
        setProgress(((i + 1) / tables.length) * 100);
      }

      setCurrentStep('✅ Migration completed successfully!');
    } catch (error) {
      console.error('Migration error:', error);
      setCurrentStep('❌ Migration failed!');
    } finally {
      setMigrating(false);
    }
  };

  const getStatusIcon = (status: MigrationLog['status']) => {
    switch (status) {
      case 'success':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'error':
        return <XCircle className="h-4 w-4 text-red-500" />;
      case 'exporting':
        return <Download className="h-4 w-4 text-blue-500 animate-pulse" />;
      case 'importing':
        return <Upload className="h-4 w-4 text-purple-500 animate-pulse" />;
      default:
        return <Database className="h-4 w-4 text-gray-400" />;
    }
  };

  const totalExported = logs.reduce((sum, log) => sum + log.exported, 0);
  const totalImported = logs.reduce((sum, log) => sum + log.imported, 0);
  const successCount = logs.filter(log => log.status === 'success').length;
  const errorCount = logs.filter(log => log.status === 'error').length;

  return (
    <Card className="w-full max-w-4xl mx-auto">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Database className="h-6 w-6" />
          Data Migration: Blink → Supabase
        </CardTitle>
        <CardDescription>
          Migrate all data from Blink database to Supabase with automatic case conversion.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-6">
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            <strong>Important:</strong> Backup your Supabase data before proceeding. This will INSERT
            new records without replacing existing ones. Test in a development environment first.
          </AlertDescription>
        </Alert>

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <p className="text-sm font-medium">Migration Progress</p>
              <p className="text-xs text-muted-foreground">{currentStep || 'Ready to start'}</p>
            </div>
            <Button
              onClick={startMigration}
              disabled={migrating}
              size="lg"
            >
              {migrating ? 'Migrating...' : 'Start Migration'}
            </Button>
          </div>

          {migrating && (
            <Progress value={progress} className="h-2" />
          )}
        </div>

        {logs.length > 0 && (
          <>
            <div className="grid grid-cols-4 gap-4">
              <Card>
                <CardContent className="pt-6">
                  <div className="text-2xl font-bold">{totalExported}</div>
                  <p className="text-xs text-muted-foreground">Records Exported</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-6">
                  <div className="text-2xl font-bold">{totalImported}</div>
                  <p className="text-xs text-muted-foreground">Records Imported</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-6">
                  <div className="text-2xl font-bold text-green-600">{successCount}</div>
                  <p className="text-xs text-muted-foreground">Successful</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-6">
                  <div className="text-2xl font-bold text-red-600">{errorCount}</div>
                  <p className="text-xs text-muted-foreground">Failed</p>
                </CardContent>
              </Card>
            </div>

            <div className="space-y-2">
              <p className="text-sm font-medium">Migration Details</p>
              <ScrollArea className="h-[400px] rounded-md border p-4">
                <div className="space-y-2">
                  {logs.map((log, index) => (
                    <div
                      key={index}
                      className="flex items-center justify-between p-3 rounded-lg bg-muted/50"
                    >
                      <div className="flex items-center gap-3">
                        {getStatusIcon(log.status)}
                        <div>
                          <p className="text-sm font-medium">{log.table}</p>
                          {log.error && (
                            <p className="text-xs text-red-500">{log.error}</p>
                          )}
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-medium">
                          {log.imported}/{log.exported}
                        </p>
                        <p className="text-xs text-muted-foreground">records</p>
                      </div>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
