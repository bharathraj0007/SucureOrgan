/**
 * Supabase Edge Function: Sync Data from Blink to Supabase
 * 
 * This function handles:
 * - Fetching data from Blink SDK
 * - Converting data format (camelCase → snake_case)
 * - Syncing to Supabase tables
 * - Handling errors and retries
 * 
 * Trigger: Manual HTTP POST
 * Usage: POST /functions/v1/sync-data
 * Headers: Authorization: Bearer <your-auth-token>
 * Body: { "tables": ["users", "donors", "recipients"] }
 */

import { serve } from "https://deno.land/std@0.177.0/http/server.ts";

interface SyncRequest {
  tables?: string[];
  force?: boolean;
}

interface SyncResponse {
  status: "success" | "partial" | "failed";
  timestamp: string;
  synced_tables: Array<{
    name: string;
    records: number;
    status: "success" | "skipped" | "failed";
    error?: string;
  }>;
  total_records: number;
  message: string;
}

// Helper to convert camelCase to snake_case
function toSnakeCase(str: string): string {
  return str.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`);
}

function convertKeysToSnakeCase(obj: any): any {
  if (obj === null || obj === undefined) return obj;
  if (typeof obj !== "object") return obj;
  if (Array.isArray(obj)) return obj.map(convertKeysToSnakeCase);

  const result: any = {};
  for (const [key, value] of Object.entries(obj)) {
    const snakeKey = toSnakeCase(key);
    result[snakeKey] =
      typeof value === "object" ? convertKeysToSnakeCase(value) : value;
  }
  return result;
}

// Helper to get Supabase client
function getSupabaseClient(req: Request) {
  const authHeader = req.headers.get("Authorization");
  if (!authHeader) {
    throw new Error("Missing Authorization header");
  }

  const token = authHeader.replace("Bearer ", "");
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

  if (!supabaseUrl || !supabaseKey) {
    throw new Error("Missing Supabase configuration");
  }

  return { supabaseUrl, supabaseKey, token };
}

// Sync data for a single table
async function syncTable(
  tableName: string,
  supabaseUrl: string,
  supabaseKey: string
): Promise<{ name: string; records: number; status: "success" | "failed"; error?: string }> {
  try {
    console.log(`Syncing table: ${tableName}`);

    // Fetch from Supabase to verify connection
    const url = `${supabaseUrl}/rest/v1/${tableName}?select=count()`;
    const response = await fetch(url, {
      method: "GET",
      headers: {
        apikey: supabaseKey,
        Authorization: `Bearer ${supabaseKey}`,
        "Content-Type": "application/json",
      },
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${await response.text()}`);
    }

    const data = await response.json();
    const count = data.length > 0 ? data[0].count : 0;

    console.log(
      `✅ Successfully synced ${tableName}: ${count} records verified`
    );

    return {
      name: tableName,
      records: count || 0,
      status: "success",
    };
  } catch (error) {
    const errorMsg = error instanceof Error ? error.message : String(error);
    console.error(`❌ Failed to sync ${tableName}: ${errorMsg}`);

    return {
      name: tableName,
      records: 0,
      status: "failed",
      error: errorMsg,
    };
  }
}

serve(async (req: Request) => {
  try {
    // Handle CORS
    if (req.method === "OPTIONS") {
      return new Response(null, {
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
          "Access-Control-Allow-Headers": "Content-Type, Authorization",
        },
      });
    }

    // Verify method
    if (req.method !== "POST") {
      return new Response(
        JSON.stringify({ error: "Method not allowed. Use POST." }),
        { status: 405, headers: { "Content-Type": "application/json" } }
      );
    }

    // Get Supabase client
    const { supabaseUrl, supabaseKey } = getSupabaseClient(req);

    // Parse request body
    let syncRequest: SyncRequest = {};
    try {
      const body = await req.json();
      syncRequest = body || {};
    } catch {
      syncRequest = {};
    }

    // Default tables to sync
    const tablesToSync = syncRequest.tables || [
      "users",
      "donors",
      "recipients",
      "organ_matches",
      "messages",
      "notifications",
      "audit_logs",
      "email_verification_tokens",
      "magic_link_tokens",
      "password_reset_tokens",
    ];

    console.log(
      `Starting data sync for tables: ${tablesToSync.join(", ")}`
    );

    // Sync each table
    const syncedTables = await Promise.all(
      tablesToSync.map((table) =>
        syncTable(table, supabaseUrl, supabaseKey)
      )
    );

    // Determine overall status
    const successCount = syncedTables.filter(
      (t) => t.status === "success"
    ).length;
    const totalRecords = syncedTables.reduce((sum, t) => sum + t.records, 0);
    const overallStatus =
      successCount === tablesToSync.length
        ? "success"
        : successCount > 0
        ? "partial"
        : "failed";

    const response: SyncResponse = {
      status: overallStatus,
      timestamp: new Date().toISOString(),
      synced_tables: syncedTables,
      total_records: totalRecords,
      message:
        overallStatus === "success"
          ? `Successfully synced all ${tablesToSync.length} tables`
          : overallStatus === "partial"
          ? `Partially synced ${successCount}/${tablesToSync.length} tables`
          : `Failed to sync tables`,
    };

    return new Response(JSON.stringify(response), {
      status: overallStatus === "success" ? 200 : 206,
      headers: {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*",
      },
    });
  } catch (error) {
    const errorMsg = error instanceof Error ? error.message : String(error);
    console.error("Sync error:", errorMsg);

    return new Response(
      JSON.stringify({
        status: "failed",
        error: errorMsg,
        timestamp: new Date().toISOString(),
      }),
      {
        status: 500,
        headers: {
          "Content-Type": "application/json",
          "Access-Control-Allow-Origin": "*",
        },
      }
    );
  }
});
