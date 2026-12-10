import { createServerClient } from "@supabase/ssr";
import type { CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

type CookieToSet = { name: string; value: string; options: CookieOptions };

/**
 * Útvonalvédelem (Edge). Csak „kapuőr”: a tényleges jogosultság-ellenőrzés minden API-hívásnál és szerveroldali
 * oldalbetöltésnél a szolgáltatásrétegben történik (lib/server/services). Az /api útvonalak maguk adnak 401-et.
 */
const PUBLIC_PREFIXES = ["/login", "/register", "/reset-password", "/update-password", "/auth", "/legal", "/api"];
const isPublic = (path: string) => path === "/" || PUBLIC_PREFIXES.some((p) => path === p || path.startsWith(`${p}/`));

const env = (k: string) => (process.env[k] ?? "").trim();
const placeholder = (v: string) => !v || /YOUR-|<|CHANGE_ME/i.test(v);
function dataMode(): "demo" | "supabase" {
  const forced = env("GEOTRAINER_DATA_MODE");
  if (forced === "demo" || forced === "supabase") return forced;
  const url = env("NEXT_PUBLIC_SUPABASE_URL"), anon = env("NEXT_PUBLIC_SUPABASE_ANON_KEY"), service = env("SUPABASE_SERVICE_ROLE_KEY");
  return /^https?:\/\//.test(url) && !placeholder(url) && anon.length > 20 && !placeholder(anon) && service.length > 20 && !placeholder(service) ? "supabase" : "demo";
}

function toLogin(request: NextRequest) {
  const url = request.nextUrl.clone();
  url.pathname = "/login";
  url.search = "";
  const next = request.nextUrl.pathname + request.nextUrl.search;
  if (next !== "/") url.searchParams.set("next", next);
  return NextResponse.redirect(url);
}

export async function updateSession(request: NextRequest) {
  const path = request.nextUrl.pathname;
  if (dataMode() === "demo") {
    // Demo mód: a süti érvényességét a szerver ellenőrzi; itt csak a nyilvánvalóan kijelentkezett látogatót irányítjuk át.
    if (!request.cookies.get("gt_session") && !isPublic(path)) return toLogin(request);
    return NextResponse.next({ request });
  }
  let response = NextResponse.next({ request });
  const url = env("NEXT_PUBLIC_SUPABASE_URL"), anon = env("NEXT_PUBLIC_SUPABASE_ANON_KEY");
  if (!url || !anon) return response;
  const supabase = createServerClient(url, anon, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list: CookieToSet[]) => {
        list.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      }
    }
  });
  // getClaims: helyi aláírás-ellenőrzés (nincs hálózati kör az Auth-szerverhez minden kérésnél); lejárt tokent frissít
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub && !isPublic(path)) return toLogin(request);
  if (claims?.sub && !claims.is_anonymous && (path === "/login" || path === "/register")) {
    const u = request.nextUrl.clone(); u.pathname = "/dashboard"; u.search = "";
    return NextResponse.redirect(u);
  }
  return response;
}
