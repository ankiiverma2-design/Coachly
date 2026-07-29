// ============================================================
// Coachly — Auth helpers
// Wraps Supabase Auth + profile/institute bootstrapping.
// ============================================================
import { supabase } from "./supabase";
import type { Profile, UserRole } from "../types/database.types";

export interface SignUpParams {
  email: string;
  password: string;
  fullName: string;
  phone?: string;
  role?: UserRole; // defaults to 'student' on the server
  instituteId?: string; // for invited users
}

/**
 * Sign up a new user. The DB trigger `handle_new_user` reads this
 * metadata to create the matching `profiles` row.
 */
export async function signUp(params: SignUpParams) {
  const { email, password, fullName, phone, role, instituteId } = params;
  return supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        full_name: fullName,
        phone: phone ?? null,
        role: role ?? "student",
        institute_id: instituteId ?? null,
      },
    },
  });
}

export async function signIn(email: string, password: string) {
  return supabase.auth.signInWithPassword({ email, password });
}

export async function signInWithOtp(phone: string) {
  return supabase.auth.signInWithOtp({ phone });
}

export async function verifyOtp(phone: string, token: string) {
  return supabase.auth.verifyOtp({ phone, token, type: "sms" });
}

export async function signOut() {
  return supabase.auth.signOut();
}

/** Get the current user's profile row (role + institute_id). */
export async function getMyProfile(): Promise<Profile | null> {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  if (error) return null;
  return data as Profile;
}

/**
 * Create an institute for the currently signed-in user and promote
 * them to admin. Used by the institute-owner onboarding flow.
 * Calls the `create_institute` RPC defined in migration 0001.
 */
export async function createInstitute(params: {
  name: string;
  slug: string;
  phone?: string;
  email?: string;
}) {
  return supabase.rpc("create_institute", {
    p_name: params.name,
    p_slug: params.slug,
    p_phone: params.phone ?? null,
    p_email: params.email ?? null,
  });
}
