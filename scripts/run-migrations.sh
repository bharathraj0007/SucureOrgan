#!/bin/bash
# Run migrations via Supabase edge function

# Get environment variables
source .env.local 2>/dev/null || true

SUPABASE_URL="${SUPABASE_URL:-https://hirqccnviqtgboofafau.supabase.co}"
PROJECT_ID="hirqccnviqtgboofafau"

# Construct function URL
FUNCTION_URL="${SUPABASE_URL}/functions/v1/run-migrations"

echo "🚀 Running migrations via Supabase edge function..."
echo "📍 Function URL: $FUNCTION_URL"
echo ""

# Call the migration runner function
RESPONSE=$(curl -X POST "$FUNCTION_URL" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer ${VITE_SUPABASE_ANON_KEY}" \
  --data '{}' \
  2>&1)

echo "📋 Migration Response:"
echo "$RESPONSE" | jq . 2>/dev/null || echo "$RESPONSE"
echo ""

# Check for success
if echo "$RESPONSE" | grep -q '"success":true'; then
  echo "✅ Migrations executed successfully!"
  exit 0
else
  echo "❌ Migration failed!"
  exit 1
fi
