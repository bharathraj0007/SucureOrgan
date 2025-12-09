/**
 * Blink Verification Service - Uses Blink's built-in verification system
 * 
 * This service integrates with Blink SDK's verification system for:
 * - Email verification via magic links using Blink notifications
 * - Phone verification via OTP codes stored locally (for dev) or SMS service (production)
 * 
 * Features:
 * - Send email verification codes using Blink notifications
 * - Send phone OTP codes
 * - Check verification status
 * - Mark as verified in database
 */

import { blink } from './blink';
import { db } from './dataService';

/**
 * Send email verification using Blink SDK notifications
 * 
 * This function sends a verification email via Blink SDK's notifications.email()
 * with proper formatting and error handling
 */
export async function sendEmailVerificationViaBlink(email: string): Promise<{ otp: string; expiresAt: string }> {
  try {
    // Normalize email (lowercase and trim)
    const normalizedEmail = email.toLowerCase().trim();
    console.log('📧 Sending email verification to:', normalizedEmail);
    
    // Generate OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();
    
    // Store OTP in localStorage for verification using normalized email
    const storageKey = `email_otp_${normalizedEmail}`;
    localStorage.setItem(storageKey, JSON.stringify({
      otp,
      expiresAt,
      attempts: 0,
    }));
    
    console.log('📧 OTP stored with key:', storageKey);
    
    console.log('📧 🔐 Email OTP Code: ' + otp); // Visible in console for dev testing
    
    const htmlContent = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: linear-gradient(135deg, #DC2626 0%, #EF4444 100%); color: white; padding: 40px; text-align: center; border-radius: 8px;">
          <h1 style="margin: 0 0 20px 0; font-size: 28px;">Email Verification Code</h1>
          <p style="margin: 0 0 30px 0; font-size: 16px; opacity: 0.9;">Your verification code for Organ Donation System is:</p>
          <div style="background: rgba(255, 255, 255, 0.1); padding: 20px; border-radius: 8px; margin-bottom: 30px;">
            <p style="margin: 0; font-size: 48px; font-weight: bold; letter-spacing: 5px; font-family: monospace;">${otp}</p>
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

    const textContent = `Your email verification code is: ${otp}. This code expires in 10 minutes. If you didn't request this, please ignore this email.`;

    // Send email using Blink SDK notifications
    const result = await blink.notifications.email({
      to: email,
      subject: 'Your Email Verification Code - Organ Donation System',
      html: htmlContent,
      text: textContent,
    });

    if (result.success) {
      console.log(`✅ Email verification sent to ${email} (Message ID: ${result.messageId})`);
    } else {
      console.warn('⚠️ Email may not have been sent, but OTP is stored for testing');
    }
    
    return { otp, expiresAt };
  } catch (error) {
    console.error('❌ Failed to send email verification:', error);
    // Still return the OTP for testing even if email fails
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();
    localStorage.setItem(`email_otp_${email}`, JSON.stringify({ otp, expiresAt, attempts: 0 }));
    console.log('📧 🔐 Email OTP Code (fallback): ' + otp);
    return { otp, expiresAt };
  }
}

// Blink Edge Function URL for Twilio SMS
const TWILIO_SMS_FUNCTION_URL = 'https://87lrtq0t--twilio-sms.functions.blink.new';

/**
 * Send OTP for phone verification via Twilio
 * 
 * This function sends OTP codes via Twilio using a Blink Edge Function.
 * The edge function handles Twilio API calls securely with credentials stored as secrets.
 * 
 * Features:
 * - Automatic OTP generation
 * - SMS delivery via Twilio
 * - Fallback to console logging if Twilio fails
 * - Proper error handling with user-friendly messages
 */
export async function sendPhoneOTPViaSMS(phone: string): Promise<{ otp: string; expiresAt: string; devMode: boolean }> {
  try {
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();

    // Normalize phone number (remove spaces, dashes)
    const normalizedPhone = phone.trim().replace(/[\s\-\(\)]/g, '');
    const storageKey = `phone_otp_${normalizedPhone}`;
    
    console.log('');
    console.log('%c📱 ========================================', 'color: #8B5CF6; font-weight: bold; font-size: 14px');
    console.log('%c📱 PHONE OTP VERIFICATION VIA TWILIO', 'color: #8B5CF6; font-weight: bold; font-size: 14px');
    console.log('%c📱 ========================================', 'color: #8B5CF6; font-weight: bold; font-size: 14px');
    console.log('%c📱 Phone: ' + normalizedPhone, 'color: #6366F1; font-size: 12px');
    console.log('%c📱 Sending SMS...', 'color: #6366F1; font-size: 12px');
    console.log('');
    
    // Store in localStorage for verification
    localStorage.setItem(storageKey, JSON.stringify({
      otp,
      expiresAt,
      attempts: 0,
    }));

    let smsSent = false;
    let devMode = false;

    // Send SMS via Blink Edge Function (Twilio)
    try {
      console.log('📱 Calling Twilio SMS Edge Function...');
      const response = await fetch(TWILIO_SMS_FUNCTION_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          phone: normalizedPhone, 
          code: otp,
        }),
      });

      const result = await response.json();
      
      if (response.ok && result.success) {
        smsSent = true;
        devMode = false;
        console.log('');
        console.log('%c✅ ========================================', 'color: #22C55E; font-weight: bold; font-size: 14px');
        console.log('%c✅ SMS SENT SUCCESSFULLY VIA TWILIO!', 'color: #22C55E; font-weight: bold; font-size: 14px');
        console.log('%c✅ ========================================', 'color: #22C55E; font-weight: bold; font-size: 14px');
        console.log('%c✅ Message SID: ' + result.sid, 'color: #16A34A; font-size: 12px');
        console.log('%c✅ Phone: ' + normalizedPhone, 'color: #16A34A; font-size: 12px');
        console.log('%c✅ Please check your phone for the verification code!', 'color: #16A34A; font-size: 12px');
        console.log('');
      } else {
        // Handle specific Twilio errors
        const errorMessage = result.error || 'Unknown error';
        console.error('❌ Twilio SMS failed:', errorMessage);
        
        // If Twilio credentials are not configured, fall back to dev mode
        if (response.status === 503 || errorMessage.includes('not configured')) {
          devMode = true;
          console.log('');
          console.log('%c⚠️ ========================================', 'color: #F59E0B; font-weight: bold; font-size: 14px');
          console.log('%c⚠️ TWILIO NOT CONFIGURED - DEV MODE', 'color: #F59E0B; font-weight: bold; font-size: 14px');
          console.log('%c⚠️ ========================================', 'color: #F59E0B; font-weight: bold; font-size: 14px');
          console.log('%c⚠️ OTP Code (for testing): ' + otp, 'color: #22C55E; font-weight: bold; font-size: 16px');
          console.log('%c⚠️ To enable SMS, add Twilio secrets to your project', 'color: #D97706; font-size: 12px');
          console.log('');
        } else {
          // Throw error for other failures (like invalid phone number)
          throw new Error(errorMessage);
        }
      }
    } catch (fetchError) {
      console.error('❌ Edge function error:', fetchError);
      devMode = true;
      
      // Show OTP in console as fallback
      console.log('');
      console.log('%c⚠️ ========================================', 'color: #F59E0B; font-weight: bold; font-size: 14px');
      console.log('%c⚠️ SMS SENDING FAILED - FALLBACK MODE', 'color: #F59E0B; font-weight: bold; font-size: 14px');
      console.log('%c⚠️ ========================================', 'color: #F59E0B; font-weight: bold; font-size: 14px');
      console.log('%c⚠️ OTP Code (for testing): ' + otp, 'color: #22C55E; font-weight: bold; font-size: 16px');
      console.log('%c⚠️ Error: ' + (fetchError instanceof Error ? fetchError.message : 'Unknown error'), 'color: #DC2626; font-size: 12px');
      console.log('');
    }

    return { otp, expiresAt, devMode };
  } catch (error) {
    console.error('❌ Failed to send phone OTP:', error);
    throw new Error(`Failed to send verification code: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Verify email OTP code
 * @param email - User's email address
 * @param code - OTP code entered by user
 * @param userId - Optional user ID to update database (if not provided, skips DB update)
 */
export async function verifyEmailOTP(email: string, code: string, userId?: string): Promise<boolean> {
  try {
    // Normalize email and code (lowercase, trim, and remove any whitespace from code)
    const normalizedEmail = email.toLowerCase().trim();
    const normalizedCode = code.trim().replace(/\s/g, '');
    const storageKey = `email_otp_${normalizedEmail}`;
    
    console.log('📧 Verifying email OTP:');
    console.log('  - Email:', normalizedEmail);
    console.log('  - Code entered:', normalizedCode);
    console.log('  - Storage key:', storageKey);
    console.log('  - User ID provided:', userId || 'none');
    
    const storedData = localStorage.getItem(storageKey);
    if (!storedData) {
      console.warn('⚠️ No OTP found for email:', normalizedEmail);
      console.warn('⚠️ Available localStorage keys:', Object.keys(localStorage).filter(k => k.startsWith('email_otp_')));
      return false;
    }

    const emailData = JSON.parse(storedData);
    console.log('  - Stored OTP:', emailData.otp);
    console.log('  - Expires at:', emailData.expiresAt);
    console.log('  - Attempts:', emailData.attempts);
    
    // Check expiry
    if (new Date() > new Date(emailData.expiresAt)) {
      console.warn('⚠️ Email OTP expired');
      localStorage.removeItem(storageKey);
      return false;
    }

    // Check attempts
    if (emailData.attempts >= 5) {
      console.warn('⚠️ Max attempts exceeded for email verification');
      localStorage.removeItem(storageKey);
      return false;
    }

    // Check code - compare normalized codes
    const storedOTP = emailData.otp.toString().trim();
    console.log('  - Comparing:', normalizedCode, 'vs', storedOTP);
    
    if (storedOTP !== normalizedCode) {
      emailData.attempts++;
      localStorage.setItem(storageKey, JSON.stringify(emailData));
      console.warn(`⚠️ Invalid email OTP (attempt ${emailData.attempts}/5)`);
      console.warn(`  - Expected: ${storedOTP}, Got: ${normalizedCode}`);
      return false;
    }

    // Valid code - clean up
    localStorage.removeItem(storageKey);
    console.log('✅ Email verified via OTP for:', normalizedEmail);
    
    // Update database if userId is provided
    if (userId) {
      try {
        await markEmailVerifiedInDB(userId, email);
      } catch (dbError) {
        console.warn('⚠️ Could not update database (user may not exist yet):', dbError);
        // Don't fail verification if DB update fails
      }
    } else {
      // Try to get userId from blink.auth.me() but don't fail if not authenticated
      try {
        const currentUser = await blink.auth.me();
        if (currentUser) {
          await markEmailVerifiedInDB(currentUser.id, email);
        }
      } catch (authError) {
        console.log('📝 User not authenticated yet, skipping DB update (will update after login)');
      }
    }
    
    return true;
  } catch (error) {
    console.error('❌ Error verifying email OTP:', error);
    return false;
  }
}

/**
 * Verify email - Check if email is verified via Blink auth state
 */
export async function verifyEmailViaBlink(): Promise<boolean> {
  try {
    const currentUser = await blink.auth.me();
    if (!currentUser) {
      console.warn('⚠️ User not authenticated');
      return false;
    }

    const emailVerified = Number(currentUser.emailVerified ?? 0) > 0;
    
    if (emailVerified) {
      console.log('✅ Email verified via Blink for:', currentUser.email);
      // Update database
      await markEmailVerifiedInDB(currentUser.id, currentUser.email);
      return true;
    } else {
      console.warn('⚠️ Email not yet verified');
      return false;
    }
  } catch (error) {
    console.error('❌ Error checking email verification:', error);
    return false;
  }
}

/**
 * Verify phone OTP code
 * @param phone - User's phone number
 * @param code - OTP code entered by user
 * @param userId - Optional user ID to update database (if not provided, skips DB update)
 */
export async function verifyPhoneOTP(phone: string, code: string, userId?: string): Promise<boolean> {
  try {
    // Normalize phone and code
    const normalizedPhone = phone.trim().replace(/[\s\-\(\)]/g, '');
    const normalizedCode = code.trim().replace(/\s/g, '');
    const storageKey = `phone_otp_${normalizedPhone}`;
    
    console.log('📱 Verifying phone OTP:');
    console.log('  - Phone:', normalizedPhone);
    console.log('  - Code entered:', normalizedCode);
    console.log('  - Storage key:', storageKey);
    console.log('  - User ID provided:', userId || 'none');
    
    const storedData = localStorage.getItem(storageKey);
    if (!storedData) {
      console.warn('⚠️ No OTP found for phone:', normalizedPhone);
      console.warn('⚠️ Available localStorage keys:', Object.keys(localStorage).filter(k => k.startsWith('phone_otp_')));
      return false;
    }

    const phoneData = JSON.parse(storedData);
    console.log('  - Stored OTP:', phoneData.otp);
    console.log('  - Expires at:', phoneData.expiresAt);
    console.log('  - Attempts:', phoneData.attempts);
    
    // Check expiry
    if (new Date() > new Date(phoneData.expiresAt)) {
      console.warn('⚠️ Phone OTP expired');
      localStorage.removeItem(storageKey);
      return false;
    }

    // Check attempts
    if (phoneData.attempts >= 5) {
      console.warn('⚠️ Max attempts exceeded for phone verification');
      localStorage.removeItem(storageKey);
      return false;
    }

    // Check code - compare normalized codes
    const storedOTP = phoneData.otp.toString().trim();
    console.log('  - Comparing:', normalizedCode, 'vs', storedOTP);
    
    if (storedOTP !== normalizedCode) {
      phoneData.attempts++;
      localStorage.setItem(storageKey, JSON.stringify(phoneData));
      console.warn(`⚠️ Invalid phone OTP (attempt ${phoneData.attempts}/5)`);
      console.warn(`  - Expected: ${storedOTP}, Got: ${normalizedCode}`);
      return false;
    }

    // Valid code - clean up
    localStorage.removeItem(storageKey);
    console.log('✅ Phone verified via OTP for:', normalizedPhone);
    
    // Update database if userId is provided
    if (userId) {
      try {
        await markPhoneVerifiedInDB(userId, phone);
      } catch (dbError) {
        console.warn('⚠️ Could not update database (user may not exist yet):', dbError);
        // Don't fail verification if DB update fails
      }
    } else {
      // Try to get userId from blink.auth.me() but don't fail if not authenticated
      try {
        const currentUser = await blink.auth.me();
        if (currentUser) {
          await markPhoneVerifiedInDB(currentUser.id, phone);
        }
      } catch (authError) {
        console.log('📝 User not authenticated yet, skipping DB update (will update after login)');
      }
    }
    
    return true;
  } catch (error) {
    console.error('❌ Error verifying phone OTP:', error);
    return false;
  }
}

/**
 * Mark email as verified in database
 */
export async function markEmailVerifiedInDB(userId: string, email: string): Promise<void> {
  try {
    await db.users.update(userId, {
      emailVerified: 1,
    });
    console.log('✅ Email marked as verified in database for:', email);
  } catch (error) {
    console.error('❌ Failed to mark email as verified:', error);
    throw error;
  }
}

/**
 * Mark phone as verified in database
 */
export async function markPhoneVerifiedInDB(userId: string, phone: string): Promise<void> {
  try {
    await db.users.update(userId, {
      phoneVerified: 1,
      phone,
    });
    console.log('✅ Phone marked as verified in database for:', phone);
  } catch (error) {
    console.error('❌ Failed to mark phone as verified:', error);
    throw error;
  }
}

/**
 * Check if user's email is verified using Blink auth state
 */
export async function isEmailVerifiedViaBlink(): Promise<boolean> {
  try {
    const currentUser = await blink.auth.me();
    if (!currentUser) {
      return false;
    }

    const emailVerified = Number(currentUser.emailVerified ?? 0) > 0;
    console.log('📋 Email verification status via Blink:', emailVerified);
    return emailVerified;
  } catch (error) {
    console.error('❌ Failed to check email verification status:', error);
    return false;
  }
}

/**
 * Get complete verification status for user
 */
export async function getVerificationStatusViaBlink(): Promise<{
  emailVerified: boolean;
  phoneVerified: boolean;
  fullyVerified: boolean;
}> {
  try {
    const currentUser = await blink.auth.me();
    if (!currentUser) {
      return {
        emailVerified: false,
        phoneVerified: false,
        fullyVerified: false,
      };
    }

    const emailVerified = Number(currentUser.emailVerified ?? 0) > 0;
    
    // Check phone verification in database
    const users = await db.users.list({ where: { id: currentUser.id } });
    const phoneVerified = users && users.length > 0 ? Number(users[0].phoneVerified ?? 0) > 0 : false;

    console.log('📋 Complete verification status - Email:', emailVerified, 'Phone:', phoneVerified);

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
