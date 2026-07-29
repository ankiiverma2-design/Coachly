// ============================================================
// Edge Function: notify
// Sends WhatsApp / SMS via MSG91. Called from the app for
// attendance alerts, fee reminders, and test-result notices.
//
// Body: { to: string | string[], message: string, channel?: "sms" | "whatsapp" }
// Secrets: MSG91_AUTH_KEY, MSG91_SENDER_ID
// ============================================================
import { corsHeaders, jsonResponse } from "../_shared/cors.ts";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const { to, message, channel = "sms" } = await req.json();
    if (!to || !message) {
      return jsonResponse({ error: "to and message are required" }, 400);
    }

    const authKey = Deno.env.get("MSG91_AUTH_KEY");
    const senderId = Deno.env.get("MSG91_SENDER_ID") ?? "COACHLY";

    // Guard: if not configured yet, no-op gracefully so dev flows don't break.
    if (!authKey) {
      console.warn("MSG91_AUTH_KEY not set — notification skipped (dev mode).");
      return jsonResponse({ ok: true, skipped: true });
    }

    const recipients = Array.isArray(to) ? to : [to];

    if (channel === "sms") {
      // MSG91 Flow / SMS API
      const res = await fetch("https://control.msg91.com/api/v5/flow/", {
        method: "POST",
        headers: {
          authkey: authKey,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          sender: senderId,
          // For production, use a pre-approved template_id + variables.
          // This is a simple message payload for illustration.
          short_url: "0",
          recipients: recipients.map((mobile: string) => ({
            mobiles: mobile.replace(/^\+/, ""),
            message,
          })),
        }),
      });
      const data = await res.json();
      return jsonResponse({ ok: res.ok, provider: "msg91", data }, res.ok ? 200 : 502);
    }

    // WhatsApp channel (MSG91 WhatsApp API — requires approved templates)
    const res = await fetch("https://control.msg91.com/api/v5/whatsapp/whatsapp-outbound-message/", {
      method: "POST",
      headers: { authkey: authKey, "Content-Type": "application/json" },
      body: JSON.stringify({
        integrated_number: senderId,
        recipients: recipients.map((mobile: string) => ({
          to: mobile.replace(/^\+/, ""),
          message,
        })),
      }),
    });
    const data = await res.json();
    return jsonResponse({ ok: res.ok, provider: "msg91-whatsapp", data }, res.ok ? 200 : 502);
  } catch (e) {
    return jsonResponse({ error: String(e) }, 500);
  }
});
