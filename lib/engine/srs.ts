/**
 * Egyszerű, átlátható spaced repetition (Leitner-dobozok). Master Spec 9: kezdetben egyszerű, jól tesztelt, konfigurálható.
 *
 *  - Hibás válasz (vagy időtúllépés): 0. doboz, újra esedékes RETRY_MINUTES perc múlva.
 *  - Helyes, de „csak tippeltem” (confidence = 1): szerencsés találat – NEM lép előre, 1 nap múlva újra esedékes.
 *  - Helyes (confidence 2/3 vagy nincs megadva): egy dobozzal feljebb, az intervallum a doboz szerinti.
 */
export const SRS_INTERVAL_DAYS = [0, 1, 3, 7, 16, 35, 90] as const;
export const MAX_BOX = SRS_INTERVAL_DAYS.length - 1;
export const RETRY_MINUTES = 10;
const DAY = 86_400_000;

export interface Progress {
  box: number; due_at: string | null; seen_count: number; correct_count: number; wrong_count: number; lucky_count: number;
  last_seen_at: string | null; last_result: boolean | null;
}
export interface ReviewResult { correct: boolean; confidence: number | null; timedOut?: boolean }

export const emptyProgress = (): Progress => ({ box: 0, due_at: null, seen_count: 0, correct_count: 0, wrong_count: 0, lucky_count: 0, last_seen_at: null, last_result: null });

export const isLucky = (r: ReviewResult): boolean => r.correct && r.confidence === 1;

export function nextProgress(prev: Progress | null, r: ReviewResult, now: Date): Progress {
  const p = { ...(prev ?? emptyProgress()) };
  p.seen_count++; p.last_seen_at = now.toISOString();
  const correct = r.correct && !r.timedOut;
  p.last_result = correct;
  if (!correct) {
    p.wrong_count++; p.box = 0;
    p.due_at = new Date(now.getTime() + RETRY_MINUTES * 60_000).toISOString();
  } else if (isLucky(r)) {
    p.correct_count++; p.lucky_count++;
    p.box = Math.max(p.box, 0);
    p.due_at = new Date(now.getTime() + DAY).toISOString();
  } else {
    p.correct_count++;
    p.box = Math.min(MAX_BOX, p.box + 1);
    p.due_at = new Date(now.getTime() + SRS_INTERVAL_DAYS[p.box] * DAY).toISOString();
  }
  return p;
}

export const isDue = (p: Pick<Progress, "due_at"> | null | undefined, now: Date): boolean => !!p?.due_at && new Date(p.due_at).getTime() <= now.getTime();

/** 0..1 – mennyire „rögzült” egy kérdés (doboz alapján). */
export const retention = (p: Pick<Progress, "box"> | null | undefined): number => (p ? p.box / MAX_BOX : 0);
