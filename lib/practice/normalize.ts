/** Kis/nagybetű, felesleges szóköz, ékezet és írásjel egyszerű normalizálása. */
export function normalizeText(input: string): string {
  return input
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function isTextCorrect(answer: string, accepted: string[]): boolean {
  const a = normalizeText(answer);
  if (!a) return false;
  return accepted.some((x) => normalizeText(x) === a);
}
