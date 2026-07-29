// ============================================================
// Coachly — Database types
// Hand-written to match supabase/schema.sql.
// You can also regenerate these with:
//   supabase gen types typescript --project-id <ref> > src/types/database.types.ts
// ============================================================

export type UserRole = "super_admin" | "admin" | "teacher" | "student" | "parent";
export type AttendanceStatus = "present" | "absent" | "late" | "excused";
export type FeeStatus = "pending" | "partial" | "paid" | "overdue" | "cancelled";
export type QuestionType = "mcq" | "multi_select" | "true_false" | "subjective";
export type ContentStatus = "draft" | "published" | "archived";

export interface Institute {
  id: string;
  name: string;
  slug: string;
  logo_url: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  gstin: string | null;
  plan: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Profile {
  id: string;
  institute_id: string | null;
  role: UserRole;
  full_name: string | null;
  phone: string | null;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface Batch {
  id: string;
  institute_id: string;
  name: string;
  description: string | null;
  start_date: string | null;
  end_date: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Student {
  id: string;
  institute_id: string;
  profile_id: string | null;
  full_name: string;
  phone: string | null;
  email: string | null;
  guardian_name: string | null;
  guardian_phone: string | null;
  enrollment_no: string | null;
  enrolled_on: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface BatchStudent {
  batch_id: string;
  student_id: string;
  institute_id: string;
  joined_on: string | null;
}

export interface BatchTeacher {
  batch_id: string;
  teacher_id: string;
  institute_id: string;
}

export interface Course {
  id: string;
  institute_id: string;
  title: string;
  description: string | null;
  status: ContentStatus;
  created_at: string;
  updated_at: string;
}

export interface Lesson {
  id: string;
  institute_id: string;
  course_id: string;
  title: string;
  content: string | null;
  video_url: string | null;
  attachment_url: string | null;
  position: number;
  status: ContentStatus;
  created_at: string;
  updated_at: string;
}

export interface Attendance {
  id: string;
  institute_id: string;
  batch_id: string;
  student_id: string;
  session_date: string;
  status: AttendanceStatus;
  marked_by: string | null;
  created_at: string;
}

export interface Test {
  id: string;
  institute_id: string;
  batch_id: string | null;
  title: string;
  description: string | null;
  duration_minutes: number;
  total_marks: number;
  negative_marking: number;
  starts_at: string | null;
  ends_at: string | null;
  status: ContentStatus;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface QuestionOption {
  id: string;
  text: string;
}

export interface Question {
  id: string;
  institute_id: string;
  test_id: string;
  type: QuestionType;
  body: string;
  options: QuestionOption[] | null;
  correct: string[] | null;
  marks: number;
  topic: string | null;
  position: number;
  created_at: string;
}

export interface TestAttempt {
  id: string;
  institute_id: string;
  test_id: string;
  student_id: string;
  answers: Record<string, string | string[]> | null;
  score: number | null;
  max_score: number | null;
  started_at: string;
  submitted_at: string | null;
  graded: boolean;
}

export interface FeePlan {
  id: string;
  institute_id: string;
  name: string;
  amount: number;
  installments: number;
  created_at: string;
}

export interface FeeInvoice {
  id: string;
  institute_id: string;
  student_id: string;
  fee_plan_id: string | null;
  amount: number;
  amount_paid: number;
  due_date: string | null;
  status: FeeStatus;
  created_at: string;
  updated_at: string;
}

export interface Payment {
  id: string;
  institute_id: string;
  invoice_id: string;
  amount: number;
  razorpay_payment_id: string | null;
  razorpay_order_id: string | null;
  method: string | null;
  status: string;
  paid_at: string | null;
  created_at: string;
}

export interface Announcement {
  id: string;
  institute_id: string;
  batch_id: string | null;
  title: string;
  body: string | null;
  created_by: string | null;
  created_at: string;
}

// Convenience map of table name -> row type (handy for generics)
export interface Tables {
  institutes: Institute;
  profiles: Profile;
  batches: Batch;
  students: Student;
  batch_students: BatchStudent;
  batch_teachers: BatchTeacher;
  courses: Course;
  lessons: Lesson;
  attendance: Attendance;
  tests: Test;
  questions: Question;
  test_attempts: TestAttempt;
  fee_plans: FeePlan;
  fee_invoices: FeeInvoice;
  payments: Payment;
  announcements: Announcement;
}
