import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-admin-token",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const encoder = new TextEncoder();

async function verifyToken(token: string | null, secret: string) {
  if (!token) return false;
  const [payload, signature] = token.split(".");
  if (!payload || !signature) return false;
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signatureBuffer = await crypto.subtle.sign("HMAC", key, encoder.encode(payload));
  const bytes = new Uint8Array(signatureBuffer);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  const expected = btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  if (expected !== signature) return false;
  try {
    const decoded = JSON.parse(atob(payload.replace(/-/g, "+").replace(/_/g, "/")));
    return decoded.exp > Date.now();
  } catch {
    return false;
  }
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const adminPassword = Deno.env.get("ADMIN_PASSWORD");
    if (!adminPassword) throw new Error("Admin authentication is not configured");
    if (!(await verifyToken(req.headers.get("x-admin-token"), adminPassword))) {
      return json({ error: "Unauthorized" }, 401);
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );
    const body = await req.json().catch(() => ({}));
    const action = body.action ?? "list";

    if (action === "list") {
      const { data, error } = await supabase
        .from("issue_reports")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(500);
      if (error) throw error;

      const userIds = [...new Set((data ?? []).map((report: { user_id: string }) => report.user_id))];
      const { data: profiles, error: profilesError } = userIds.length
        ? await supabase.from("profiles").select("user_id, display_name, username").in("user_id", userIds)
        : { data: [], error: null };
      if (profilesError) throw profilesError;

      const profilesByUser = new Map(
        (profiles ?? []).map((profile: { user_id: string; display_name: string | null; username: string | null }) => [profile.user_id, profile]),
      );
      const reports = (data ?? []).map((report: { user_id: string }) => ({
        ...report,
        author_name: profilesByUser.get(report.user_id)?.display_name ?? null,
        author_username: profilesByUser.get(report.user_id)?.username ?? null,
      }));
      return json({ reports });
    }

    if (action === "update_status") {
      const { id, status } = body;
      if (!id || !["new", "reviewed", "resolved", "archived"].includes(status)) {
        return json({ error: "Invalid input" }, 400);
      }
      const { error } = await supabase.from("issue_reports").update({ status }).eq("id", id);
      if (error) throw error;
      return json({ ok: true });
    }

    if (action === "delete") {
      const { id } = body;
      if (!id) return json({ error: "Invalid input" }, 400);
      const { error } = await supabase.from("issue_reports").delete().eq("id", id);
      if (error) throw error;
      return json({ ok: true });
    }

    return json({ error: "Unknown action" }, 400);
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : "Error" }, 500);
  }
});
