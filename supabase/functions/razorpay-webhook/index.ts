// ============================================================
// Edge Function: razorpay-webhook
// The ONLY trusted source for marking invoices paid.
// Verifies the Razorpay webhook signature (HMAC-SHA256) before
// updating `payments` and `fee_invoices`.
//
// Configure in Razorpay Dashboard → Webhooks:
//   URL: https://<ref>.supabase.co/functions/v1/razorpay-webhook
//   Events: payment.captured, payment.failed
//   Secret: must equal RAZORPAY_WEBHOOK_SECRET
//
// IMPORTANT: deploy with --no-verify-jwt (Razorpay won't send a JWT):
//   supabase functions deploy razorpay-webhook --no-verify-jwt
// ============================================================
import { createClient } from "jsr:@supabase/supabase-js@2";

const encoder = new TextEncoder();

async function verifySignature(
  payload: string,
  signature: string,
  secret: string
): Promise<boolean> {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, encoder.encode(payload));
  const expected = Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  // constant-time-ish compare
  if (expected.length !== signature.length) return false;
  let diff = 0;
  for (let i = 0; i < expected.length; i++) {
    diff |= expected.charCodeAt(i) ^ signature.charCodeAt(i);
  }
  return diff === 0;
}

Deno.serve(async (req) => {
  if (req.method !== "POST") {
    return new Response("Method not allowed", { status: 405 });
  }

  const signature = req.headers.get("x-razorpay-signature") ?? "";
  const secret = Deno.env.get("RAZORPAY_WEBHOOK_SECRET")!;
  const rawBody = await req.text();

  const valid = await verifySignature(rawBody, signature, secret);
  if (!valid) {
    return new Response("Invalid signature", { status: 401 });
  }

  const event = JSON.parse(rawBody);
  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
  );

  const entity = event?.payload?.payment?.entity;
  if (!entity) return new Response("ok", { status: 200 });

  const orderId = entity.order_id as string;
  const paymentId = entity.id as string;
  const method = entity.method as string;

  // Locate the pending payment by order id
  const { data: payment } = await supabase
    .from("payments")
    .select("*")
    .eq("razorpay_order_id", orderId)
    .single();

  if (!payment) return new Response("ok", { status: 200 });

  if (event.event === "payment.captured") {
    // Mark payment captured
    await supabase
      .from("payments")
      .update({
        status: "captured",
        razorpay_payment_id: paymentId,
        method,
        paid_at: new Date().toISOString(),
      })
      .eq("id", payment.id);

    // Update the invoice: add to amount_paid, recompute status
    const { data: invoice } = await supabase
      .from("fee_invoices")
      .select("amount, amount_paid")
      .eq("id", payment.invoice_id)
      .single();

    if (invoice) {
      const newPaid = Number(invoice.amount_paid) + Number(payment.amount);
      const status =
        newPaid >= Number(invoice.amount) ? "paid" : "partial";
      await supabase
        .from("fee_invoices")
        .update({ amount_paid: newPaid, status })
        .eq("id", payment.invoice_id);
    }
  } else if (event.event === "payment.failed") {
    await supabase
      .from("payments")
      .update({ status: "failed", razorpay_payment_id: paymentId })
      .eq("id", payment.id);
  }

  return new Response("ok", { status: 200 });
});
