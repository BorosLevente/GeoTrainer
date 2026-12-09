import type { Question } from "@/types";
import { isTextCorrect } from "./normalize";

export interface Answered { questionId: string; correct: boolean; timeMs: number; answerText: string; chosenCountryId: string | null }
export interface SessionState { questions: Question[]; index: number; answers: Answered[]; finished: boolean }

export function startSession(questions: Question[]): SessionState {
  return { questions, index: 0, answers: [], finished: questions.length === 0 };
}

export function currentQuestion(s: SessionState): Question | null {
  return s.finished ? null : s.questions[s.index] ?? null;
}

export function checkAnswer(q: Question, answer: string): boolean {
  if (q.type === "multiple_choice" || q.type === "image") {
    if (q.options.length) return q.options.some((o) => o.id === answer && o.is_correct);
  }
  if (q.type === "true_false") {
    const truth = (q.correct_text ?? "").toLowerCase();
    return isTextCorrect(answer, [truth === "igaz" || truth === "true" ? "igaz" : "hamis"]);
  }
  return isTextCorrect(answer, [q.correct_text ?? "", ...q.accepted_answers].filter(Boolean));
}

/** Egy kérdésre csak egyszer lehet válaszolni (duplikációmentes). */
export function submitAnswer(s: SessionState, answer: string, timeMs: number, chosenCountryId: string | null = null): SessionState {
  const q = currentQuestion(s);
  if (!q || s.answers.some((a) => a.questionId === q.id)) return s;
  const a: Answered = { questionId: q.id, correct: checkAnswer(q, answer), timeMs: Math.max(0, Math.round(timeMs)), answerText: answer, chosenCountryId };
  return { ...s, answers: [...s.answers, a] };
}

export function nextQuestion(s: SessionState): SessionState {
  const q = currentQuestion(s);
  if (!q || !s.answers.some((a) => a.questionId === q.id)) return s;
  const index = s.index + 1;
  return { ...s, index, finished: index >= s.questions.length };
}

/** Az érintett ország csak akkor egyértelmű, ha a kérdés pontosan egy országhoz tartozik. Többnél null (összehasonlító kérdés). */
export const expectedCountryId = (q: Question): string | null => (q.countryIds.length === 1 ? q.countryIds[0] : null);

export function summarize(s: SessionState, onlyIds?: ReadonlySet<string>) {
  const list = onlyIds ? s.answers.filter((a) => onlyIds.has(a.questionId)) : s.answers;
  const total = list.length;
  const correct = list.filter((a) => a.correct).length;
  return {
    total, correct, wrong: total - correct,
    accuracy: total ? correct / total : 0,
    avgTimeMs: total ? list.reduce((x, a) => x + a.timeMs, 0) / total : 0
  };
}

/** Összegzés kizárólag az adatbázisban ténylegesen elmentett válaszokból. */
export const summarizeSaved = (s: SessionState, saved: ReadonlySet<string>) => summarize(s, saved);
