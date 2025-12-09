/**
 * Authentication Switcher
 * 
 * This utility allows you to easily switch between:
 * 1. Blink SDK authentication (default)
 * 2. Direct Supabase authentication
 * 
 * To switch authentication backends, update the AUTH_MODE constant below.
 */

import { blink } from './blink';
import { supabasePromise, onSupabaseAuthStateChange } from './supabase';

/**
 * Authentication Mode Configuration
 * 
 * Options:
 * - 'blink': Use Blink SDK for authentication (default)
 * - 'supabase': Use direct Supabase authentication
 */
export const AUTH_MODE: 'blink' | 'supabase' = 'blink';

/**
 * Unified Auth Interface
 * This provides a consistent API regardless of which auth backend you use
 */
export const auth = {
  /**
   * Sign in with email and password
   */
  async signIn(email: string, password: string) {
    if (AUTH_MODE === 'blink') {
      return await blink.auth.signInWithEmail(email, password);
    } else {
      const client = await supabasePromise;
      if (!client) throw new Error('Supabase client not initialized');
      const { data, error } = await client.auth.signInWithPassword({
        email,
        password,
      });
      if (error) throw error;
      return data.user;
    }
  },

  /**
   * Sign up with email and password
   */
  async signUp(email: string, password: string, additionalData?: any) {
    if (AUTH_MODE === 'blink') {
      return await blink.auth.signUp({
        email,
        password,
        ...additionalData,
      });
    } else {
      const client = await supabasePromise;
      if (!client) throw new Error('Supabase client not initialized');
      const { data, error } = await client.auth.signUp({
        email,
        password,
        options: {
          data: additionalData,
        },
      });
      if (error) throw error;
      return data.user;
    }
  },

  /**
   * Sign out
   */
  async signOut() {
    if (AUTH_MODE === 'blink') {
      return await blink.auth.logout();
    } else {
      const client = await supabasePromise;
      if (!client) throw new Error('Supabase client not initialized');
      const { error } = await client.auth.signOut();
      if (error) throw error;
    }
  },

  /**
   * Get current user
   */
  async getCurrentUser() {
    if (AUTH_MODE === 'blink') {
      return await blink.auth.me();
    } else {
      const client = await supabasePromise;
      if (!client) throw new Error('Supabase client not initialized');
      const { data, error } = await client.auth.getUser();
      if (error) throw error;
      return data.user;
    }
  },

  /**
   * Listen to auth state changes
   */
  onAuthStateChange(callback: (user: any) => void) {
    if (AUTH_MODE === 'blink') {
      return blink.auth.onAuthStateChanged((state) => {
        callback(state.user);
      });
    } else {
      return onSupabaseAuthStateChange(callback);
    }
  },

  /**
   * Get the current authentication mode
   */
  getMode() {
    return AUTH_MODE;
  },

  /**
   * Get connection info
   */
  getConnectionInfo() {
    if (AUTH_MODE === 'blink') {
      return {
        mode: 'blink',
        projectId: 'online-secure-organ-donation-management-system-87lrtq0t',
      };
    } else {
      const supabaseUrl = (import.meta as any).env?.VITE_SUPABASE_URL || '';
      const projectId = supabaseUrl.match(/https:\/\/([^.]+)/)?.[1] || 'unknown';
      return {
        mode: 'supabase',
        projectId,
        url: supabaseUrl,
      };
    }
  },
};

/**
 * Database access helper
 */
export const db = {
  /**
   * Get database client based on auth mode
   */
  getClient() {
    if (AUTH_MODE === 'blink') {
      return blink.db;
    } else {
      return supabasePromise; // returns a Promise that resolves to the client
    }
  },

  /**
   * Query helper for consistent API
   */
  async query(table: string, options?: any) {
    if (AUTH_MODE === 'blink') {
      return await blink.db[table].list(options);
    } else {
      const client = await supabasePromise;
      if (!client) throw new Error('Supabase client not initialized');
      let query: any = client.from(table).select('*');
      
      if (options?.where) {
        Object.entries(options.where).forEach(([key, value]) => {
          query = query.eq(key, value);
        });
      }
      
      if (options?.orderBy) {
        const [column, direction] = Object.entries(options.orderBy)[0];
        query = query.order(column as string, { ascending: direction === 'asc' });
      }
      
      if (options?.limit) {
        query = query.limit(options.limit);
      }
      
      const { data, error } = await query;
      if (error) throw error;
      return data;
    }
  },
};

// Log the current auth mode on initialization
console.log(`🔐 Auth Mode: ${AUTH_MODE.toUpperCase()}`);
console.log('📊 Connection Info:', auth.getConnectionInfo());
