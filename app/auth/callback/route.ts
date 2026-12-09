import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

/** OAuth / e-mail-megerősítés visszatérési pontja (csak Supabase módban). A next paraméter csak relatív útvonal lehet. */
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? "/dashboard";
  const safeNext = next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\") ? next : "/dashboard";
  if (code) {
    const { error } = await (await createClient()).auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(`${origin}${safeNext}`);
  }
  const err = searchParams.get("error_description");
  return NextResponse.redirect(`${origin}/login${err ? "?error=oauth" : ""}`);
}
