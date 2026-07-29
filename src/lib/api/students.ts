// ============================================================
// Coachly — Students & Batches API
// Typed helpers over Supabase. RLS enforces tenant isolation,
// but we always pass institute_id on insert so rows are scoped.
// ============================================================
import { supabase } from "../supabase";
import type { Student, Batch } from "../../types/database.types";

// ---------- Students ----------

export async function listStudents(instituteId: string, search?: string) {
  let query = supabase
    .from("students")
    .select("*")
    .eq("institute_id", instituteId)
    .order("created_at", { ascending: false });

  if (search) {
    query = query.or(
      `full_name.ilike.%${search}%,phone.ilike.%${search}%,enrollment_no.ilike.%${search}%`
    );
  }
  return query;
}

export async function getStudent(id: string) {
  return supabase.from("students").select("*").eq("id", id).single();
}

export async function createStudent(
  instituteId: string,
  input: Partial<Student> & { full_name: string }
) {
  return supabase
    .from("students")
    .insert({ ...input, institute_id: instituteId })
    .select()
    .single();
}

export async function updateStudent(id: string, input: Partial<Student>) {
  return supabase.from("students").update(input).eq("id", id).select().single();
}

export async function deleteStudent(id: string) {
  return supabase.from("students").delete().eq("id", id);
}

/** Bulk import students from parsed CSV rows. */
export async function bulkCreateStudents(
  instituteId: string,
  rows: Array<Partial<Student> & { full_name: string }>
) {
  const payload = rows.map((r) => ({ ...r, institute_id: instituteId }));
  return supabase.from("students").insert(payload).select();
}

// ---------- Batches ----------

export async function listBatches(instituteId: string) {
  return supabase
    .from("batches")
    .select("*")
    .eq("institute_id", instituteId)
    .order("created_at", { ascending: false });
}

export async function createBatch(
  instituteId: string,
  input: Partial<Batch> & { name: string }
) {
  return supabase
    .from("batches")
    .insert({ ...input, institute_id: instituteId })
    .select()
    .single();
}

export async function updateBatch(id: string, input: Partial<Batch>) {
  return supabase.from("batches").update(input).eq("id", id).select().single();
}

export async function deleteBatch(id: string) {
  return supabase.from("batches").delete().eq("id", id);
}

/** Students enrolled in a batch. */
export async function listBatchStudents(batchId: string) {
  return supabase
    .from("batch_students")
    .select("student_id, joined_on, students(*)")
    .eq("batch_id", batchId);
}

export async function addStudentToBatch(
  instituteId: string,
  batchId: string,
  studentId: string
) {
  return supabase
    .from("batch_students")
    .insert({ institute_id: instituteId, batch_id: batchId, student_id: studentId });
}

export async function removeStudentFromBatch(batchId: string, studentId: string) {
  return supabase
    .from("batch_students")
    .delete()
    .eq("batch_id", batchId)
    .eq("student_id", studentId);
}

export async function addTeacherToBatch(
  instituteId: string,
  batchId: string,
  teacherId: string
) {
  return supabase
    .from("batch_teachers")
    .insert({ institute_id: instituteId, batch_id: batchId, teacher_id: teacherId });
}
