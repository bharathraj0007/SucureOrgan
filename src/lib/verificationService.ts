/**
 * Verification Service - Handles email and phone verification for donors and recipients
 * 
 * Features:
 * - Send OTP codes to email and phone
 * - Verify OTP codes
 * - Store verification status
 * - Enforce verification before dashboard access
 */

import { db } from './dataService';
import { blink } from './blink';

// In-memory store for OTP codes (in production, use Redis or database)
interface OTPStore {
  [key: string]: {
    code: string;
    expiresAt: number;
    attempts: number;
  };
}

const otpStore: OTPStore = {};

// Configuration
const OTP_LENGTH = 6;
const OTP_EXPIRY_MINUTES = 10;
const MAX_ATTEMPTS = 5;

/**
 * Generate a random OTP code
 */
function generateOTP(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

/**
 * Generate OTP key for storage
 */
function getOTPKey(email: string, type: 'email' | 'phone'): string {
  return `${type}:${email.toLowerCase()}`;
}

/**
 * Send OTP via email using Blink SDK notifications
 */
async function sendEmailOTP(email: string, code: string): Promise<void> {
  try {
    console.log(`📧 Sending email OTP to ${email} via Blink SDK notifications`);

    const htmlContent = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: linear-gradient(135deg, #DC2626 0%, #EF4444 100%); color: white; padding: 40px; text-align: center; border-radius: 8px;">
          <h1 style="margin: 0 0 20px 0; font-size: 28px;">Verification Code</h1>
          <p style="margin: 0 0 30px 0; font-size: 16px; opacity: 0.9;">Your email verification code is:</p>
          <div style="background: rgba(255, 255, 255, 0.1); padding: 20px; border-radius: 8px; margin-bottom: 30px;">
            <p style="margin: 0; font-size: 48px; font-weight: bold; letter-spacing: 5px; font-family: monospace;">${code}</p>
          </div>
          <p style="margin: 0; font-size: 14px; opacity: 0.8;">This code expires in 10 minutes</p>
        </div>
        <div style="background: #f8f9fa; padding: 20px; text-align: center; margin-top: 20px; border-radius: 8px;">
          <p style="margin: 0; font-size: 13px; color: #666;">
            If you didn't request this code, please ignore this email or contact support.
          </p>
        </div>
      </div>
    `;

    const textContent = `Your email verification code is: ${code}. This code expires in 10 minutes. If you didn't request this, please ignore this email.`;

    // Send email using Blink SDK notifications
    const result = await blink.notifications.email({
      to: email,
      subject: 'Your Email Verification Code - Organ Donation System',
      html: htmlContent,
      text: textContent,
    });

    if (result.success) {
      console.log(`✅ Email OTP sent to ${email} (Message ID: ${result.messageId})`);
    } else {
      throw new Error('Email sending failed');
    }
  } catch (error) {
    console.error(`❌ Failed to send email OTP to ${email}:`, error);
    throw new Error(`Failed to send verification code to email: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

// Blink Edge Function URL for Twilio SMS
const TWILIO_SMS_FUNCTION_URL = 'https://87lrtq0t--twilio-sms.functions.blink.new';

/**
 * Send OTP via SMS using Twilio through Blink Edge Function
 * 
 * This function sends SMS verification codes via Twilio.
 * The Blink Edge Function handles the Twilio API calls securely with credentials stored as secrets.
 * 
 * Features:
 * - Direct Twilio integration
 * - Proper error handling with user-friendly messages
 * - Fallback to console logging if Twilio is not configured
 */
async function sendPhoneOTP(phone: string, code: string): Promise<void> {
  try {
    // Normalize phone number
    const normalizedPhone = phone.trim().replace(/[\s\-\(\)]/g, '');
    
    console.log(`📱 Sending OTP to ${normalizedPhone} via Twilio...`);

    // Call Blink Edge Function to send SMS via Twilio
    const response = await fetch(TWILIO_SMS_FUNCTION_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        phone: normalizedPhone,
        code,
      }),
    });

    const result = await response.json();
    
    if (response.ok && result.success) {
      console.log(`✅ SMS sent successfully via Twilio! SID: ${result.sid}`);
      console.log(`📱 Verification code sent to ${normalizedPhone}`);
    } else {
      // Handle specific errors
      const errorMessage = result.error || 'Unknown error';
      
      // If Twilio is not configured (503), fall back to dev mode
      if (response.status === 503 || errorMessage.includes('not configured')) {
        console.warn('⚠️ Twilio not configured - falling back to dev mode');
        console.log(`📱 [DEV MODE] Phone OTP for ${normalizedPhone}: ${code}`);
        console.log('📌 To enable SMS, add TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, and TWILIO_PHONE_NUMBER to your secrets');
        return;
      }
      
      // Throw error for other failures
      throw new Error(errorMessage);
    }
  } catch (error) {
    // For network errors, fall back to dev mode
    if (error instanceof Error && (error.message.includes('fetch') || error.message.includes('network'))) {
      console.warn('⚠️ Network error - falling back to dev mode');
      console.log(`📱 [DEV MODE] Phone OTP for ${phone}: ${code}`);
      return;
    }
    
    console.error(`❌ Failed to send phone OTP to ${phone}:`, error);
    throw new Error(`Failed to send verification code to phone: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Send OTP to email
 */
export async function sendEmailVerificationCode(email: string): Promise<void> {
  try {
    const code = generateOTP();
    const key = getOTPKey(email, 'email');
    
    otpStore[key] = {
      code,
      expiresAt: Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000,
      attempts: 0,
    };

    await sendEmailOTP(email, code);
    console.log(`✅ Email OTP generated for ${email}`);
  } catch (error) {
    console.error('❌ Failed to send email OTP:', error);
    throw new Error('Failed to send verification code to email');
  }
}

/**
 * Send OTP to phone
 */
export async function sendPhoneVerificationCode(phone: string): Promise<void> {
  try {
    const code = generateOTP();
    const key = getOTPKey(phone, 'phone');
    
    otpStore[key] = {
      code,
      expiresAt: Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000,
      attempts: 0,
    };

    await sendPhoneOTP(phone, code);
    console.log(`✅ Phone OTP generated for ${phone}`);
  } catch (error) {
    console.error('❌ Failed to send phone OTP:', error);
    throw new Error('Failed to send verification code to phone');
  }
}

/**
 * Verify OTP code for email
 */
export function verifyEmailCode(email: string, code: string): boolean {
  const key = getOTPKey(email, 'email');
  const otpData = otpStore[key];

  if (!otpData) {
    console.warn(`⚠️ No OTP found for email: ${email}`);
    return false;
  }

  // Check expiry
  if (Date.now() > otpData.expiresAt) {
    console.warn(`⚠️ OTP expired for email: ${email}`);
    delete otpStore[key];
    return false;
  }

  // Check attempts
  if (otpData.attempts >= MAX_ATTEMPTS) {
    console.warn(`⚠️ Max attempts exceeded for email: ${email}`);
    delete otpStore[key];
    return false;
  }

  // Check code
  if (otpData.code !== code) {
    otpData.attempts++;
    console.warn(`⚠️ Invalid OTP for email: ${email} (attempt ${otpData.attempts}/${MAX_ATTEMPTS})`);
    return false;
  }

  // Valid code - clean up
  delete otpStore[key];
  console.log(`✅ Email verified for: ${email}`);
  return true;
}

/**
 * Verify OTP code for phone
 */
export function verifyPhoneCode(phone: string, code: string): boolean {
  const key = getOTPKey(phone, 'phone');
  const otpData = otpStore[key];

  if (!otpData) {
    console.warn(`⚠️ No OTP found for phone: ${phone}`);
    return false;
  }

  // Check expiry
  if (Date.now() > otpData.expiresAt) {
    console.warn(`⚠️ OTP expired for phone: ${phone}`);
    delete otpStore[key];
    return false;
  }

  // Check attempts
  if (otpData.attempts >= MAX_ATTEMPTS) {
    console.warn(`⚠️ Max attempts exceeded for phone: ${phone}`);
    delete otpStore[key];
    return false;
  }

  // Check code
  if (otpData.code !== code) {
    otpData.attempts++;
    console.warn(`⚠️ Invalid OTP for phone: ${phone} (attempt ${otpData.attempts}/${MAX_ATTEMPTS})`);
    return false;
  }

  // Valid code - clean up
  delete otpStore[key];
  console.log(`✅ Phone verified for: ${phone}`);
  return true;
}

/**
 * Mark email as verified in database
 */
export async function markEmailVerified(userId: string, email: string): Promise<void> {
  try {
    await db.users.update(userId, {
      emailVerified: 1,
    });
    console.log(`✅ Email marked as verified in database for: ${email}`);
  } catch (error) {
    console.error('❌ Failed to mark email as verified:', error);
    throw error;
  }
}

/**
 * Mark phone as verified in database
 */
export async function markPhoneVerified(userId: string, phone: string): Promise<void> {
  try {
    await db.users.update(userId, {
      phoneVerified: 1,
    });
    console.log(`✅ Phone marked as verified in database for: ${phone}`);
  } catch (error) {
    console.error('❌ Failed to mark phone as verified:', error);
    throw error;
  }
}

/**
 * Check if user has verified both email and phone
 */
export async function isUserFullyVerified(userId: string): Promise<boolean> {
  try {
    const users = await db.users.list({ where: { id: userId } });
    if (!users || users.length === 0) {
      console.warn(`⚠️ User not found: ${userId}`);
      return false;
    }

    const user = users[0];
    const emailVerified = Number(user.emailVerified) > 0;
    const phoneVerified = Number(user.phoneVerified) > 0;

    console.log(`📋 Verification status for ${userId}: Email=${emailVerified}, Phone=${phoneVerified}`);
    return emailVerified && phoneVerified;
  } catch (error) {
    console.error('❌ Failed to check verification status:', error);
    return false;
  }
}

/**
 * Get verification status for user
 */
export async function getVerificationStatus(userId: string): Promise<{
  emailVerified: boolean;
  phoneVerified: boolean;
  fullyVerified: boolean;
}> {
  try {
    const users = await db.users.list({ where: { id: userId } });
    if (!users || users.length === 0) {
      return {
        emailVerified: false,
        phoneVerified: false,
        fullyVerified: false,
      };
    }

    const user = users[0];
    const emailVerified = Number(user.emailVerified) > 0;
    const phoneVerified = Number(user.phoneVerified) > 0;

    return {
      emailVerified,
      phoneVerified,
      fullyVerified: emailVerified && phoneVerified,
    };
  } catch (error) {
    console.error('❌ Failed to get verification status:', error);
    return {
      emailVerified: false,
      phoneVerified: false,
      fullyVerified: false,
    };
  }
}
