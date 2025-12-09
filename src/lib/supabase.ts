/**
 * Supabase Client Manager
 * 
 * Handles async initialization of Supabase client with proper error handling.
 */

import { getSupabaseConfig, validateSupabaseConfig } from './supabaseConfig';

/**
 * Initialize Supabase client asynchronously
 * Returns a Promise that resolves to the client instance
 */
async function initializeSupabaseClient() {
  try {
    const { createClient } = await import('https://esm.sh/@supabase/supabase-js@2.39.3');

    if (!createClient) {
      throw new Error('Failed to load Supabase createClient');
    }

    const config = getSupabaseConfig();

    // Validate configuration
    if (!validateSupabaseConfig(config)) {
      throw new Error('Invalid Supabase configuration');
    }

    const client = createClient(config.url, config.anonKey, {
      auth: {
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: true,
        storage: typeof window !== 'undefined' ? window.localStorage : undefined,
      },
    });

    console.log('✅ Supabase client initialized successfully', {
      url: config.url,
      project: config.url.match(/https:\/\/([^.]+)/)?.[1] || 'unknown',
    });

    return client;
  } catch (error) {
    console.error('❌ Failed to initialize Supabase client:', error);
    // Return null instead of throwing - app can handle gracefully
    return null;
  }
}

/**
 * Lazy-loaded Supabase client - initialize once on first access
 * Using a self-invoking async IIFE pattern for clean async initialization
 */
let clientPromise: Promise<any> | null = null;

export const supabasePromise: Promise<any> = (async () => {
  if (clientPromise) return clientPromise;
  clientPromise = initializeSupabaseClient();
  return clientPromise;
})();

/**
 * Helper function to get current auth user from Supabase
 */
export async function getCurrentSupabaseUser() {
  try {
    const client = await supabasePromise;
    if (!client) {
      console.warn('⚠️ Supabase client not available');
      return null;
    }

    const { data, error } = await client.auth.getUser();

    if (error) {
      console.error('❌ Error getting current user:', error);
      return null;
    }

    console.log('✅ Got current user:', data.user?.email);
    return data.user;
  } catch (error) {
    console.error('❌ getCurrentSupabaseUser failed:', error);
    return null;
  }
}

/**
 * Helper function to sign out from Supabase
 */
export async function signOutSupabase() {
  try {
    const client = await supabasePromise;
    if (!client) {
      console.warn('⚠️ Supabase client not available');
      return;
    }

    const { error } = await client.auth.signOut();

    if (error) {
      console.error('❌ Error signing out:', error);
      throw error;
    }

    console.log('✅ Signed out successfully');
  } catch (error) {
    console.error('❌ signOutSupabase failed:', error);
    throw error;
  }
}

/**
 * Listen to Supabase auth state changes
 */
export function onSupabaseAuthStateChange(callback: (user: any) => void) {
  let unsubscribe: (() => void) | null = null;

  (async () => {
    try {
      const client = await supabasePromise;
      if (!client) {
        console.warn('⚠️ Supabase client not available for auth listener');
        return;
      }

      const { data: listener } = client.auth.onAuthStateChange((_event, session) => {
        const user = session?.user ?? null;
        console.log('🔄 Auth state changed:', user ? user.email : 'signed out');
        callback(user);
      });

      unsubscribe = () => listener?.subscription?.unsubscribe();
      console.log('✅ Auth state listener attached');
    } catch (error) {
      console.error('❌ Failed to attach auth listener:', error);
    }
  })().catch(err => console.error('❌ Auth listener initialization failed:', err));

  return () => {
    if (unsubscribe) {
      unsubscribe();
    }
  };
}
