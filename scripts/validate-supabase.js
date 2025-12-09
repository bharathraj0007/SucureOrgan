#!/usr/bin/env node

/**
 * Validate Supabase Configuration Script
 * 
 * Run this script to verify your Supabase credentials are correctly set up:
 * node scripts/validate-supabase.js
 */

const fs = require('fs');
const path = require('path');

// Colors for terminal output
const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
};

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

function check(condition, passMsg, failMsg) {
  if (condition) {
    log(`✓ ${passMsg}`, 'green');
    return true;
  } else {
    log(`✗ ${failMsg}`, 'red');
    return false;
  }
}

// Main validation
log('\n=== Supabase Configuration Validator ===\n', 'blue');

// 1. Check if .env.local exists
const envLocalPath = path.join(process.cwd(), '.env.local');
const envExists = fs.existsSync(envLocalPath);
check(envExists, '.env.local file exists', '.env.local file not found');

if (!envExists) {
  log('\nℹ  Copy .env.local.example to .env.local and fill in your Supabase credentials', 'yellow');
  process.exit(1);
}

// 2. Parse .env.local
const envContent = fs.readFileSync(envLocalPath, 'utf-8');
const envVars = {};
envContent.split('\n').forEach((line) => {
  const trimmed = line.trim();
  if (trimmed && !trimmed.startsWith('#')) {
    const match = trimmed.match(/^([^=]+)='([^']*)'$/);
    if (match) {
      envVars[match[1]] = match[2];
    }
  }
});

// 3. Check required variables
const requiredVars = [
  'SUPABASE_URL',
  'SUPABASE_ANON_KEY',
  'VITE_SUPABASE_URL',
  'VITE_SUPABASE_ANON_KEY',
];

let allValid = true;
requiredVars.forEach((varName) => {
  const hasVar = envVars[varName] && envVars[varName].trim();
  allValid &= check(
    hasVar,
    `${varName} is set`,
    `${varName} is missing or empty`
  );
});

// 4. Validate URL format
const urlPattern = /^https:\/\/[a-z0-9]+\.supabase\.co$/;
const urlValid = urlPattern.test(envVars.SUPABASE_URL || '');
allValid &= check(
  urlValid,
  `SUPABASE_URL has correct format`,
  `SUPABASE_URL format is invalid (expected: https://[project-id].supabase.co)`
);

// 5. Validate JWT key format
const jwtPattern = /^eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/;
const keyValid = jwtPattern.test(envVars.SUPABASE_ANON_KEY || '');
allValid &= check(
  keyValid,
  `SUPABASE_ANON_KEY has valid JWT format`,
  `SUPABASE_ANON_KEY format is invalid (not a JWT token)`
);

// 6. Extract and display project ID
if (urlValid) {
  const projectId = (envVars.SUPABASE_URL || '').match(/https:\/\/([a-z0-9]+)\.supabase\.co/)?.[1];
  log(`\n📍 Supabase Project ID: ${projectId}`, 'blue');
  log(`🌐 Supabase Project URL: ${envVars.SUPABASE_URL}`, 'blue');
}

// 7. Summary
log('\n' + '='.repeat(40), 'blue');
if (allValid && envVars.SUPABASE_SERVICE_ROLE_KEY) {
  log('✓ All checks passed! Your Supabase configuration looks good.', 'green');
} else if (allValid) {
  log('⚠ Configuration is valid, but SUPABASE_SERVICE_ROLE_KEY is missing.', 'yellow');
  log('  This is only needed for server-side operations (edge functions, APIs).', 'yellow');
} else {
  log('✗ Configuration is incomplete. Please review the errors above.', 'red');
  process.exit(1);
}

log('\nℹ  To switch to a different Supabase project:', 'yellow');
log('  1. Get credentials from: https://supabase.com/dashboard', 'yellow');
log('  2. Update SUPABASE_URL and SUPABASE_ANON_KEY in .env.local', 'yellow');
log('  3. Ensure the new project has all required database tables', 'yellow');
log('  4. Run "npm run dev" to test the connection', 'yellow');
log('\nℹ  For detailed help, see: SUPABASE_CONNECTION_GUIDE.md\n', 'yellow');
