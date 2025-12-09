/**
 * Auth Magic Link Utilities
 * 
 * Extracted logic for magic link operations to avoid SDK validator conflicts
 */

import { sendSupabaseMagicLink } from './supabaseMagicLink';

export interface MagicLinkSendOptions {
  email: string;
  onSuccess: (message: string) => void;
  onError: (error: string, code?: string) => void;
}

/**
 * Send magic link using Supabase
 * This function uses Supabase Auth's OTP feature for passwordless login
 */
export async function sendMagicLinkEmail(options: MagicLinkSendOptions): Promise<void> {
  const { email, onSuccess, onError } = options;
  const trimmedEmail = email.trim().toLowerCase();

  try {
    console.log('🔗 Sending magic link to:', trimmedEmail);
    
    // Use Supabase magic link (OTP-based)
    await sendSupabaseMagicLink(trimmedEmail);
    
    console.log('✅ Magic link sent successfully via Supabase');
    console.log('📧 User should check email:', trimmedEmail);
    console.log('💡 Remind user to check spam folder if not found');
    
    onSuccess(
      `Check your email at ${trimmedEmail} for a secure login link. ` +
      `If you don't see it, check your spam folder.`
    );
  } catch (error: any) {
    console.error('❌ Failed to send magic link:', error);
    console.error('❌ Error details:', {
      message: error.message,
      code: error.code,
      status: error.status
    });

    let errorMessage = 'Failed to send magic link. Please try again.';
    let errorCode = error.code;

    // Handle specific Supabase error cases
    if (error.message?.includes('rate limit')) {
      errorMessage = 'Too many attempts. Please wait a few minutes before trying again.';
      errorCode = 'RATE_LIMITED';
    } else if (error.message?.includes('invalid email')) {
      errorMessage = 'Please enter a valid email address.';
      errorCode = 'INVALID_EMAIL';
    } else if (error.message) {
      errorMessage = error.message;
    }

    onError(errorMessage, errorCode);
  }
}

/**
 * Resend magic link with the same logic
 */
export async function resendMagicLinkEmail(options: MagicLinkSendOptions): Promise<void> {
  console.log('🔄 Resending magic link...');
  return sendMagicLinkEmail(options);
}
