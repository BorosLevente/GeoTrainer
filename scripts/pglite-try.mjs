import { PGlite } from "@electric-sql/pglite";
import { pgcrypto } from "@electric-sql/pglite/contrib/pgcrypto";
import { readFileSync, readdirSync } from "fs";
const db = new PGlite({ extensions: { pgcrypto } });
const run = async (f) => { try { await db.exec(readFileSync(f, "utf8")); console.log("OK", f); } catch (e) { console.log("FAIL", f, e.message); } };
await run("supabase/tests/local_stub.sql");
for (const f of readdirSync("supabase/migrations").sort()) await run("supabase/migrations/" + f);
const r = await db.query("select count(*) from public.categories"); console.log(r.rows);
await db.exec("set role authenticated");
try { await db.query("select * from public.questions"); console.log("questions readable?!"); } catch (e) { console.log("questions blocked:", e.message); }
