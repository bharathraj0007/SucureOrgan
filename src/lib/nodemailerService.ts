/**
 * Nodemailer Email Service
 *
 * Comprehensive email sending service for the Organ Donation Management System
 *
 * Features:
 * - Secure server-side email sending via Supabase Edge Function
 * - Multiple provider support (Gmail, SMTP, SendGrid)
 * - Professional HTML email templates
 * - Multiple recipients (to, cc, bcc)
 * - Error handling with detailed responses
 *
 * Supported Email Providers:
 * - Gmail with App Passwords
 * - Custom SMTP servers (Mailgun, Postmark, etc.)
 * - SendGrid API
 *
 * SETUP INSTRUCTIONS:
 * 1. Add these to Supabase Dashboard (Settings → Edge Functions → Secrets):
 *    - SMTP_SERVICE: 'gmail' | 'smtp' | 'sendgrid'
 *    - For Gmail: GMAIL_USER, GMAIL_PASSWORD, SMTP_FROM_EMAIL
 *    - For SMTP: SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD, SMTP_SECURE
 *    - For SendGrid: SENDGRID_API_KEY, SMTP_FROM_EMAIL
 * 2. Deploy: npx supabase functions deploy send-verification-email
 * 3. Test email sending in your app
 *
 * INTEGRATION POINTS:
 * - Email verification: sendVerificationEmailWithNodemailer()
 * - Password reset: sendPasswordResetEmail()
 * - Welcome emails: sendWelcomeEmailWithNodemailer()
 * - Match notifications: sendMatchNotificationEmail()
 * - Admin notifications: sendAdminNotificationEmail()
 */

import { supabase } from './supabase';
import * as emailTemplates from './emailTemplates';

interface EmailPayload {
  to: string;
  subject: string;
  html: string;
  text?: string;
  from?: string;
  replyTo?: string;
}

interface EmailResponse {
  success: boolean;
  messageId?: string;
  message?: string;
  error?: string;
}

/**
 * Core email sending function
 * Calls Supabase Edge Function to send email via Nodemailer
 */
export async function sendEmailWithNodemailer(
  payload: EmailPayload
): Promise<EmailResponse> {
  try {
    const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
    const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

    if (!supabaseUrl || !supabaseKey) {
      throw new Error('Supabase configuration missing');
    }

    console.log(`📧 Sending email to: ${payload.to}`);

    const response = await fetch(
      `${supabaseUrl}/functions/v1/send-verification-email`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${supabaseKey}`,
        },
        body: JSON.stringify(payload),
      }
    );

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      console.error(`❌ Email sending failed (${response.status}):`, errorData);
      throw new Error(
        errorData.error || `Email service returned ${response.status}`
      );
    }

    const result = (await response.json()) as EmailResponse;
    console.log(`✅ Email sent successfully!`, result);
    return result;
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : 'Unknown error occurred';
    console.error('❌ Error sending email:', errorMessage);
    return {
      success: false,
      error: errorMessage,
    };
  }
}

/**
 * Send email verification with OTP code
 */
export async function sendVerificationEmailWithNodemailer(
  email: string,
  code: string
): Promise<EmailResponse> {
  const template = emailTemplates.getVerificationEmailTemplate(code);
  const payload: EmailPayload = {
    to: email,
    subject: template.subject,
    html: template.html,
    text: template.text,
  };

  return sendEmailWithNodemailer(payload);
}

/**
 * Send welcome email to new user
 */
export async function sendWelcomeEmailWithNodemailer(
  email: string,
  displayName: string,
  role: 'donor' | 'recipient' | 'hospital' | 'admin'
): Promise<EmailResponse> {
  const template = emailTemplates.getWelcomeEmailTemplate(displayName, role);
  const payload: EmailPayload = {
    to: email,
    subject: template.subject,
    html: template.html,
    text: template.text,
  };

  return sendEmailWithNodemailer(payload);
}

/**
 * Send organ match notification
 */
export async function sendMatchNotificationEmail(
  email: string,
  matchDetails: {
    name: string;
    organType: string;
    compatibilityScore?: number;
  }
): Promise<EmailResponse> {
  const template = emailTemplates.getMatchNotificationTemplate(
    matchDetails.name,
    matchDetails.organType,
    matchDetails.compatibilityScore
  );

  const payload: EmailPayload = {
    to: email,
    subject: template.subject,
    html: template.html,
    text: template.text,
  };

  return sendEmailWithNodemailer(payload);
}

/**
 * Send password reset email
 */
export async function sendPasswordResetEmail(
  email: string,
  resetLink: string,
  userName?: string
): Promise<EmailResponse> {
  const template = emailTemplates.getPasswordResetEmailTemplate(
    resetLink,
    userName
  );

  const payload: EmailPayload = {
    to: email,
    subject: template.subject,
    html: template.html,
    text: template.text,
  };

  return sendEmailWithNodemailer(payload);
}

/**
 * Send admin notification for new donor registration
 */
export async function sendAdminNewDonorNotification(
  adminEmail: string,
  donorName: string,
  organType: string
): Promise<EmailResponse> {
  const template = emailTemplates.getAdminNewDonorTemplate(
    donorName,
    organType
  );

  const payload: EmailPayload = {
    to: adminEmail,
    subject: template.subject,
    html: template.html,
    text: template.text,
  };

  return sendEmailWithNodemailer(payload);
}

/**
 * Send admin notification for new recipient registration
 */
export async function sendAdminNewRecipientNotification(
  adminEmail: string,
  recipientName: string,
  organNeeded: string,
  urgency: string
): Promise<EmailResponse> {
  const template = emailTemplates.getAdminNewRecipientTemplate(
    recipientName,
    organNeeded,
    urgency
  );

  const payload: EmailPayload = {
    to: adminEmail,
    subject: template.subject,
    html: template.html,
    text: template.text,
  };

  return sendEmailWithNodemailer(payload);
}

/**
 * Send match status update to donor or recipient
 */
export async function sendMatchStatusUpdate(
  email: string,
  name: string,
  organType: string,
  status: 'approved' | 'rejected' | 'pending',
  message?: string
): Promise<EmailResponse> {
  const template = emailTemplates.getMatchStatusUpdateTemplate(
    name,
    organType,
    status,
    message
  );

  const payload: EmailPayload = {
    to: email,
    subject: template.subject,
    html: template.html,
    text: template.text,
  };

  return sendEmailWithNodemailer(payload);
}
