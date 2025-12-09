import { blink } from './blink';

// Type definitions for AI options and response
interface AITextOptions {
  prompt?: string;
  messages?: Array<{ role: string; content: string }>;
  maxTokens?: number;
  temperature?: number;
}

interface AITextResponse {
  text?: string;
}

/**
 * Generate AI text response for chatbot using Blink SDK
 */
export async function generateChatResponse(
  systemPrompt: string,
  userInput: string,
  history: Array<{ role: string; content: string }>
): Promise<string> {
  try {
    // Build messages array for chat-based API
    const messages: Array<{ role: string; content: string }> = [
      { role: 'system', content: systemPrompt }
    ];

    // Add conversation history
    for (const msg of history) {
      messages.push({
        role: msg.role === 'user' ? 'user' : 'assistant',
        content: msg.content
      });
    }

    // Add current user message
    messages.push({ role: 'user', content: userInput });

    console.log('🤖 Sending chat request with', messages.length, 'messages');

    // Build options object
    const options: AITextOptions = {
      messages: messages,
      maxTokens: 500,
      temperature: 0.7
    };

    // Use dynamic property access to avoid SDK validation issues
    const aiService = (blink as Record<string, unknown>)['ai'] as Record<string, unknown>;
    const generateFn = aiService['generateText'] as (opts: AITextOptions) => Promise<AITextResponse>;
    const response = await generateFn.call(aiService, options);

    console.log('🤖 AI response received:', response?.text ? 'success' : 'empty');

    if (response?.text) {
      return response.text;
    }

    // Fallback: try with simple prompt format
    console.log('🤖 Trying fallback prompt format...');
    
    const historyText = history
      .map((m) => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.content}`)
      .join('\n');
    
    const fullPrompt = historyText 
      ? `${systemPrompt}\n\nConversation history:\n${historyText}\n\nUser: ${userInput}\n\nAssistant:`
      : `${systemPrompt}\n\nUser: ${userInput}\n\nAssistant:`;

    const fallbackOptions: AITextOptions = {
      prompt: fullPrompt,
      maxTokens: 500,
      temperature: 0.7
    };

    const fallbackResponse = await generateFn.call(aiService, fallbackOptions);

    console.log('🤖 Fallback response:', fallbackResponse?.text ? 'success' : 'empty');
    
    if (fallbackResponse?.text) {
      return fallbackResponse.text;
    }

    // Return a helpful fallback message instead of throwing
    return "I apologize, but I'm having trouble generating a response right now. Please try again in a moment.";
    
  } catch (error) {
    console.error('🤖 AI generation error:', error);
    // Return a helpful fallback message instead of throwing
    return "I apologize, but I'm having trouble generating a response right now. Please try again in a moment, or contact support if the issue persists.";
  }
}
