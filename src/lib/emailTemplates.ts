/**
 * Email Templates for Organ Donation Management System
 * 
 * Professional HTML and plain text email templates for all system emails
 * All templates follow consistent branding and include responsive design
 */

interface EmailTemplate {
  subject: string;
  html: string;
  text: string;
}

const APP_NAME = 'Organ Donation Management System';
const APP_URL = typeof window !== 'undefined' ? window.location.origin : 'https://organ-donation.app';
const SUPPORT_EMAIL = 'support@organ-donation.app';

/**
 * Common email footer
 */
const getEmailFooter = () => `
  <div style="background: #f9fafb; padding: 20px; text-align: center; border-radius: 0 0 8px 8px; border: 1px solid #e5e7eb;">
    <p style="margin: 0 0 10px 0; font-size: 13px; color: #6b7280;">
      Questions? Contact us at ${SUPPORT_EMAIL}
    </p>
    <p style="margin: 0; font-size: 12px; color: #9ca3af;">
      © ${new Date().getFullYear()} ${APP_NAME}. All rights reserved.
    </p>
  </div>
`;

/**
 * Email verification with OTP code
 */
export function getVerificationEmailTemplate(code: string): EmailTemplate {
  return {
    subject: 'Your Email Verification Code',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: linear-gradient(135deg, #DC2626 0%, #EF4444 100%); color: white; padding: 40px; text-align: center; border-radius: 8px 8px 0 0;">
          <h1 style="margin: 0 0 20px 0; font-size: 28px;">Verification Code</h1>
          <p style="margin: 0 0 30px 0; font-size: 16px; opacity: 0.9;">Your email verification code is:</p>
          <div style="background: rgba(255, 255, 255, 0.1); padding: 20px; border-radius: 8px; margin-bottom: 30px;">
            <p style="margin: 0; font-size: 48px; font-weight: bold; letter-spacing: 8px; font-family: monospace;">${code}</p>
          </div>
          <p style="margin: 0; font-size: 14px; opacity: 0.8;">This code expires in 10 minutes</p>
        </div>
        <div style="background: white; padding: 30px; border-left: 1px solid #e5e7eb; border-right: 1px solid #e5e7eb;">
          <p style="margin: 0; font-size: 14px; color: #666; text-align: center;">
            If you didn't request this code, please ignore this email or contact support.
          </p>
        </div>
        ${getEmailFooter()}
      </div>
    `,
    text: `Your email verification code is: ${code}\n\nThis code expires in 10 minutes.\n\nIf you didn't request this, please ignore this email.\n\n${APP_NAME}`,
  };
}

/**
 * Welcome email for new users
 */
export function getWelcomeEmailTemplate(
  displayName: string,
  role: 'donor' | 'recipient' | 'hospital' | 'admin'
): EmailTemplate {
  const roleMessages = {
    donor: 'Thank you for registering as a donor. Your generosity can save lives.',
    recipient: 'Thank you for registering. We are committed to helping you find a match.',
    hospital: 'Thank you for joining our network. Your facility will help coordinate life-saving donations.',
    admin: 'Welcome to the admin panel. You have full system access.',
  };

  return {
    subject: `Welcome to ${APP_NAME}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: linear-gradient(135deg, #DC2626 0%, #EF4444 100%); color: white; padding: 40px; text-align: center; border-radius: 8px 8px 0 0;">
          <h1 style="margin: 0; font-size: 32px;">Welcome${displayName ? `, ${displayName}` : ''}!</h1>
        </div>
        <div style="background: white; padding: 30px; border-left: 1px solid #e5e7eb; border-right: 1px solid #e5e7eb;">
          <p style="margin: 0 0 20px 0; font-size: 16px; color: #374151; line-height: 1.6;">
            ${roleMessages[role]}
          </p>
          <p style="margin: 0 0 20px 0; font-size: 14px; color: #6b7280; line-height: 1.6;">
            Your account is now active and ready to use. Get started by logging into your dashboard.
          </p>
          <div style="text-align: center; margin: 30px 0;">
            <a href="${APP_URL}/dashboard" style="display: inline-block; background: #DC2626; color: white; padding: 14px 32px; text-decoration: none; border-radius: 8px; font-weight: bold; font-size: 16px;">
              Go to Dashboard
            </a>
          </div>
        </div>
        ${getEmailFooter()}
      </div>
    `,
    text: `Welcome${displayName ? `, ${displayName}` : ''}!\n\n${roleMessages[role]}\n\nYour account is now active. Visit your dashboard:\n${APP_URL}/dashboard\n\n${APP_NAME}`,
  };
}

/**
 * Organ match notification
 */
export function getMatchNotificationTemplate(
  name: string,
  organType: string,
  compatibilityScore?: number
): EmailTemplate {
  return {
    subject: '🎉 New Organ Match Found - Urgent Action Required',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: linear-gradient(135deg, #10b981 0%, #34d399 100%); color: white; padding: 40px; text-align: center; border-radius: 8px 8px 0 0;">
          <h1 style="margin: 0 0 10px 0; font-size: 32px;">🎉 Match Found!</h1>
          <p style="margin: 0; font-size: 16px; opacity: 0.9;">A potential organ match has been identified</p>
        </div>
        <div style="background: white; padding: 30px; border-left: 1px solid #e5e7eb; border-right: 1px solid #e5e7eb;">
          <p style="margin: 0 0 20px 0; font-size: 16px; color: #374151; line-height: 1.6;">
            Dear ${name},<br><br>
            Great news! We found a potential match for organ donation. Please review the details below and log in to your dashboard immediately.
          </p>
          <div style="background: #f9fafb; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <h3 style="margin: 0 0 15px 0; color: #111827; font-size: 18px;">Match Details</h3>
            <table style="width: 100%; border-collapse: collapse;">
              <tr>
                <td style="padding: 8px 0; color: #6b7280; font-size: 14px;">Organ Type:</td>
                <td style="padding: 8px 0; color: #111827; font-weight: bold; font-size: 14px;">${organType}</td>
              </tr>
              ${compatibilityScore ? `
              <tr>
                <td style="padding: 8px 0; color: #6b7280; font-size: 14px;">Compatibility:</td>
                <td style="padding: 8px 0; color: #10b981; font-weight: bold; font-size: 14px;">${compatibilityScore}%</td>
              </tr>` : ''}
            </table>
          </div>
          <div style="text-align: center; margin: 30px 0;">
            <a href="${APP_URL}/dashboard" style="display: inline-block; background: #DC2626; color: white; padding: 14px 32px; text-decoration: none; border-radius: 8px; font-weight: bold; font-size: 16px;">
              View Match Details
            </a>
          </div>
          <div style="background: #fef3c7; border-left: 4px solid #f59e0b; padding: 15px; border-radius: 4px;">
            <p style="margin: 0; font-size: 14px; color: #92400e;">
              <strong>⚠️ Time Sensitive:</strong> Please log in immediately. Quick action is critical for successful organ transplantation.
            </p>
          </div>
        </div>
        ${getEmailFooter()}
      </div>
    `,
    text: `🎉 MATCH FOUND - URGENT ACTION REQUIRED\n\nDear ${name},\n\nGreat news! A potential organ match has been identified.\n\nMatch Details:\n- Organ Type: ${organType}\n${compatibilityScore ? `- Compatibility: ${compatibilityScore}%\n` : ''}\n\nPlease log in immediately:\n${APP_URL}/dashboard\n\n⚠️ TIME SENSITIVE: Quick action is critical.\n\n${APP_NAME}`,
  };
}

/**
 * Password reset email
 */
export function getPasswordResetEmailTemplate(
  resetLink: string,
  userName?: string
): EmailTemplate {
  return {
    subject: 'Password Reset Request',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: linear-gradient(135deg, #DC2626 0%, #EF4444 100%); color: white; padding: 40px; text-align: center; border-radius: 8px 8px 0 0;">
          <h1 style="margin: 0; font-size: 28px;">Password Reset</h1>
        </div>
        <div style="background: white; padding: 30px; border-left: 1px solid #e5e7eb; border-right: 1px solid #e5e7eb;">
          <p style="margin: 0 0 20px 0; font-size: 16px; color: #374151;">
            ${userName ? `Hi ${userName},<br><br>` : ''}We received a request to reset your password. Click the button below to create a new password:
          </p>
          <div style="text-align: center; margin: 30px 0;">
            <a href="${resetLink}" style="display: inline-block; background: #DC2626; color: white; padding: 14px 32px; text-decoration: none; border-radius: 8px; font-weight: bold; font-size: 16px;">
              Reset Password
            </a>
          </div>
          <div style="background: #fef2f2; border-left: 4px solid #DC2626; padding: 15px; border-radius: 4px;">
            <p style="margin: 0; font-size: 13px; color: #991b1b;">
              <strong>Security Notice:</strong><br>
              • This link expires in 24 hours<br>
              • If you didn't request this, ignore this email<br>
              • Never share this link with anyone
            </p>
          </div>
        </div>
        ${getEmailFooter()}
      </div>
    `,
    text: `Password Reset Request\n\n${userName ? `Hi ${userName},\n\n` : ''}Click the link below to reset your password:\n${resetLink}\n\nThis link expires in 24 hours.\n\nIf you didn't request this, please ignore this email.\n\n${APP_NAME}`,
  };
}

/**
 * Admin notification - new donor registration
 */
export function getAdminNewDonorTemplate(
  donorName: string,
  organType: string
): EmailTemplate {
  return {
    subject: `[Admin] New Donor Registration - ${organType}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%); color: white; padding: 30px; text-align: center; border-radius: 8px 8px 0 0;">
          <h1 style="margin: 0; font-size: 24px;">New Donor Registration</h1>
        </div>
        <div style="background: white; padding: 30px; border-left: 1px solid #e5e7eb; border-right: 1px solid #e5e7eb;">
          <p style="margin: 0 0 20px 0; font-size: 16px; color: #374151;">
            A new donor has registered in the system:
          </p>
          <div style="background: #f9fafb; padding: 15px; border-radius: 6px; margin: 15px 0;">
            <p style="margin: 0 0 8px 0; font-size: 14px; color: #6b7280;">Donor Name:</p>
            <p style="margin: 0 0 15px 0; font-size: 16px; color: #111827; font-weight: bold;">${donorName}</p>
            <p style="margin: 0 0 8px 0; font-size: 14px; color: #6b7280;">Organ Type:</p>
            <p style="margin: 0; font-size: 16px; color: #111827; font-weight: bold;">${organType}</p>
          </div>
          <div style="text-align: center; margin: 25px 0;">
            <a href="${APP_URL}/dashboard" style="display: inline-block; background: #3b82f6; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold;">
              View in Admin Dashboard
            </a>
          </div>
        </div>
        ${getEmailFooter()}
      </div>
    `,
    text: `[ADMIN] New Donor Registration\n\nA new donor has registered:\n\nDonor: ${donorName}\nOrgan Type: ${organType}\n\nView in dashboard:\n${APP_URL}/dashboard\n\n${APP_NAME}`,
  };
}

/**
 * Admin notification - new recipient registration
 */
export function getAdminNewRecipientTemplate(
  recipientName: string,
  organNeeded: string,
  urgency: string
): EmailTemplate {
  return {
    subject: `[Admin] New Recipient Registration - ${organNeeded} (${urgency})`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%); color: white; padding: 30px; text-align: center; border-radius: 8px 8px 0 0;">
          <h1 style="margin: 0; font-size: 24px;">New Recipient Registration</h1>
        </div>
        <div style="background: white; padding: 30px; border-left: 1px solid #e5e7eb; border-right: 1px solid #e5e7eb;">
          <p style="margin: 0 0 20px 0; font-size: 16px; color: #374151;">
            A new recipient has registered in the system:
          </p>
          <div style="background: #f9fafb; padding: 15px; border-radius: 6px; margin: 15px 0;">
            <p style="margin: 0 0 8px 0; font-size: 14px; color: #6b7280;">Recipient Name:</p>
            <p style="margin: 0 0 15px 0; font-size: 16px; color: #111827; font-weight: bold;">${recipientName}</p>
            <p style="margin: 0 0 8px 0; font-size: 14px; color: #6b7280;">Organ Needed:</p>
            <p style="margin: 0 0 15px 0; font-size: 16px; color: #111827; font-weight: bold;">${organNeeded}</p>
            <p style="margin: 0 0 8px 0; font-size: 14px; color: #6b7280;">Urgency Level:</p>
            <p style="margin: 0; font-size: 16px; color: ${urgency === 'critical' ? '#DC2626' : urgency === 'high' ? '#f59e0b' : '#10b981'}; font-weight: bold;">${urgency.toUpperCase()}</p>
          </div>
          <div style="text-align: center; margin: 25px 0;">
            <a href="${APP_URL}/dashboard" style="display: inline-block; background: #f59e0b; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold;">
              View in Admin Dashboard
            </a>
          </div>
        </div>
        ${getEmailFooter()}
      </div>
    `,
    text: `[ADMIN] New Recipient Registration\n\nA new recipient has registered:\n\nRecipient: ${recipientName}\nOrgan Needed: ${organNeeded}\nUrgency: ${urgency.toUpperCase()}\n\nView in dashboard:\n${APP_URL}/dashboard\n\n${APP_NAME}`,
  };
}

/**
 * Match status update email
 */
export function getMatchStatusUpdateTemplate(
  name: string,
  organType: string,
  status: 'approved' | 'rejected' | 'pending',
  message?: string
): EmailTemplate {
  const statusConfig = {
    approved: {
      color: '#10b981',
      emoji: '✅',
      title: 'Match Approved',
      text: 'Your organ match has been approved and is moving forward.',
    },
    rejected: {
      color: '#DC2626',
      emoji: '❌',
      title: 'Match Status Update',
      text: 'We regret to inform you that this match could not proceed.',
    },
    pending: {
      color: '#f59e0b',
      emoji: '⏳',
      title: 'Match Under Review',
      text: 'Your organ match is currently under review by our medical team.',
    },
  };

  const config = statusConfig[status];

  return {
    subject: `${config.emoji} Match Status Update - ${organType}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: linear-gradient(135deg, ${config.color} 0%, ${config.color}dd 100%); color: white; padding: 40px; text-align: center; border-radius: 8px 8px 0 0;">
          <h1 style="margin: 0 0 10px 0; font-size: 28px;">${config.emoji} ${config.title}</h1>
          <p style="margin: 0; font-size: 16px; opacity: 0.9;">${organType}</p>
        </div>
        <div style="background: white; padding: 30px; border-left: 1px solid #e5e7eb; border-right: 1px solid #e5e7eb;">
          <p style="margin: 0 0 20px 0; font-size: 16px; color: #374151; line-height: 1.6;">
            Dear ${name},<br><br>
            ${config.text}
          </p>
          ${message ? `
            <div style="background: #f9fafb; border-left: 4px solid ${config.color}; padding: 15px; border-radius: 4px; margin: 20px 0;">
              <p style="margin: 0; font-size: 14px; color: #374151;">
                <strong>Additional Information:</strong><br>${message}
              </p>
            </div>
          ` : ''}
          <div style="text-align: center; margin: 30px 0;">
            <a href="${APP_URL}/dashboard" style="display: inline-block; background: ${config.color}; color: white; padding: 14px 32px; text-decoration: none; border-radius: 8px; font-weight: bold; font-size: 16px;">
              View Dashboard
            </a>
          </div>
        </div>
        ${getEmailFooter()}
      </div>
    `,
    text: `${config.emoji} ${config.title} - ${organType}\n\nDear ${name},\n\n${config.text}\n\n${message ? `Additional Information:\n${message}\n\n` : ''}View dashboard:\n${APP_URL}/dashboard\n\n${APP_NAME}`,
  };
}
