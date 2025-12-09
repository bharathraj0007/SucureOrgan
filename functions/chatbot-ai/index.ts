const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Requested-With',
};

// Helper to create responses WITH CORS
function jsonResponse(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json', ...corsHeaders },
  });
}

function errorResponse(message: string, status = 500) {
  return new Response(JSON.stringify({ error: message, success: false }), {
    status,
    headers: { 'Content-Type': 'application/json', ...corsHeaders },
  });
}

const SYSTEM_PROMPT = `You are a helpful AI assistant for the Organ Donation Management System. You help users with:
- Information about organ donation process
- Questions about registration (donor or recipient)
- Understanding blood type compatibility
- General FAQs about organ donation
- Navigation help within the application

Be concise, helpful, and compassionate. If asked about medical advice, recommend consulting healthcare professionals.
Keep responses under 150 words unless more detail is specifically requested.`;

Deno.serve(async (req: Request) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  try {
    const body = await req.json();
    const userMessage = body.message;
    const chatHistory = body.history || [];

    if (!userMessage) {
      return errorResponse('Message is required', 400);
    }

    // Build messages array for OpenAI-compatible API
    const messages = [
      { role: 'system', content: SYSTEM_PROMPT },
      ...chatHistory.map((m: { role: string; content: string }) => ({
        role: m.role,
        content: m.content,
      })),
      { role: 'user', content: userMessage },
    ];

    // Use Blink's AI API endpoint directly
    const aiResponse = await fetch('https://core.blink.new/api/ai/text', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Project-Id': 'online-secure-organ-donation-management-system-87lrtq0t',
      },
      body: JSON.stringify({
        messages: messages,
        maxTokens: 500,
        temperature: 0.7,
      }),
    });

    if (!aiResponse.ok) {
      const errorText = await aiResponse.text();
      console.error('AI API error:', aiResponse.status, errorText);
      return errorResponse(`AI service error: ${aiResponse.status}`, 500);
    }

    const aiData = await aiResponse.json();

    if (aiData.text) {
      return jsonResponse({
        text: aiData.text,
        success: true,
      });
    } else {
      return errorResponse('No response generated', 500);
    }

  } catch (error) {
    console.error('Chatbot AI error:', error);
    return errorResponse(
      error instanceof Error ? error.message : 'Failed to generate response',
      500
    );
  }
});
