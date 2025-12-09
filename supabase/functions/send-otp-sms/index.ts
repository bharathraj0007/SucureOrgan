import { serve } from "https://deno.land/std@0.177.0/http/server.ts";

serve(async (req) => {
  // CORS headers
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      },
    });
  }

  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
    });
  }

  try {
    const { phone, code } = await req.json();

    if (!phone || !code) {
      return new Response(JSON.stringify({ error: 'Missing phone or code' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
      });
    }

    // NOTE: This is a template for SMS delivery
    // You have several options to implement SMS:
    
    // Option 1: Twilio (Recommended)
    // Requires: TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_PHONE_NUMBER
    // Set these in your Supabase project secrets
    
    // Option 2: AWS SNS
    // Requires: AWS credentials and configuration
    
    // Option 3: Firebase SMS (Requires Firebase config)
    
    // Option 4: Custom SMS Provider (e.g., Vonage, MessageBird)
    
    // For development/testing, we'll check if Twilio credentials are available
    const twilioAccountSid = Deno.env.get('TWILIO_ACCOUNT_SID');
    const twilioAuthToken = Deno.env.get('TWILIO_AUTH_TOKEN');
    const twilioPhoneNumber = Deno.env.get('TWILIO_PHONE_NUMBER');

    if (!twilioAccountSid || !twilioAuthToken || !twilioPhoneNumber) {
      console.log('⚠️ Twilio credentials not configured');
      console.log(`📱 [MOCK SMS] Sending to ${phone}: Your verification code is ${code}`);
      
      return new Response(JSON.stringify({
        success: true,
        message: '[DEV MODE] SMS would be sent in production with Twilio credentials',
        phone,
        code,
      }), {
        headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
      });
    }

    // Send SMS via Twilio
    const twilioUrl = `https://api.twilio.com/2010-04-01/Accounts/${twilioAccountSid}/Messages.json`;
    const credentials = btoa(`${twilioAccountSid}:${twilioAuthToken}`);

    const message = `Your verification code is: ${code}. It expires in 10 minutes. Do not share this code.`;

    const twilioResponse = await fetch(twilioUrl, {
      method: 'POST',
      headers: {
        'Authorization': `Basic ${credentials}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        'From': twilioPhoneNumber,
        'To': phone,
        'Body': message,
      }).toString(),
    });

    if (!twilioResponse.ok) {
      const errorData = await twilioResponse.text();
      console.error('❌ Twilio API error:', errorData);
      
      return new Response(JSON.stringify({
        error: 'Failed to send SMS',
        details: errorData,
      }), {
        status: 500,
        headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
      });
    }

    const result = await twilioResponse.json();
    console.log('✅ SMS sent via Twilio:', result.sid);

    return new Response(JSON.stringify({
      success: true,
      message: 'SMS sent successfully',
      sid: result.sid,
      phone,
    }), {
      headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
    });

  } catch (error) {
    console.error('❌ Function error:', error);
    
    return new Response(JSON.stringify({
      error: 'Internal server error',
      message: error instanceof Error ? error.message : 'Unknown error',
    }), {
      status: 500,
      headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
    });
  }
});
