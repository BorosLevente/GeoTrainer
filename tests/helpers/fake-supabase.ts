import type { AttemptRow } from "@/lib/practice/persistence";

/**
 * In-memory Supabase-utánzat a mentési folyamat teszteléséhez. Utánozza:
 *  - unique(session_id, question_id) + `ignoreDuplicates` (ON CONFLICT DO NOTHING);
 *  - a 0004-es RLS-t: lezárt munkamenetbe nem szúrható be új válasz (42501);
 *  - hibainjektálást: adatbázis-hiba, hálózati kivétel, "elveszett válasz" (a sor megíródik, de a kliens hibát kap),
 *    függesztés (a hívás addig vár, amíg a teszt fel nem oldja), és az UPDATE hiba nélküli 0 sort érintő esete (RLS).
 */
type Mode = "ok" | "error" | "throw" | "lost" | "hold";
interface Step { mode: Mode; gate?: Promise<void> }

export function createFakeSupabase() {
  const attempts = new Map<string, AttemptRow>();
  const sessions = new Map<string, { finished_at: string | null }>();
  const calls = { attempts: 0, finishUpdate: 0, finishCheck: 0 };
  const attemptPlan: Step[] = [];
  const finishPlan: Step[] = [];
  let finishSilentNoop = false;

  const hold = (plan: Step[]) => { let release!: () => void; const gate = new Promise<void>((r) => { release = r; }); plan.push({ mode: "hold", gate }); return { release }; };
  const push = (plan: Step[], mode: Mode, n: number) => { for (let i = 0; i < n; i++) plan.push({ mode }); };

  const client = {
    from(table: string): any {
      if (table === "attempts") return {
        upsert: async (row: AttemptRow, o: { onConflict?: string; ignoreDuplicates?: boolean }) => {
          calls.attempts++;
          const step = attemptPlan.shift() ?? { mode: "ok" as Mode };
          if (step.mode === "hold") await step.gate;
          if (step.mode === "throw") throw new TypeError("Failed to fetch");
          if (step.mode === "error") return { error: { code: "XX000", message: "connection reset by peer at db-internal-7" } };
          const s = sessions.get(row.session_id);
          if (!s || s.finished_at !== null) return { error: { code: "42501", message: "new row violates row-level security policy" } };
          const k = `${row.session_id}:${row.question_id}`;
          if (!attempts.has(k) || !o?.ignoreDuplicates) attempts.set(k, row); // ignoreDuplicates → ON CONFLICT DO NOTHING
          if (step.mode === "lost") throw new TypeError("Failed to fetch"); // a sor megíródott, a válasz nem ért vissza
          return { error: null };
        }
      };
      return {
        update: (patch: { finished_at: string }) => ({ eq: (_c: string, id: string) => ({ is: () => ({ select: async () => {
          calls.finishUpdate++;
          const step = finishPlan.shift() ?? { mode: "ok" as Mode };
          if (step.mode === "hold") await step.gate;
          if (step.mode === "throw") throw new TypeError("Failed to fetch");
          if (step.mode === "error") return { data: null, error: { code: "XX000", message: "boom internal" } };
          const s = sessions.get(id);
          if (finishSilentNoop || !s || s.finished_at !== null) return { data: [], error: null };
          s.finished_at = patch.finished_at;
          if (step.mode === "lost") throw new TypeError("Failed to fetch");
          return { data: [{ id }], error: null };
        } }) }) }),
        select: () => ({ eq: (_c: string, id: string) => ({ maybeSingle: async () => {
          calls.finishCheck++;
          const s = sessions.get(id);
          return { data: s ? { finished_at: s.finished_at } : null, error: null };
        } }) })
      };
    }
  };

  return {
    client, attempts, sessions, calls,
    addSession: (id: string) => { sessions.set(id, { finished_at: null }); },
    failAttempts: (n = 1) => push(attemptPlan, "error", n),
    throwOnAttempts: (n = 1) => push(attemptPlan, "throw", n),
    loseAttemptResponses: (n = 1) => push(attemptPlan, "lost", n),
    holdNextAttempt: () => hold(attemptPlan),
    failFinish: (n = 1) => push(finishPlan, "error", n),
    holdNextFinish: () => hold(finishPlan),
    setFinishSilentNoop: (on: boolean) => { finishSilentNoop = on; }
  };
}
export type FakeSupabase = ReturnType<typeof createFakeSupabase>;
