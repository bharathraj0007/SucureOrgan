/**
 * Email Token Service - Generates and manages email verification tokens
 * 
 * This service handles:
 * 1. Generating secure verification tokens
 * 2. Storing tokens in database with expiration
 * 3. Creating verification links with tokens
 * 4. Sending verification emails
 * 5. Validating and consuming tokens
 */

import { db } from './dataService';
import { blink } from './blink';

// Token configuration
const TOKEN_LENGTH = 32; // 256-bit tokens
const TOKEN_EXPIRY_HOURS = 24; // Tokens expire in 24 hours
const VERIFICATION_TOKENS_TABLE = 'email_verification_tokens';

/**
 * Generate a secure random token using cryptographic random
 */
function generateSecureToken(): string {
  // Use the Web Crypto API to generate random bytes
  const buffer = new Uint8Array(TOKEN_LENGTH);
  crypto.getRandomValues(buffer);
  
  // Convert to hex string
  return Array.from(buffer)
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
}

/**
 * Hash token for secure storage (simple SHA-256)
 * In production, use bcrypt or argon2 for better security
 */
async function hashToken(token: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(token);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

/**
 * Verify hash matches token
 */
async function verifyTokenHash(token: string, hash: string): Promise<boolean> {
  const tokenHash = await hashToken(token);
  return tokenHash === hash;
}

/**
 * Create and store a verification token
 * Returns the plain token (only shown once to user)
 */
export async function createVerificationToken(
  userId: string,
  email: string
): Promise<{ token: string; verificationLink: string }> {
  try {
    console.log('🔐 Generating verification token for:', email);

    // Generate secure token
    const token = generateSecureToken();
    const tokenHash = await hashToken(token);
    
    // Create lookup hash for faster database queries (without exposing token)
    const lookupHash = await hashToken(`${userId}:${email}`);
    
    // Calculate expiration time (24 hours from now)
    const expiresAt = new Date(Date.now() + TOKEN_EXPIRY_HOURS * 60 * 60 * 1000).toISOString();
    
    // Store in database
    const tokenRecord = {
      id: `vtoken_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      user_id: userId,
      email: email.toLowerCase(),
      token_hash: tokenHash,
      lookup_hash: lookupHash,
      expires_at: expiresAt,
      created_at: new Date().toISOString(),
    };

    console.log('💾 Storing verification token in database...');\n    
    // Try to create in database - use raw SQL via Supabase if possible
    try {
      // Try to create in the email_verification_tokens table
      const response = await fetch(\n        `${import.meta.env.VITE_SUPABASE_URL}/rest/v1/email_verification_tokens`,\n        {\n          method: 'POST',\n          headers: {\n            'Content-Type': 'application/json',\n            'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,\n          },\n          body: JSON.stringify(tokenRecord),\n        }\n      );\n\n      if (!response.ok) {\n        const error = await response.json();\n        console.error('❌ Failed to store token:', error);\n        throw new Error(`Failed to store token: ${error.message || response.statusText}`);\n      }\n\n      console.log('✅ Token stored in database');\n    } catch (error) {\n      console.error('❌ Database error:', error);\n      throw error;\n    }\n\n    // Create verification link\n    const verificationLink = `${window.location.origin}?verify_email=${encodeURIComponent(token)}`;\n    \n    console.log('✅ Verification token generated and stored');\n    console.log('🔗 Verification link created:', verificationLink);\n    \n    return {\n      token,\n      verificationLink,\n    };\n  } catch (error) {\n    console.error('❌ Failed to create verification token:', error);\n    throw error;\n  }\n}\n\n/**\n * Send verification email with link\n */\nexport async function sendVerificationEmail(\n  email: string,\n  verificationLink: string,\n  userName: string = 'User'\n): Promise<void> {\n  try {\n    console.log('📧 Sending verification email to:', email);\n\n    const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;\n    const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;\n    \n    if (!supabaseUrl || !supabaseKey) {\n      throw new Error('Supabase configuration missing');\n    }\n\n    // Call the send-verification-email edge function\n    const response = await fetch(`${supabaseUrl}/functions/v1/send-verification-email`, {\n      method: 'POST',\n      headers: {\n        'Content-Type': 'application/json',\n        'Authorization': `Bearer ${supabaseKey}`,\n      },\n      body: JSON.stringify({\n        to: email,\n        subject: 'Verify Your Email - Organ Donation System',\n        userName: userName,\n        verificationLink: verificationLink,\n        html: `\n          <div style=\"font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: 0 auto;\">\n            <div style=\"background: linear-gradient(135deg, #DC2626 0%, #EF4444 100%); color: white; padding: 40px; text-align: center; border-radius: 8px 8px 0 0;\">\n              <h1 style=\"margin: 0; font-size: 32px; font-weight: bold;\">Verify Your Email</h1>\n              <p style=\"margin: 10px 0 0 0; font-size: 16px; opacity: 0.95;\">Organ Donation Management System</p>\n            </div>\n            \n            <div style=\"background: #ffffff; padding: 40px; border-radius: 0 0 8px 8px; box-shadow: 0 2px 8px rgba(0,0,0,0.1);\">\n              <p style=\"margin: 0 0 20px 0; font-size: 16px; color: #333;\">\n                Hello <strong>${userName}</strong>,\n              </p>\n              \n              <p style=\"margin: 0 0 20px 0; font-size: 14px; color: #666; line-height: 1.6;\">\n                Thank you for registering with the Organ Donation Management System. To complete your registration and verify your email address, please click the button below:\n              </p>\n              \n              <div style=\"text-align: center; margin: 30px 0;\">\n                <a href=\"${verificationLink}\" style=\"display: inline-block; background: #DC2626; color: white; padding: 14px 32px; text-decoration: none; border-radius: 6px; font-weight: 600; font-size: 16px; transition: background 0.3s;\">\n                  ✓ Verify Email Address\n                </a>\n              </div>\n              \n              <p style=\"margin: 20px 0; font-size: 13px; color: #999; text-align: center;\">\n                Or copy and paste this link in your browser:\n              </p>\n              <p style=\"margin: 0 0 20px 0; font-size: 12px; color: #666; word-break: break-all; background: #f5f5f5; padding: 12px; border-radius: 4px;\">\n                ${verificationLink}\n              </p>\n              \n              <hr style=\"border: none; border-top: 1px solid #e0e0e0; margin: 30px 0;\">\n              \n              <p style=\"margin: 0 0 10px 0; font-size: 13px; color: #999;\">\n                This verification link expires in 24 hours.\n              </p>\n              <p style=\"margin: 0; font-size: 13px; color: #999;\">\n                If you didn't create this account, please ignore this email or contact support.\n              </p>\n            </div>\n            \n            <div style=\"background: #f8f9fa; padding: 20px; text-align: center; border-radius: 0 0 8px 8px; border-top: 1px solid #e0e0e0;\">\n              <p style=\"margin: 0; font-size: 12px; color: #999;\">\n                © ${new Date().getFullYear()} Organ Donation Management System. All rights reserved.\n              </p>\n            </div>\n          </div>\n        `,\n        text: `\nVerify Your Email - Organ Donation System\n\nHello ${userName},\n\nThank you for registering. Please click the link below to verify your email:\n\n${verificationLink}\n\nThis link expires in 24 hours.\n\nIf you didn't create this account, please ignore this email.\n        `,\n      }),\n    });\n\n    if (!response.ok) {\n      const errorData = await response.json().catch(() => ({}));\n      console.error('❌ Email service error:', errorData);\n      \n      if (response.status === 404) {\n        console.error('📌 Edge function not deployed. Cannot send email.');\n        throw new Error('Email service not configured. Please contact administrator.');\n      }\n      \n      throw new Error(errorData.error || 'Failed to send email');\n    }\n\n    const result = await response.json();\n    console.log('✅ Verification email sent successfully:', result.messageId);\n  } catch (error) {\n    console.error('❌ Failed to send verification email:', error);\n    throw error;\n  }\n}\n\n/**\n * Verify a token and get associated user\n */\nexport async function verifyEmailToken(token: string): Promise<{\n  userId: string;\n  email: string;\n  isValid: boolean;\n  message: string;\n}> {\n  try {\n    console.log('🔍 Verifying email token...');\n\n    if (!token) {\n      return {\n        userId: '',\n        email: '',\n        isValid: false,\n        message: 'No verification token provided',\n      };\n    }\n\n    // Get token hash\n    const tokenHash = await hashToken(token);\n    \n    // Query database for token\n    const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;\n    const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;\n    \n    if (!supabaseUrl || !supabaseKey) {\n      throw new Error('Supabase configuration missing');\n    }\n\n    const response = await fetch(\n      `${supabaseUrl}/rest/v1/email_verification_tokens?token_hash=eq.${encodeURIComponent(tokenHash)}`,\n      {\n        method: 'GET',\n        headers: {\n          'Authorization': `Bearer ${supabaseKey}`,\n          'Content-Type': 'application/json',\n        },\n      }\n    );\n\n    if (!response.ok) {\n      const error = await response.json();\n      console.error('❌ Token lookup failed:', error);\n      return {\n        userId: '',\n        email: '',\n        isValid: false,\n        message: 'Failed to verify token',\n      };\n    }\n\n    const tokens = await response.json();\n    \n    if (!tokens || tokens.length === 0) {\n      console.warn('⚠️ Token not found or invalid');\n      return {\n        userId: '',\n        email: '',\n        isValid: false,\n        message: 'Invalid or expired verification link',\n      };\n    }\n\n    const tokenRecord = tokens[0];\n    \n    // Check if expired\n    const expiresAt = new Date(tokenRecord.expires_at);\n    if (new Date() > expiresAt) {\n      console.warn('⚠️ Token expired');\n      return {\n        userId: tokenRecord.user_id,\n        email: tokenRecord.email,\n        isValid: false,\n        message: 'Verification link has expired. Please request a new one.',\n      };\n    }\n\n    console.log('✅ Token verified successfully for:', tokenRecord.email);\n    \n    return {\n      userId: tokenRecord.user_id,\n      email: tokenRecord.email,\n      isValid: true,\n      message: 'Token is valid',\n    };\n  } catch (error) {\n    console.error('❌ Token verification error:', error);\n    return {\n      userId: '',\n      email: '',\n      isValid: false,\n      message: 'Token verification failed',\n    };\n  }\n}\n\n/**\n * Consume a token after successful verification\n * (Delete the token to prevent reuse)\n */\nexport async function consumeVerificationToken(tokenHash: string): Promise<void> {\n  try {\n    console.log('🗑️  Consuming verification token...');\n\n    const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;\n    const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;\n    \n    if (!supabaseUrl || !supabaseKey) {\n      throw new Error('Supabase configuration missing');\n    }\n\n    const response = await fetch(\n      `${supabaseUrl}/rest/v1/email_verification_tokens?token_hash=eq.${encodeURIComponent(tokenHash)}`,\n      {\n        method: 'DELETE',\n        headers: {\n          'Authorization': `Bearer ${supabaseKey}`,\n          'Content-Type': 'application/json',\n        },\n      }\n    );\n\n    if (!response.ok) {\n      const error = await response.json();\n      console.error('❌ Failed to consume token:', error);\n      throw error;\n    }\n\n    console.log('✅ Verification token consumed (deleted)');\n  } catch (error) {\n    console.error('❌ Error consuming token:', error);\n    // Don't throw - allow verification to proceed even if cleanup fails\n  }\n}\n\n/**\n * Send verification link when user signs up\n * This combines token generation + email sending\n */\nexport async function sendEmailVerificationLink(\n  userId: string,\n  email: string,\n  userName: string = 'User'\n): Promise<void> {\n  try {\n    console.log('📧 Initiating email verification process for:', email);\n    \n    // Step 1: Generate token\n    const { token, verificationLink } = await createVerificationToken(userId, email);\n    \n    // Step 2: Send email with link\n    await sendVerificationEmail(email, verificationLink, userName);\n    \n    console.log('✅ Email verification link sent successfully');\n  } catch (error) {\n    console.error('❌ Email verification process failed:', error);\n    throw error;\n  }\n}\n"