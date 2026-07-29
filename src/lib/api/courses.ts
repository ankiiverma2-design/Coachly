// ============================================================
// Coachly — Courses & Lessons API
// ============================================================
import { supabase } from "../supabase";
import type { Course, Lesson, ContentStatus } from "../../types/database.types";

export async function listCourses(instituteId: string, status?: ContentStatus) {
  let query = supabase
    .from("courses")
    .select("*")
    .eq("institute_id", instituteId)
    .order("created_at", { ascending: false });
  if (status) query = query.eq("status", status);
  return query;
}

export async function createCourse(
  instituteId: string,
  input: Partial<Course> & { title: string }
) {
  return supabase
    .from("courses")
    .insert({ ...input, institute_id: instituteId })
    .select()
    .single();
}

export async function updateCourse(id: string, input: Partial<Course>) {
  return supabase.from("courses").update(input).eq("id", id).select().single();
}

export async function deleteCourse(id: string) {
  return supabase.from("courses").delete().eq("id", id);
}

// ---------- Lessons ----------

export async function listLessons(courseId: string) {
  return supabase
    .from("lessons")
    .select("*")
    .eq("course_id", courseId)
    .order("position", { ascending: true });
}

export async function createLesson(
  instituteId: string,
  courseId: string,
  input: Partial<Lesson> & { title: string }
) {
  return supabase
    .from("lessons")
    .insert({ ...input, institute_id: instituteId, course_id: courseId })
    .select()
    .single();
}

export async function updateLesson(id: string, input: Partial<Lesson>) {
  return supabase.from("lessons").update(input).eq("id", id).select().single();
}

export async function deleteLesson(id: string) {
  return supabase.from("lessons").delete().eq("id", id);
}

/** Persist a new lesson ordering after drag-and-drop reorder. */
export async function reorderLessons(orders: Array<{ id: string; position: number }>) {
  const results = await Promise.all(
    orders.map((o) =>
      supabase.from("lessons").update({ position: o.position }).eq("id", o.id)
    )
  );
  return results;
}

/** Upload a lesson attachment to Supabase Storage and return the public URL. */
export async function uploadAttachment(instituteId: string, file: File) {
  const path = `${instituteId}/${Date.now()}-${file.name}`;
  const { error } = await supabase.storage.from("lesson-files").upload(path, file);
  if (error) return { error, url: null };
  const { data } = supabase.storage.from("lesson-files").getPublicUrl(path);
  return { error: null, url: data.publicUrl };
}
