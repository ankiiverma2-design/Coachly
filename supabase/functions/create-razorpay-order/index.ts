// ============================================================
// Edge Function: create-razorpay-order
// Creates a Razorpay order for a fee invoice and records a
// `payments` row in 'created' state. Returns order details for
// Razorpay Checkout on the client.
//
// Auth: requires a valid user JWT (verified by Supabase gateway).
// Secrets (set via `supabase secrets set`):
//   RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET
//   SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY (auto-injected)
// ============================================================
import { createClient } from "jsr:@supabase/supabase-js@2";
import { corsHeaders, jsonResponse } from "../_shared/cors.ts";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const { invoice_id } = await req.json();
    if (!invoice_id) return jsonResponse({ error: "invoice_id required" }, 400);

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    // Fetch the invoice (service role bypasses RLS; we validate below).
    const { data: invoice, error: invErr } = await supabase
      .from("fee_invoices")
      .select("id, institute_id, amount, amount_paid, status")
      .eq("id", invoice_id)
      .single();

    if (invErr || !invoice) return jsonResponse({ error: "Invoice not found" }, 404);
    if (invoice.status === "paid") {
      return jsonResponse({ error: "Invoice already paid" }, 409);
    }

    const due = Number(invoice.amount) - Number(invoice.amount_paid);
    const amountPaise = Math.round(due * 100); // Razorpay expects paise

    const keyId = Deno.env.get("RAZORPAY_KEY_ID")!;
    const keySecret = Deno.env.get("RAZORPAY_KEY_SECRET")!;
    const auth = btoa(`${keyId}:${keySecret}`);

    // Create Razorpay order
    const rzpRes = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: {
        Authorization: `Basic ${auth}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        amount: amountPaise,
        currency: "INR",
        receipt: `inv_${invoice.id}`,
        notes: { invoice_id: invoice.id, institute_id: invoice.institute_id },
      }),
    });

    const order = await rzpRes.json();
    if (!rzpRes.ok) {
      return jsonResponse({ error: "Razorpay order failed", details: order }, 502);
    }

    // Record a pending payment row
    await supabase.from("payments").insert({
      institute_id: invoice.institute_id,
      invoice_id: invoice.id,
      amount: due,
      razorpay_order_id: order.id,
      status: "created",
    });

    return jsonResponse({
      orderId: order.id,
      amount: amountPaise,
      currency: "INR",
      keyId,
    });
  } catch (e) {
    return jsonResponse({ error: String(e) }, 500);
  }
});
