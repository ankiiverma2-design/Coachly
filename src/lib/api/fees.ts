// ============================================================
// Coachly — Fees & Payments API
// Client creates orders via the edge function; the WEBHOOK
// (server) is the source of truth for marking invoices paid.
// ============================================================
import { supabase } from "../supabase";
import type { FeePlan, FeeInvoice } from "../../types/database.types";

// ---------- Fee plans ----------

export async function listFeePlans(instituteId: string) {
  return supabase
    .from("fee_plans")
    .select("*")
    .eq("institute_id", instituteId)
    .order("created_at", { ascending: false });
}

export async function createFeePlan(
  instituteId: string,
  input: Partial<FeePlan> & { name: string; amount: number }
) {
  return supabase
    .from("fee_plans")
    .insert({ ...input, institute_id: instituteId })
    .select()
    .single();
}

// ---------- Invoices ----------

export async function listInvoices(instituteId: string, studentId?: string) {
  let query = supabase
    .from("fee_invoices")
    .select("*, students(full_name, enrollment_no)")
    .eq("institute_id", instituteId)
    .order("due_date", { ascending: true });
  if (studentId) query = query.eq("student_id", studentId);
  return query;
}

/**
 * Assign a fee plan to a student, generating one invoice per installment.
 */
export async function assignFeePlan(
  instituteId: string,
  studentId: string,
  plan: FeePlan,
  firstDueDate: string
) {
  const perInstallment = Number((plan.amount / plan.installments).toFixed(2));
  const base = new Date(firstDueDate);

  const invoices = Array.from({ length: plan.installments }).map((_, i) => {
    const due = new Date(base);
    due.setMonth(due.getMonth() + i);
    return {
      institute_id: instituteId,
      student_id: studentId,
      fee_plan_id: plan.id,
      amount: perInstallment,
      due_date: due.toISOString().slice(0, 10),
      status: "pending" as const,
    };
  });

  return supabase.from("fee_invoices").insert(invoices).select();
}

export async function updateInvoice(id: string, input: Partial<FeeInvoice>) {
  return supabase
    .from("fee_invoices")
    .update(input)
    .eq("id", id)
    .select()
    .single();
}

// ---------- Payment flow ----------

/**
 * Create a Razorpay order for an invoice by calling the edge function.
 * Returns { orderId, amount, keyId } to hand to Razorpay Checkout.
 */
export async function createRazorpayOrder(invoiceId: string) {
  return supabase.functions.invoke("create-razorpay-order", {
    body: { invoice_id: invoiceId },
  });
}

/** Outstanding dues total for an institute (for dashboards). */
export async function outstandingDues(instituteId: string) {
  const { data, error } = await supabase
    .from("fee_invoices")
    .select("amount, amount_paid")
    .eq("institute_id", instituteId)
    .in("status", ["pending", "partial", "overdue"]);

  if (error || !data) return { error, total: 0 };
  const total = data.reduce(
    (sum, r) => sum + (Number(r.amount) - Number(r.amount_paid)),
    0
  );
  return { error: null, total };
}

/** Total collected this month (for dashboards). */
export async function collectedThisMonth(instituteId: string) {
  const start = new Date();
  start.setDate(1);
  start.setHours(0, 0, 0, 0);

  const { data, error } = await supabase
    .from("payments")
    .select("amount")
    .eq("institute_id", instituteId)
    .eq("status", "captured")
    .gte("paid_at", start.toISOString());

  if (error || !data) return { error, total: 0 };
  const total = data.reduce((sum, r) => sum + Number(r.amount), 0);
  return { error: null, total };
}
