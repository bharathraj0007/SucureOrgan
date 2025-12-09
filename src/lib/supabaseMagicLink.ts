/**
 * Supabase Magic Link Service
 * 
 * Provides magic link authentication using Supabase Auth
 * since Blink SDK's magic link requires Blink's email service
 */

import { supabasePromise } from './supabase';

/**
 * Send magic link using Supabase Auth
 * This uses Supabase's built-in email service
 */
export async function sendSupabaseMagicLink(email: string): Promise<void> {
  try {
    console.log('📧 Sending Supabase magic link to:', email);
    
    const supabase = await supabasePromise;
    if (!supabase) {
      throw new Error('Supabase client not available');
    }

    // Get the current site URL for redirects
    const siteUrl = window.location.origin;
    
    const { data, error } = await supabase.auth.signInWithOtp({
      email: email.trim().toLowerCase(),
      options: {
        // Redirect to the app after clicking the magic link
        emailRedirectTo: `${siteUrl}`,
        // Optional: customize the email template in Supabase dashboard
        shouldCreateUser: true, // Create user if doesn't exist
      }
    });

    if (error) {
      console.error('❌ Supabase magic link error:', error);
      throw new Error(error.message || 'Failed to send magic link');
    }

    console.log('✅ Supabase magic link sent successfully:', data);
  } catch (error) {
    console.error('❌ Error sending Supabase magic link:', error);
    throw error;
  }
}

/**
 * Verify magic link token from URL
 * This is automatically handled by Supabase Auth's session management
 */
export async function verifySupabaseMagicLink(): Promise<boolean> {
  try {
    const supabase = await supabasePromise;
    if (!supabase) {
      return false;
    }

    // Check if there's an active session (magic link was verified)
    const { data: { session }, error } = await supabase.auth.getSession();

    if (error) {
      console.error('❌ Error verifying magic link session:', error);
      return false;
    }

    if (session) {
      console.log('✅ Magic link verified - user signed in:', session.user.email);
      return true;
    }

    return false;
  } catch (error) {
    console.error('❌ Error checking magic link verification:', error);
    return false;
  }
}
