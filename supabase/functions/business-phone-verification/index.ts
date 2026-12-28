import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return reply({ error: "POST required." }, 405);

  const authHeader = req.headers.get("Authorization") ?? "";
  if (!authHeader.startsWith("Bearer ")) return reply({ error: "Sign in is required." }, 401);

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !anonKey || !serviceKey) return reply({ error: "Verification service is not configured." }, 503);

  const userClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authHeader } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: { user }, error: authError } = await userClient.auth.getUser();
  if (authError || !user) return reply({ error: "Your sign-in session is invalid. Please sign in again." }, 401);

  let body: { action?: string; phone?: string; country_id?: string; code?: string; otp_id?: string };
  try { body = await req.json(); } catch { return reply({ error: "Invalid request." }, 400); }

  const action = String(body.action ?? "");
  const phone = String(body.phone ?? "").trim();
  const countryId = String(body.country_id ?? "").trim();
  if (!["send", "verify"].includes(action)) return reply({ error: "Unsupported action." }, 400);
  if (!/^\+[1-9]\d{7,14}$/.test(phone)) return reply({ error: "Enter a valid international phone number, including its country code." }, 400);
  if (!/^[0-9a-f-]{36}$/i.test(countryId)) return reply({ error: "Choose a valid country." }, 400);

  const db = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: country, error: countryError } = await db.from("countries").select("id").eq("id", countryId).eq("is_active", true).maybeSingle();
  if (countryError || !country) return reply({ error: "The selected country is not available." }, 400);

  const { data: usedByOther, error: lookupError } = await db.from("service_provider_profiles")
    .select("id").eq("phone_e164", phone).neq("user_id", user.id).limit(1);
  if (lookupError) return reply({ error: "Could not check this phone number. Please try again." }, 500);
  if (usedByOther?.length) return reply({ error: "This phone number is already registered to another business account." }, 409);

  const apiKey = Deno.env.get("ROBASE_API_KEY");
  if (!apiKey) return reply({ error: "SMS verification is not configured yet. PRICEWATCH support must add the Robase API key." }, 503);

  if (action === "send") {
    const response = await fetch("https://api.robase.dev/v1/otp/send", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ phone_number: phone, code_length: 6, ttl_seconds: 600 }),
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) {
      const message = typeof result.message === "string" ? result.message : "The SMS provider could not send the code. Please try again later.";
      return reply({ error: message }, response.status === 429 ? 429 : 502);
    }
    const otpId = typeof result.otp_id === "string" ? result.otp_id : typeof result.id === "string" ? result.id : "";
    if (!otpId) return reply({ error: "The SMS provider did not return a verification reference." }, 502);
    const { error: requestError } = await db.from("business_phone_otp_requests").insert({
      otp_id: otpId, user_id: user.id, phone_e164: phone, country_id: countryId,
      expires_at: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
    });
    if (requestError) return reply({ error: "Could not initialise secure verification. Please request a new code." }, 500);
    return reply({ success: true, otp_id: otpId, message: "Verification code sent. It expires in 10 minutes." });
  }

  const otpId = String(body.otp_id ?? "").trim();
  const code = String(body.code ?? "").trim();
  if (!otpId || otpId.length > 160) return reply({ error: "Request a new verification code before continuing." }, 400);
  if (!/^\d{6}$/.test(code)) return reply({ error: "Enter the six-digit code sent to your phone." }, 400);
  const { data: pending, error: pendingError } = await db.from("business_phone_otp_requests")
    .select("otp_id,user_id,phone_e164,country_id,expires_at")
    .eq("otp_id", otpId).eq("user_id", user.id).eq("phone_e164", phone).eq("country_id", countryId)
    .gt("expires_at", new Date().toISOString()).maybeSingle();
  if (pendingError || !pending) return reply({ error: "This verification request is invalid or expired. Request a new code." }, 400);

  const response = await fetch("https://api.robase.dev/v1/otp/verify", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({ otp_id: otpId, code }),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok || result.verified !== true) {
    const message = typeof result.message === "string" ? result.message : "That code is incorrect or has expired. Request a new code and try again.";
    return reply({ error: message }, response.status === 429 ? 429 : 400);
  }

  const { error: saveError } = await db.rpc("record_business_phone_verification", {
    p_user_id: user.id,
    p_phone_e164: phone,
    p_country_id: countryId,
  });
  if (saveError) return reply({ error: "The number was verified, but we could not save its verification. Please try again." }, 500);
  await db.from("business_phone_otp_requests").delete().eq("otp_id", otpId).eq("user_id", user.id);

  return reply({ success: true, verified: true, phone, message: "Business phone number verified." });
});
