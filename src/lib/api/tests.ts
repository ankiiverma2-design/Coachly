// ============================================================
// Coachly — Tests / Assessment API
// Includes client-side auto-grading for objective questions.
// ============================================================
import { supabase } from "../supabase";
import type {
  Test,
  Question,
  TestAttempt,
} from "../../types/database.types";

// ---------- Tests ----------

export async function listTests(instituteId: string) {
  return supabase
    .from("tests")
    .select("*")
    .eq("institute_id", instituteId)
    .order("created_at", { ascending: false });
}

export async function getTestWithQuestions(testId: string) {
  const [test, questions] = await Promise.all([
    supabase.from("tests").select("*").eq("id", testId).single(),
    supabase
      .from("questions")
      .select("*")
      .eq("test_id", testId)
      .order("position", { ascending: true }),
  ]);
  return { test, questions };
}

export async function createTest(
  instituteId: string,
  input: Partial<Test> & { title: string }
) {
  return supabase
    .from("tests")
    .insert({ ...input, institute_id: instituteId })
    .select()
    .single();
}

export async function updateTest(id: string, input: Partial<Test>) {
  return supabase.from("tests").update(input).eq("id", id).select().single();
}

// ---------- Questions ----------

export async function createQuestion(
  instituteId: string,
  testId: string,
  input: Partial<Question> & { body: string }
) {
  return supabase
    .from("questions")
    .insert({ ...input, institute_id: instituteId, test_id: testId })
    .select()
    .single();
}

export async function updateQuestion(id: string, input: Partial<Question>) {
  return supabase.from("questions").update(input).eq("id", id).select().single();
}

export async function deleteQuestion(id: string) {
  return supabase.from("questions").delete().eq("id", id);
}

// ---------- Attempts ----------

/** Start (or resume) a student's attempt for a test. */
export async function startAttempt(
  instituteId: string,
  testId: string,
  studentId: string
) {
  return supabase
    .from("test_attempts")
    .upsert(
      {
        institute_id: instituteId,
        test_id: testId,
        student_id: studentId,
      },
      { onConflict: "test_id,student_id", ignoreDuplicates: true }
    )
    .select()
    .single();
}

/** Autosave in-progress answers. */
export async function saveAnswers(
  attemptId: string,
  answers: Record<string, string | string[]>
) {
  return supabase
    .from("test_attempts")
    .update({ answers })
    .eq("id", attemptId)
    .select()
    .single();
}

/**
 * Auto-grade objective questions.
 * Subjective questions are skipped (left for manual grading).
 * Returns { score, maxScore, hasSubjective }.
 */
export function autoGrade(
  questions: Question[],
  answers: Record<string, string | string[]>,
  negativeMarking = 0
) {
  let score = 0;
  let maxScore = 0;
  let hasSubjective = false;

  for (const q of questions) {
    maxScore += Number(q.marks) || 0;

    if (q.type === "subjective") {
      hasSubjective = true;
      continue;
    }

    const given = answers[q.id];
    const correct = q.correct ?? [];

    if (given == null) continue; // unanswered → no penalty

    const givenArr = Array.isArray(given) ? given : [given];
    const isCorrect =
      givenArr.length === correct.length &&
      givenArr.every((g) => correct.includes(g));

    if (isCorrect) {
      score += Number(q.marks) || 0;
    } else if (negativeMarking > 0) {
      score -= Number(q.marks) * negativeMarking;
    }
  }

  return { score: Math.max(0, score), maxScore, hasSubjective };
}

/** Submit an attempt with computed score. */
export async function submitAttempt(
  attemptId: string,
  answers: Record<string, string | string[]>,
  score: number,
  maxScore: number,
  graded: boolean
) {
  return supabase
    .from("test_attempts")
    .update({
      answers,
      score,
      max_score: maxScore,
      graded,
      submitted_at: new Date().toISOString(),
    })
    .eq("id", attemptId)
    .select()
    .single();
}

/** Batch leaderboard for a test (highest score first). */
export async function testLeaderboard(testId: string) {
  return supabase
    .from("test_attempts")
    .select("id, score, max_score, submitted_at, students(full_name, enrollment_no)")
    .eq("test_id", testId)
    .not("submitted_at", "is", null)
    .order("score", { ascending: false });
}
