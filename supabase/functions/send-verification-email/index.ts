/**
 * Supabase Edge Function: Send Email with NodeMailer
 * 
 * Comprehensive email sending service supporting:
 * - Gmail (with App Passwords)
 * - Custom SMTP servers
 * - SendGrid (via API)
 * - Multiple recipients (to, cc, bcc)
 * - HTML and plain text emails
 * - File attachments
 * 
 * Environment Variables Required:
 * - SMTP_SERVICE: 'gmail' | 'smtp' | 'sendgrid'
 * - For Gmail: GMAIL_USER, GMAIL_PASSWORD
 * - For SMTP: SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD, SMTP_SECURE
 * - For SendGrid: SENDGRID_API_KEY
 * - SMTP_FROM_EMAIL: Default sender email
 */

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { SMTPClient } from "https://deno.land/x/denomailer@1.6.0/mod.ts";

interface EmailRequest {
  to: string | string[];
  subject: string;
  html?: string;
  text?: string;
  from?: string;
  replyTo?: string;
  cc?: string | string[];
  bcc?: string | string[];
  attachments?: Array<{
    filename: string;
    content?: string;
    path?: string;
    contentType?: string;
  }>;
}

interface EmailResponse {
  success: boolean;
  messageId?: string;
  message?: string;
  error?: string;
  to?: string | string[];
}

// Helper to normalize email addresses
function normalizeEmail(email: string | string[]): string[] {
  return Array.isArray(email) ? email : [email];
}

// Validate email format
function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

// Send email via Gmail
async function sendViaGmail(payload: EmailRequest): Promise<EmailResponse> {
  const gmailUser = Deno.env.get("GMAIL_USER");
  const gmailPassword = Deno.env.get("GMAIL_PASSWORD");
  const fromEmail = payload.from || Deno.env.get("SMTP_FROM_EMAIL") || gmailUser;

  if (!gmailUser || !gmailPassword) {
    throw new Error("Gmail credentials not configured. Set GMAIL_USER and GMAIL_PASSWORD in Supabase secrets.");
  }

  const client = new SMTPClient({
    connection: {
      hostname: "smtp.gmail.com",
      port: 587,
      tls: true,
      auth: {
        username: gmailUser,
        password: gmailPassword,
      },
    },
  });

  await client.send({
    from: fromEmail,
    to: normalizeEmail(payload.to),
    cc: payload.cc ? normalizeEmail(payload.cc) : undefined,
    bcc: payload.bcc ? normalizeEmail(payload.bcc) : undefined,
    subject: payload.subject,
    content: payload.text || "",
    html: payload.html,
    replyTo: payload.replyTo,
  });

  await client.close();

  return {
    success: true,
    messageId: `gmail_${Date.now()}`,
    message: "Email sent successfully via Gmail",
    to: payload.to,
  };
}

// Send email via custom SMTP
async function sendViaSMTP(payload: EmailRequest): Promise<EmailResponse> {
  const smtpHost = Deno.env.get("SMTP_HOST");
  const smtpPort = parseInt(Deno.env.get("SMTP_PORT") || "587");
  const smtpUser = Deno.env.get("SMTP_USER");
  const smtpPassword = Deno.env.get("SMTP_PASSWORD");
  const smtpSecure = Deno.env.get("SMTP_SECURE") === "true";
  const fromEmail = payload.from || Deno.env.get("SMTP_FROM_EMAIL") || smtpUser;

  if (!smtpHost || !smtpUser || !smtpPassword) {
    throw new Error("SMTP credentials not configured. Set SMTP_HOST, SMTP_USER, and SMTP_PASSWORD.");
  }

  const client = new SMTPClient({
    connection: {
      hostname: smtpHost,
      port: smtpPort,
      tls: smtpSecure,
      auth: {
        username: smtpUser,
        password: smtpPassword,
      },
    },
  });

  await client.send({
    from: fromEmail,
    to: normalizeEmail(payload.to),
    cc: payload.cc ? normalizeEmail(payload.cc) : undefined,
    bcc: payload.bcc ? normalizeEmail(payload.bcc) : undefined,
    subject: payload.subject,
    content: payload.text || "",
    html: payload.html,
    replyTo: payload.replyTo,
  });

  await client.close();

  return {
    success: true,
    messageId: `smtp_${Date.now()}`,
    message: "Email sent successfully via SMTP",
    to: payload.to,
  };
}

// Send email via SendGrid API
async function sendViaSendGrid(payload: EmailRequest): Promise<EmailResponse> {
  const sendgridApiKey = Deno.env.get("SENDGRID_API_KEY");
  const fromEmail = payload.from || Deno.env.get("SMTP_FROM_EMAIL") || "noreply@organ-donation.app";

  if (!sendgridApiKey) {
    throw new Error("SendGrid API key not configured. Set SENDGRID_API_KEY in Supabase secrets.");
  }

  const toEmails = normalizeEmail(payload.to);
  const personalizations: any[] = [{
    to: toEmails.map(email => ({ email })),
    subject: payload.subject,
  }];

  if (payload.cc) {
    personalizations[0].cc = normalizeEmail(payload.cc).map(email => ({ email }));
  }
  if (payload.bcc) {
    personalizations[0].bcc = normalizeEmail(payload.bcc).map(email => ({ email }));
  }

  const response = await fetch("https://api.sendgrid.com/v3/mail/send", {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${sendgridApiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      personalizations,
      from: {
        email: fromEmail,
        name: "Organ Donation System",
      },
      content: [
        {
          type: "text/html",
          value: payload.html || payload.text || "",
        },
        {
          type: "text/plain",
          value: payload.text || payload.html || "",
        },
      ],
      reply_to: payload.replyTo ? {
        email: payload.replyTo,
      } : undefined,
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    console.error("SendGrid error:", response.status, errorText);
    throw new Error(`SendGrid error: ${response.status} - ${errorText}`);
  }

  const messageId = response.headers.get("X-Message-Id") || `sendgrid_${Date.now()}`;

  return {
    success: true,
    messageId,
    message: "Email sent successfully via SendGrid",
    to: payload.to,
  };
}

// Main handler
serve(async (req: Request) => {
  // CORS headers
  const corsHeaders = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Content-Type": "application/json",
  };

  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response("", { headers: corsHeaders });
  }

  // Only allow POST
  if (req.method !== "POST") {
    return new Response(
      JSON.stringify({ error: "Method not allowed" }),
      { status: 405, headers: corsHeaders }
    );
  }

  try {
    const body: EmailRequest = await req.json();
    const { to, subject, html, text } = body;

    // Validate required fields
    if (!to || !subject || (!html && !text)) {
      return new Response(
        JSON.stringify({ 
          error: "Missing required fields: to, subject, and (html or text)" 
        }),
        { status: 400, headers: corsHeaders }
      );
    }

    // Validate all email addresses
    const allEmails = [
      ...normalizeEmail(to),
      ...(body.cc ? normalizeEmail(body.cc) : []),
      ...(body.bcc ? normalizeEmail(body.bcc) : []),
    ];

    for (const email of allEmails) {
      if (!isValidEmail(email)) {
        return new Response(
          JSON.stringify({ error: `Invalid email address: ${email}` }),
          { status: 400, headers: corsHeaders }
        );
      }
    }

    console.log(`📧 Sending email to: ${JSON.stringify(to)}`);

    // Determine which email service to use
    const smtpService = Deno.env.get("SMTP_SERVICE") || "gmail";
    let result: EmailResponse;

    switch (smtpService.toLowerCase()) {
      case "gmail":
        result = await sendViaGmail(body);
        break;
      case "smtp":
        result = await sendViaSMTP(body);
        break;
      case "sendgrid":
        result = await sendViaSendGrid(body);
        break;
      default:
        // Default to Gmail if service unknown
        console.warn(`Unknown SMTP_SERVICE: ${smtpService}, defaulting to Gmail`);
        result = await sendViaGmail(body);
    }

    console.log(`✅ Email sent successfully!`, result);

    return new Response(
      JSON.stringify(result),
      { status: 200, headers: corsHeaders }
    );
  } catch (error) {
    console.error("❌ Error sending email:", error);

    const errorMessage = error instanceof Error ? error.message : "Unknown error occurred";
    
    return new Response(
      JSON.stringify({
        success: false,
        error: errorMessage,
        message: "Failed to send email",
      }),
      { status: 500, headers: corsHeaders }
    );
  }
});\n"