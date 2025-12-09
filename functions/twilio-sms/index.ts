import { serve } from "https://deno.land/std@0.177.0/http/server.ts";

// CORS headers helper
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Requested-With",
};

function jsonResponse(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", ...corsHeaders },
  });
}

function errorResponse(message: string, status = 500) {
  return new Response(JSON.stringify({ error: message }), {
    status,
    headers: { "Content-Type": "application/json", ...corsHeaders },
  });
}

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return errorResponse("Method not allowed", 405);
  }

  try {
    const body = await req.json();
    const { phone, code, action } = body;

    // Validate required fields
    if (!phone) {
      return errorResponse("Phone number is required", 400);
    }

    // Get Twilio credentials from environment
    const twilioAccountSid = Deno.env.get("TWILIO_ACCOUNT_SID");
    const twilioAuthToken = Deno.env.get("TWILIO_AUTH_TOKEN");
    const twilioPhoneNumber = Deno.env.get("TWILIO_PHONE_NUMBER");

    // Check if Twilio is configured
    if (!twilioAccountSid || !twilioAuthToken || !twilioPhoneNumber) {
      console.error("❌ Twilio credentials not configured");
      console.log("Missing credentials check:");
      console.log("- TWILIO_ACCOUNT_SID:", twilioAccountSid ? "✓ Set" : "✗ Missing");
      console.log("- TWILIO_AUTH_TOKEN:", twilioAuthToken ? "✓ Set" : "✗ Missing");
      console.log("- TWILIO_PHONE_NUMBER:", twilioPhoneNumber ? "✓ Set" : "✗ Missing");
      
      return errorResponse(
        "Twilio credentials not configured. Please add TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, and TWILIO_PHONE_NUMBER to your secrets.",
        503
      );
    }

    // Normalize phone number - ensure it has country code
    let normalizedPhone = phone.trim().replace(/[\s\-\(\)]/g, "");
    if (!normalizedPhone.startsWith("+")) {
      // Assume US number if no country code
      if (normalizedPhone.length === 10) {
        normalizedPhone = "+1" + normalizedPhone;
      } else {
        normalizedPhone = "+" + normalizedPhone;
      }
    }

    console.log(`📱 Processing SMS request for: ${normalizedPhone}`);

    // Handle different actions
    if (action === "send_otp") {
      // Generate OTP if not provided
      const otp = code || Math.floor(100000 + Math.random() * 900000).toString();
      
      // Send SMS via Twilio
      const twilioUrl = `https://api.twilio.com/2010-04-01/Accounts/${twilioAccountSid}/Messages.json`;
      const credentials = btoa(`${twilioAccountSid}:${twilioAuthToken}`);

      const message = `Your Organ Donation System verification code is: ${otp}. This code expires in 10 minutes. Do not share this code with anyone.`;

      console.log(`📤 Sending OTP via Twilio to ${normalizedPhone}...`);

      const twilioResponse = await fetch(twilioUrl, {
        method: "POST",
        headers: {
          "Authorization": `Basic ${credentials}`,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: new URLSearchParams({
          From: twilioPhoneNumber,
          To: normalizedPhone,
          Body: message,
        }).toString(),
      });

      const responseText = await twilioResponse.text();
      
      if (!twilioResponse.ok) {
        console.error("❌ Twilio API error:", responseText);
        
        // Parse Twilio error for better messaging
        try {
          const twilioError = JSON.parse(responseText);
          if (twilioError.code === 21211) {
            return errorResponse("Invalid phone number format. Please include country code (e.g., +1 for US).", 400);
          } else if (twilioError.code === 21608) {
            return errorResponse("This phone number is not verified. For trial accounts, verify the number in Twilio console.", 400);
          } else if (twilioError.code === 21614) {
            return errorResponse("Phone number is not capable of receiving SMS.", 400);
          }
          return errorResponse(`Twilio error: ${twilioError.message}`, 500);
        } catch {
          return errorResponse(`Failed to send SMS: ${responseText}`, 500);
        }
      }

      const result = JSON.parse(responseText);
      console.log("✅ SMS sent successfully! SID:", result.sid);

      return jsonResponse({
        success: true,
        message: "Verification code sent successfully",
        sid: result.sid,
        phone: normalizedPhone,
        // Return OTP for storage purposes (secure because this goes to our backend)
        otp: otp,
      });
    }

    // Default action: just send the provided code
    if (!code) {
      return errorResponse("Verification code is required", 400);
    }

    // Send SMS via Twilio
    const twilioUrl = `https://api.twilio.com/2010-04-01/Accounts/${twilioAccountSid}/Messages.json`;
    const credentials = btoa(`${twilioAccountSid}:${twilioAuthToken}`);

    const message = `Your Organ Donation System verification code is: ${code}. This code expires in 10 minutes. Do not share this code with anyone.`;

    console.log(`📤 Sending SMS via Twilio to ${normalizedPhone}...`);

    const twilioResponse = await fetch(twilioUrl, {
      method: "POST",
      headers: {
        "Authorization": `Basic ${credentials}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({
        From: twilioPhoneNumber,
        To: normalizedPhone,
        Body: message,
      }).toString(),
    });

    const responseText = await twilioResponse.text();
    
    if (!twilioResponse.ok) {
      console.error("❌ Twilio API error:", responseText);
      
      // Parse Twilio error for better messaging
      try {
        const twilioError = JSON.parse(responseText);
        if (twilioError.code === 21211) {
          return errorResponse("Invalid phone number format. Please include country code (e.g., +1 for US).", 400);
        } else if (twilioError.code === 21608) {
          return errorResponse("This phone number is not verified. For trial accounts, verify the number in Twilio console.", 400);
        } else if (twilioError.code === 21614) {
          return errorResponse("Phone number is not capable of receiving SMS.", 400);
        }
        return errorResponse(`Twilio error: ${twilioError.message}`, 500);
      } catch {
        return errorResponse(`Failed to send SMS: ${responseText}`, 500);
      }
    }

    const result = JSON.parse(responseText);
    console.log("✅ SMS sent successfully! SID:", result.sid);

    return jsonResponse({
      success: true,
      message: "Verification code sent successfully",
      sid: result.sid,
      phone: normalizedPhone,
    });

  } catch (error) {
    console.error("❌ Edge function error:", error);
    return errorResponse(
      error instanceof Error ? error.message : "Internal server error"
    );
  }
});
