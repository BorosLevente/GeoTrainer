export const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
export const isSupabaseConfigured = () =>
  /^https?:\/\//.test(supabaseUrl) && !supabaseUrl.includes("YOUR-PROJECT") && supabaseAnonKey.length > 20 && !supabaseAnonKey.includes("YOUR-ANON");
