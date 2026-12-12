import type { LearningAssessmentResult } from "@/types/learning-path";

export interface AssessmentAnswerPayload {
  questionId: string;
  selectedOptionIds?: string[];
  text?: string;
}

/**
 * Client-side assessment submission. Answer keys never reach the browser;
 * the backend scores the submission and returns per-question feedback.
 */
export async function submitLearningAssessment(
  slug: string,
  itemId: string,
  answers: AssessmentAnswerPayload[],
): Promise<LearningAssessmentResult | null> {
  try {
    const response = await fetch(
      `/api-proxy/public/learning-paths/${encodeURIComponent(slug)}/assessments/${encodeURIComponent(itemId)}/submit`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers }),
        signal: AbortSignal.timeout(15000),
      },
    );
    if (!response.ok) {
      return null;
    }
    return (await response.json()) as LearningAssessmentResult;
  } catch {
    return null;
  }
}
