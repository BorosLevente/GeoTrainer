/**
 * VALÓS Supabase elleni RLS-integrációs tesztek.
 * NEM fut az `npm test` részeként. Futtatás: `npm run test:integration` (lásd docs/TESTING.md).
 *
 * FIGYELEM: egy KÜLÖN, eldobható TESZT-Supabase-projektet használj (ne az éleset)! A teszt két ideiglenes
 * felhasználót hoz létre és töröl a service_role kulccsal. Ez a kulcs KIZÁRÓLAG ebben a teszt-folyamatban,
 * környezeti változóból használható; az alkalmazás kódjába, .env.local-ba vagy a kliensbe SOHA ne kerüljön.
 *
 * Szükséges környezeti változók (PowerShell-munkamenetben megadva, nem fájlba írva):
 *   TEST_SUPABASE_URL, TEST_SUPABASE_ANON_KEY, TEST_SUPABASE_SERVICE_ROLE_KEY
 *
 * Ez a fájl a szerzés idején NEM volt lefuttatva valódi Supabase ellen.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const URL = process.env.TEST_SUPABASE_URL, ANON = process.env.TEST_SUPABASE_ANON_KEY, SERVICE = process.env.TEST_SUPABASE_SERVICE_ROLE_KEY;
const enabled = !!(URL && ANON && SERVICE);
const d = enabled ? describe : describe.skip;
if (!enabled) console.warn("[integráció] TEST_SUPABASE_* környezeti változók hiányoznak – a tesztek kihagyva (NEM futottak le).");

const stamp = Date.now();
const PASS = "Teszt-Jelszo-12345!";
const emails = { a: `rls-a-${stamp}@example.test`, b: `rls-b-${stamp}@example.test`, admin: `rls-admin-${stamp}@example.test` };

d("RLS integráció (valós Supabase)", () => {
  let svc: SupabaseClient; const ids: Record<string, string> = {}; const cl: Record<string, SupabaseClient> = {};
  let countryId = "", questionId = "", clueId = "", sessionA = "";

  async function login(key: "a" | "b" | "admin") {
    const c = createClient(URL!, ANON!, { auth: { persistSession: false, autoRefreshToken: false } });
    const { error } = await c.auth.signInWithPassword({ email: emails[key], password: PASS });
    if (error) throw error; cl[key] = c;
  }

  beforeAll(async () => {
    svc = createClient(URL!, SERVICE!, { auth: { persistSession: false, autoRefreshToken: false } });
    for (const k of ["a", "b", "admin"] as const) {
      const { data, error } = await svc.auth.admin.createUser({ email: emails[k], password: PASS, email_confirm: true, user_metadata: { display_name: k } });
      if (error) throw error; ids[k] = data.user!.id;
    }
    await svc.from("profiles").update({ role: "admin" }).eq("id", ids.admin);
    for (const k of ["a", "b", "admin"] as const) await login(k);

    const { data: c } = await svc.from("countries").insert({ iso2: "ZZ", name_hu: "Tesztország", name_en: "Testland", continent: "Európa" }).select("id").single(); countryId = c!.id;
    const { data: q } = await svc.from("questions").insert({ type: "text", prompt: "Teszt?", correct_text: "x" }).select("id").single(); questionId = q!.id;
    const { data: cat } = await svc.from("categories").select("id").limit(1).single();
    const { data: cl1 } = await svc.from("clues").insert({ title: "Teszt tananyag", country_id: countryId, category_id: cat?.id ?? null }).select("id").single(); clueId = cl1!.id;
    const { data: s } = await cl.a.from("practice_sessions").insert({ user_id: ids.a, mode: "random", settings: {} }).select("id").single(); sessionA = s!.id;
    const { error: ae } = await cl.a.from("attempts").insert({ session_id: sessionA, user_id: ids.a, question_id: questionId, is_correct: true, time_ms: 1000 });
    if (ae) throw ae;
  });

  afterAll(async () => {
    if (!svc) return;
    await svc.from("clues").delete().eq("id", clueId); await svc.from("questions").delete().eq("id", questionId); await svc.from("countries").delete().eq("id", countryId);
    for (const id of Object.values(ids)) await svc.auth.admin.deleteUser(id);
  });

  it("anon semmit nem olvas a táblákból", async () => {
    const anon = createClient(URL!, ANON!, { auth: { persistSession: false } });
    for (const t of ["profiles", "countries", "questions", "attempts", "practice_sessions", "favorites"]) {
      const { data, error } = await anon.from(t).select("*").limit(1);
      expect(error !== null || (data ?? []).length === 0, `anon olvasta: ${t}`).toBe(true);
    }
  });

  it("a normál felhasználó nem emelheti saját jogosultságát", async () => {
    const { error } = await cl.a.from("profiles").update({ role: "admin" }).eq("id", ids.a);
    const { data } = await svc.from("profiles").select("role").eq("id", ids.a).single();
    expect(data!.role).toBe("user"); expect(error).not.toBeNull();
  });
  it("a saját megjelenített nevét módosíthatja", async () => {
    const { error } = await cl.a.from("profiles").update({ display_name: "Új Név" }).eq("id", ids.a);
    expect(error).toBeNull();
    const { data } = await svc.from("profiles").select("display_name").eq("id", ids.a).single(); expect(data!.display_name).toBe("Új Név");
  });
  it("nem módosíthatja más profilját", async () => {
    await cl.a.from("profiles").update({ display_name: "HACK" }).eq("id", ids.b);
    const { data } = await svc.from("profiles").select("display_name").eq("id", ids.b).single(); expect(data!.display_name).not.toBe("HACK");
  });
  it("nem látja más profilját", async () => {
    const { data } = await cl.a.from("profiles").select("id"); expect((data ?? []).map((r) => r.id)).toEqual([ids.a]);
  });
  it("nem olvashatja más válaszait és munkameneteit", async () => {
    const att = await cl.b.from("attempts").select("id"); expect(att.data ?? []).toHaveLength(0);
    const ses = await cl.b.from("practice_sessions").select("id"); expect(ses.data ?? []).toHaveLength(0);
  });
  it("az admin SEM olvashatja más felhasználó válaszait és munkameneteit", async () => {
    const att = await cl.admin.from("attempts").select("id"); expect(att.data ?? []).toHaveLength(0);
    const ses = await cl.admin.from("practice_sessions").select("id"); expect(ses.data ?? []).toHaveLength(0);
  });
  it("nem módosíthatja más munkamenetét, és nem szúrhat be választ más munkamenetébe", async () => {
    await cl.b.from("practice_sessions").update({ finished_at: new Date().toISOString() }).eq("id", sessionA);
    const { data } = await svc.from("practice_sessions").select("finished_at").eq("id", sessionA).single(); expect(data!.finished_at).toBeNull();
    const { error } = await cl.b.from("attempts").insert({ session_id: sessionA, user_id: ids.b, question_id: questionId, is_correct: true, time_ms: 1 });
    expect(error).not.toBeNull();
    const { error: e2 } = await cl.b.from("attempts").insert({ session_id: sessionA, user_id: ids.a, question_id: questionId, is_correct: true, time_ms: 1 });
    expect(e2).not.toBeNull();
  });
  it("a mentett válasz nem módosítható/törölhető, a duplikáció nem lehetséges", async () => {
    await cl.a.from("attempts").update({ is_correct: false }).eq("session_id", sessionA);
    await cl.a.from("attempts").delete().eq("session_id", sessionA);
    const { data } = await svc.from("attempts").select("is_correct").eq("session_id", sessionA); expect(data).toHaveLength(1); expect(data![0].is_correct).toBe(true);
    const { error } = await cl.a.from("attempts").insert({ session_id: sessionA, user_id: ids.a, question_id: questionId, is_correct: false, time_ms: 5 });
    expect(error).not.toBeNull();
  });
  it("lezárt munkamenetbe nem menthető újabb válasz", async () => {
    const { data: s } = await cl.a.from("practice_sessions").insert({ user_id: ids.a, mode: "random", settings: {} }).select("id").single();
    await cl.a.from("practice_sessions").update({ finished_at: new Date().toISOString() }).eq("id", s!.id);
    const { error } = await cl.a.from("attempts").insert({ session_id: s!.id, user_id: ids.a, question_id: questionId, is_correct: true, time_ms: 1 });
    expect(error).not.toBeNull();
  });
  it("normál felhasználó nem írhat tartalmi táblákba és nem hívhatja az admin RPC-t", async () => {
    expect((await cl.a.from("countries").insert({ iso2: "QQ", name_hu: "x", name_en: "x", continent: "Európa" })).error).not.toBeNull();
    const rpc = await cl.a.rpc("admin_save_question", { p: { type: "text", prompt: "hack", correct_text: "x", country_ids: [countryId] } });
    expect(rpc.error).not.toBeNull();
  });
  it("az admin írhat tartalmat; az RPC atomi (hibás bemenetnél nem marad félkész rekord)", async () => {
    const before = await svc.from("questions").select("id", { count: "exact", head: true });
    const bad = await cl.admin.rpc("admin_save_question", { p: { type: "multiple_choice", prompt: "Hibás kérdés", country_ids: [countryId], options: [{ label: "A", is_correct: true }, { label: "B", is_correct: true }] } });
    expect(bad.error).not.toBeNull();
    const after = await svc.from("questions").select("id", { count: "exact", head: true }); expect(after.count).toBe(before.count);
    const ok = await cl.admin.rpc("admin_save_question", { p: { type: "multiple_choice", prompt: "Jó kérdés", country_ids: [countryId], difficulty: 1, options: [{ label: "A", is_correct: true }, { label: "B", is_correct: false }] } });
    expect(ok.error).toBeNull();
    await svc.from("questions").delete().eq("id", ok.data as string);
  });
  it("kedvencek felhasználónként elkülönülnek", async () => {
    expect((await cl.a.from("favorites").insert({ user_id: ids.a, clue_id: clueId })).error).toBeNull();
    expect((await cl.b.from("favorites").select("clue_id")).data ?? []).toHaveLength(0);
    expect((await cl.b.from("favorites").insert({ user_id: ids.a, clue_id: clueId })).error).not.toBeNull();
    await cl.b.from("favorites").delete().eq("clue_id", clueId);
    expect((await cl.a.from("favorites").select("clue_id")).data).toHaveLength(1);
  });
  it("Storage: normál felhasználó nem tölthet fel, admin igen", async () => {
    const bytes = new Blob([new Uint8Array([0x89, 0x50, 0x4e, 0x47])], { type: "image/png" });
    const bad = await cl.a.storage.from("question-images").upload(`${ids.a}/t-${stamp}.png`, bytes, { contentType: "image/png" });
    expect(bad.error).not.toBeNull();
    const good = await cl.admin.storage.from("question-images").upload(`${ids.admin}/t-${stamp}.png`, bytes, { contentType: "image/png" });
    expect(good.error).toBeNull();
    await svc.storage.from("question-images").remove([`${ids.admin}/t-${stamp}.png`]);
    const wrongType = await cl.admin.storage.from("question-images").upload(`${ids.admin}/t-${stamp}.svg`, new Blob(["<svg/>"], { type: "image/svg+xml" }), { contentType: "image/svg+xml" });
    expect(wrongType.error).not.toBeNull();
  });
});
