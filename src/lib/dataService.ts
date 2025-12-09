/**
 * Data Service - Unified data access layer using Blink SDK
 * 
 * Provides consistent CRUD API for all database tables with proper
 * camelCase <-> snake_case conversion and error handling.
 */

import { blink } from './blink';

// Configuration
const DATA_SOURCE = 'blink';
console.log('🔧 Data Service initialized with Blink backend');

/**
 * Generic data service interface
 */
interface DataService {
  users: TableOperations;
  donors: TableOperations;
  recipients: TableOperations;
  hospitals: TableOperations;
  organMatches: TableOperations;
  messages: TableOperations;
  notifications: TableOperations;
  auditLogs: TableOperations;
  passwordResetTokens: TableOperations;
  emailVerificationTokens: TableOperations;
  magicLinkTokens: TableOperations;
}

interface TableOperations {
  list(options?: any): Promise<any[]>;
  create(data: any): Promise<any>;
  update(id: string, data: any): Promise<any>;
  delete(id: string): Promise<void>;
  // Helper functions used internally (exposed to satisfy implementation)
  filterResults?: (items: any[], whereClause: any) => any[];
  evaluateWhere?: (item: any, whereClause: any) => boolean;
  sortResults?: (items: any[], orderBy: any) => any[];
}

/**
 * Blink SDK implementation
 * 
 * The Blink SDK automatically handles camelCase <-> snake_case conversion,
 * so we don't need manual conversion functions.
 */
class BlinkDataService implements DataService {
  private createTableOps(tableName: string): TableOperations {
    return {
      async list(options?: any) {
        try {
          // Map our table names to Blink SDK table accessors
          const tableMap: Record<string, string> = {
            'users': 'users',
            'donors': 'donors',
            'recipients': 'recipients',
            'hospitals': 'hospitals',
            'organ_matches': 'organMatches',
            'messages': 'messages',
            'notifications': 'notifications',
            'audit_logs': 'auditLogs',
            'password_reset_tokens': 'passwordResetTokens',
            'email_verification_tokens': 'emailVerificationTokens',
            'magic_link_tokens': 'magicLinkTokens',
          };

          const blinkTableName = tableMap[tableName] as any;
          
          if (!blinkTableName) {
            throw new Error(`Unknown table: ${tableName}`);
          }

          // Access the Blink SDK table
          const table = (blink.db as any)[blinkTableName];
          
          if (!table) {
            throw new Error(`Table ${blinkTableName} not available in Blink SDK`);
          }

          // Blink SDK list() returns all records - filtering happens client-side
          // This avoids 500 errors from complex query syntax
          let results = await table.list();

          // Client-side filtering if where clause provided
          if (options?.where) {
            results = this.filterResults(results, options.where);
          }

          // Client-side sorting if orderBy provided
          if (options?.orderBy) {
            results = this.sortResults(results, options.orderBy);
          }

          // Client-side limiting if limit provided
          if (options?.limit) {
            results = results.slice(0, options.limit);
          }

          console.log(`✅ Fetched records from ${tableName}:`, results.length, 'records');
          return results;
        } catch (error) {
          console.error(`❌ DataService.list(${tableName}) failed:`, error);
          throw error;
        }
      },

      /**
       * Client-side filtering helper
       */
      filterResults(items: any[], whereClause: any): any[] {
        return items.filter(item => {
          return this.evaluateWhere(item, whereClause);
        });
      },

      /**
       * Recursively evaluate where clause
       */
      evaluateWhere(item: any, whereClause: any): boolean {
        // Handle AND operator
        if (whereClause.AND) {
          return whereClause.AND.every((clause: any) => this.evaluateWhere(item, clause));
        }

        // Handle OR operator
        if (whereClause.OR) {
          return whereClause.OR.some((clause: any) => this.evaluateWhere(item, clause));
        }

        // Handle simple field equality
        for (const [key, value] of Object.entries(whereClause)) {
          if (key === 'AND' || key === 'OR') continue;
          if (item[key] !== value) return false;
        }

        return true;
      },

      /**
       * Client-side sorting helper
       */
      sortResults(items: any[], orderBy: any): any[] {
        const [field, direction] = Object.entries(orderBy)[0] as [string, any];
        const isDesc = direction === 'desc';
        
        return items.sort((a, b) => {
          const aVal = a[field];
          const bVal = b[field];
          
          if (aVal < bVal) return isDesc ? 1 : -1;
          if (aVal > bVal) return isDesc ? -1 : 1;
          return 0;
        });
      },

      async create(data: any) {
        try {
          const tableMap: Record<string, string> = {
            'users': 'users',
            'donors': 'donors',
            'recipients': 'recipients',
            'hospitals': 'hospitals',
            'organ_matches': 'organMatches',
            'messages': 'messages',
            'notifications': 'notifications',
            'audit_logs': 'auditLogs',
            'password_reset_tokens': 'passwordResetTokens',
            'email_verification_tokens': 'emailVerificationTokens',
            'magic_link_tokens': 'magicLinkTokens',
          };

          const blinkTableName = tableMap[tableName] as any;
          
          if (!blinkTableName) {
            throw new Error(`Unknown table: ${tableName}`);
          }

          const table = (blink.db as any)[blinkTableName];
          
          if (!table) {
            throw new Error(`Table ${blinkTableName} not available in Blink SDK`);
          }

          // Ensure ID is provided
          const dataToInsert = {
            ...data,
            id: data.id || `${tableName}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
          };

          console.log(`📝 Creating ${tableName}:`, dataToInsert.id);

          // Blink SDK handles camelCase conversion automatically
          const result = await table.create(dataToInsert);

          console.log(`✅ Created ${tableName}:`, result.id);
          return result;
        } catch (error) {
          console.error(`❌ DataService.create(${tableName}) failed:`, error);
          throw error;
        }
      },

      async update(id: string, data: any) {
        try {
          const tableMap: Record<string, string> = {
            'users': 'users',
            'donors': 'donors',
            'recipients': 'recipients',
            'hospitals': 'hospitals',
            'organ_matches': 'organMatches',
            'messages': 'messages',
            'notifications': 'notifications',
            'audit_logs': 'auditLogs',
            'password_reset_tokens': 'passwordResetTokens',
            'email_verification_tokens': 'emailVerificationTokens',
            'magic_link_tokens': 'magicLinkTokens',
          };

          const blinkTableName = tableMap[tableName] as any;
          
          if (!blinkTableName) {
            throw new Error(`Unknown table: ${tableName}`);
          }

          const table = (blink.db as any)[blinkTableName];
          
          if (!table) {
            throw new Error(`Table ${blinkTableName} not available in Blink SDK`);
          }

          console.log(`📝 Updating ${tableName}:`, id);

          // Blink SDK handles camelCase conversion automatically
          const result = await table.update(id, data);

          console.log(`✅ Updated ${tableName}:`, id);
          return result;
        } catch (error) {
          console.error(`❌ DataService.update(${tableName}, ${id}) failed:`, error);
          throw error;
        }
      },

      async delete(id: string) {
        try {
          const tableMap: Record<string, string> = {
            'users': 'users',
            'donors': 'donors',
            'recipients': 'recipients',
            'hospitals': 'hospitals',
            'organ_matches': 'organMatches',
            'messages': 'messages',
            'notifications': 'notifications',
            'audit_logs': 'auditLogs',
            'password_reset_tokens': 'passwordResetTokens',
            'email_verification_tokens': 'emailVerificationTokens',
            'magic_link_tokens': 'magicLinkTokens',
          };

          const blinkTableName = tableMap[tableName] as any;
          
          if (!blinkTableName) {
            throw new Error(`Unknown table: ${tableName}`);
          }

          const table = (blink.db as any)[blinkTableName];
          
          if (!table) {
            throw new Error(`Table ${blinkTableName} not available in Blink SDK`);
          }

          console.log(`🗑️  Deleting ${tableName}:`, id);

          await table.delete(id);

          console.log(`✅ Deleted ${tableName}:`, id);
        } catch (error) {
          console.error(`❌ DataService.delete(${tableName}, ${id}) failed:`, error);
          throw error;
        }
      }
    };
  }

  users = this.createTableOps('users');
  donors = this.createTableOps('donors');
  recipients = this.createTableOps('recipients');
  hospitals = this.createTableOps('hospitals');
  organMatches = this.createTableOps('organ_matches');
  messages = this.createTableOps('messages');
  notifications = this.createTableOps('notifications');
  auditLogs = this.createTableOps('audit_logs');
  passwordResetTokens = this.createTableOps('password_reset_tokens');
  emailVerificationTokens = this.createTableOps('email_verification_tokens');
  magicLinkTokens = this.createTableOps('magic_link_tokens');
}

/**
 * Export the configured data service
 */
export const db: DataService = new BlinkDataService();

/**
 * Export the current data source for debugging
 */
export const currentDataSource = DATA_SOURCE;
