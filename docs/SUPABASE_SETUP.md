> **Elavult (Phase 1.1 állapot).** Az aktuális információ: DATABASE_SETUP.md. Ez a fájl történeti referencia.

# Supabase beállítása

## 1. Projekt és kulcsok
1. supabase.com › New project.
2. Project Settings › API: másold ki a **Project URL**-t és az **anon public** kulcsot → `.env.local` (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`).
3. A **service_role** kulcsot soha ne másold be az alkalmazásba/`.env.local`-ba, és ne oszd meg.

## 2. Migrationök (SQL Editor, sorrendben)
`0001_schema.sql` → `0002_rls.sql` → `0003_seed_categories.sql` → `0004_security_hardening.sql` → `0005_admin_questions_storage.sql`

- Frissítés Phase 1-ről: ha a 0001–0003 már lefutott, csak a 0004 és 0005 kell. Ha nem biztos, mi futott: a 0001–0003 **nem** újrafuttatható (újra futtatva „already exists” hibát ad – ártalmatlan, de ne ismételd); a 0004 és 0005 igen.
- Ha a 0005 végén ezt látod: `NOTICE: storage.objects policy-k nem hozhatók létre…`, állítsd be a Storage-policykat kézzel (lásd lent, 4. pont).
- Opcionális CLI-s út (nem lett kipróbálva): `npx supabase login`, `npx supabase link --project-ref <REF>`, majd a fájlok futtatása/`db push` a Supabase CLI dokumentációja szerint.

## 3. Auth
Authentication › URL Configuration: Site URL `http://localhost:3000`, Redirect URLs: `http://localhost:3000/auth/callback` (és éles domain). Fejlesztéshez az „Confirm email” kikapcsolható; élesben maradjon bekapcsolva.

## 4. Storage (képfeltöltés)
A 0005 létrehozza a `question-images` bucketet: **public**, 2 MB, `image/jpeg`, `image/png`, `image/webp`. Ellenőrzés: Storage › Buckets › `question-images` › beállítások.
Policyk (Storage › Policies › `storage.objects`), ha kézzel kell:
- SELECT, role `authenticated`: `bucket_id = 'question-images'`
- INSERT, role `authenticated`, WITH CHECK: `bucket_id = 'question-images' and public.is_admin()`
- UPDATE és DELETE, role `authenticated`: `bucket_id = 'question-images' and public.is_admin()`
Fájlútvonal: `<admin-user-uuid>/<uuid>.<ext>`.
Ha a Storage-be tett feltöltés nem kell: hagyd figyelmen kívül, a kép URL-es megoldás enélkül is működik.

## 5. Admin kinevezése
```sql
update public.profiles set role = 'admin' where id = '<USER-UUID>';
```
SQL Editorból (postgres szerepkör). Kliensről nem lehetséges (szándékosan).

## 6. Első tartalom
Admin › Országok (ellenőrzött forrásból, forrás+licenc kitöltésével) → Tananyagok → Kérdések. Ne tölts fel kitalált statisztikát vagy ellenőrizetlen (pl. Plonkit-) tartalmat.

## Hibaelhárítás
- „A Supabase még nincs beállítva”: `.env.local` hiányzik/üres, vagy nem indítottad újra a `npm run dev`-et.
- „Ehhez nincs jogosultságod” admin műveletnél: a fiókod `role` értéke nem `admin`, vagy a 0004/0005 nem futott le.
- Feltöltésnél „bucket not found”: a 0005 nem futott le.
