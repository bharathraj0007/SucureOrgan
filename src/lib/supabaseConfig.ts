/**
 * Supabase Configuration Module
 * 
 * This module manages Supabase connection credentials.
 * It reads from environment variables and can be dynamically reconfigured if needed.
 */

export interface SupabaseConfig {
  url: string;
  anonKey: string;
  serviceRoleKey?: string;
}

/**
 * Get current Supabase configuration from environment variables
 */
export function getSupabaseConfig(): SupabaseConfig {
  const url = (import.meta as any).env?.VITE_SUPABASE_URL;
  const anonKey = (import.meta as any).env?.VITE_SUPABASE_ANON_KEY;
  const serviceRoleKey = (import.meta as any).env?.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !anonKey) {
    throw new Error(
      'Missing Supabase configuration. Ensure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are set in .env.local'
    );
  }

  return {
    url,
    anonKey,
    serviceRoleKey,
  };
}

/**
 * Validate Supabase configuration
 */
export function validateSupabaseConfig(config: SupabaseConfig): boolean {
  const urlPattern = /^https:\/\/[a-z0-9]+\.supabase\.co$/;
  const keyPattern = /^eyJ[A-Za-z0-9_-]+\.eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/;

  if (!urlPattern.test(config.url)) {
    console.error('Invalid Supabase URL format');
    return false;
  }

  if (!keyPattern.test(config.anonKey)) {
    console.error('Invalid Supabase Anon Key format');
    return false;
  }

  return true;
}

/**
 * Get the Supabase project ID from the URL
 */
export function getProjectIdFromUrl(url: string): string {
  const match = url.match(/^https:\/\/([a-z0-9]+)\.supabase\.co$/);
  return match ? match[1] : '';
}

/**
 * Display the current Supabase connection info (safe for logging)
 */
export function getConnectionInfo(): { projectId: string; region: string; url: string } {
  const config = getSupabaseConfig();
  const projectId = getProjectIdFromUrl(config.url);

  return {
    projectId,
    region: 'ap-southeast-1', // Update if different
    url: config.url,
  };
}
