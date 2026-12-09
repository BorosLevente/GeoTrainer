import { NextResponse, type NextRequest } from "next/server";
import { demoLogout } from "@/lib/server/auth/demo";
import { clearDemoCookie, demoToken } from "@/lib/server/auth/session";
import { isDemoMode } from "@/lib/server/config";
import { getStore } from "@/lib/server/store";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (origin && origin !== request.nextUrl.origin) return NextResponse.json({ error: "Érvénytelen kérés-eredet." }, { status: 403 });
  if (isDemoMode()) {
    await demoLogout(getStore(), await demoToken());
    await clearDemoCookie();
  } else {
    await (await createClient()).auth.signOut();
  }
  return NextResponse.redirect(new URL("/login", request.url), { status: 303 });
}
