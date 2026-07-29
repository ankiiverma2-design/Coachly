// ============================================================
// Coachly — Attendance API
// ============================================================
import { supabase } from "../supabase";
import type { AttendanceStatus } from "../../types/database.types";

export interface AttendanceMark {
  student_id: string;
  status: AttendanceStatus;
}

/**
 * Mark attendance for a whole batch on a given date.
 * Upserts so re-marking the same session updates existing rows.
 */
export async function markAttendance(
  instituteId: string,
  batchId: string,
  sessionDate: string,
  marks: AttendanceMark[],
  markedBy?: string
) {
  const payload = marks.map((m) => ({
    institute_id: instituteId,
    batch_id: batchId,
    student_id: m.student_id,
    session_date: sessionDate,
    status: m.status,
    marked_by: markedBy ?? null,
  }));

  return supabase
    .from("attendance")
    .upsert(payload, { onConflict: "batch_id,student_id,session_date" })
    .select();
}

/** Attendance for a batch on a specific date. */
export async function getBatchAttendance(batchId: string, sessionDate: string) {
  return supabase
    .from("attendance")
    .select("*, students(full_name, enrollment_no, guardian_phone)")
    .eq("batch_id", batchId)
    .eq("session_date", sessionDate);
}

/** Attendance percentage for a student. */
export async function studentAttendanceSummary(studentId: string) {
  const { data, error } = await supabase
    .from("attendance")
    .select("status")
    .eq("student_id", studentId);

  if (error || !data) return { error, total: 0, present: 0, percentage: 0 };

  const total = data.length;
  const present = data.filter(
    (r) => r.status === "present" || r.status === "late"
  ).length;
  const percentage = total ? Math.round((present / total) * 100) : 0;

  return { error: null, total, present, percentage };
}
