import { randomInt } from "crypto";

/** Tanár–diák modul segédfüggvényei (Phase 7). */
export const INVITE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // összetéveszthető karakterek (0/O, 1/I) nélkül

export function generateInviteCode(len = 8, rand: (max: number) => number = (m) => randomInt(m)): string {
  let s = "";
  for (let i = 0; i < len; i++) s += INVITE_ALPHABET[rand(INVITE_ALPHABET.length)];
  return s;
}
export const normalizeInviteCode = (s: string) => s.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");

/**
 * CSV-mező: idézőjelezés + táblázatkezelő-képlet befecskendezés elleni védelem (=, +, -, @, tab, CR kezdetű mező elé ').
 */
export function csvField(v: unknown): string {
  let s = v === null || v === undefined ? "" : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",;\n\r]/.test(s) || s.startsWith("'") ? `"${s.replace(/"/g, '""')}"` : s;
}
export function toCsv(header: string[], rows: unknown[][]): string {
  // UTF-8 BOM, hogy az Excel helyesen nyissa az ékezetes szöveget
  return "﻿" + [header, ...rows].map((r) => r.map(csvField).join(",")).join("\r\n") + "\r\n";
}

export interface AssignmentResult { userId: string; name: string; finished: boolean; total: number; correct: number; avgTimeMs: number; finishedAt: string | null }
export function classSummary(results: AssignmentResult[]): { students: number; completed: number; completionRate: number; avgAccuracy: number | null } {
  const done = results.filter((r) => r.finished && r.total > 0);
  return {
    students: results.length, completed: done.length, completionRate: results.length ? done.length / results.length : 0,
    avgAccuracy: done.length ? done.reduce((s, r) => s + r.correct / r.total, 0) / done.length : null
  };
}
