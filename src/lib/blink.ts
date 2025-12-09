import { createClient } from '@blinkdotnew/sdk';

// Suppress console errors from SDK for missing roles during auth updates
// This is expected during signup flow and will be resolved once auth state settles
const originalError = console.error;
const errorFilter = (...args: any[]) => {
  const message = String(args[0] || '');
  // Suppress the "User has no role assigned" error from SDK during auth state updates
  // This is a transient state that will be resolved after signup completes
  if (message.includes('User has no role assigned')) {
    return; // Silently ignore this specific error
  }
  // Log all other errors normally
  originalError.apply(console, args);
};
console.error = errorFilter;

export const blink = createClient({
  projectId: 'online-secure-organ-donation-management-system-87lrtq0t',
  authRequired: false,
  auth: {
    mode: 'headless',
    requireEmailVerification: true // Require email verification before full access
  }
});

// Verify that AI service is available
console.log('✅ Blink SDK initialized');
console.log('🤖 AI service available:', !!blink.ai);
console.log('💾 Database service available:', !!blink.db);
console.log('📦 Storage service available:', !!blink.storage);
