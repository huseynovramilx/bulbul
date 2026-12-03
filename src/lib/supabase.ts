import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { withBasePath } from "./basePath";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() || "";
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() || "";

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

let clientSingleton: SupabaseClient | null = null;

export function getSupabaseClient(): SupabaseClient | null {
  if (!isSupabaseConfigured) return null;
  if (!clientSingleton) {
    clientSingleton = createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    });
  }
  return clientSingleton;
}

export async function signInWithGoogleOAuth(): Promise<{ error?: string }> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return { error: "Bulud sinxronizasiyası hazırda aktiv deyil (Qonaq rejimi aktivdir)." };
  }
  const redirectTo =
    typeof window !== "undefined"
      ? `${window.location.origin}${withBasePath("/profile/")}`
      : undefined;

  const { error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo },
  });

  return error ? { error: error.message } : {};
}

export async function sendEmailOtp(email: string): Promise<{ error?: string }> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return { error: "Bulud sinxronizasiyası hazırda aktiv deyil." };
  }
  const emailRedirectTo =
    typeof window !== "undefined"
      ? `${window.location.origin}${withBasePath("/profile/")}`
      : undefined;

  const { error } = await supabase.auth.signInWithOtp({
    email: email.trim(),
    options: { emailRedirectTo },
  });

  return error ? { error: error.message } : {};
}

export async function verifyEmailOtpCode(
  email: string,
  token: string
): Promise<{ error?: string }> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return { error: "Bulud sinxronizasiyası hazırda aktiv deyil." };
  }

  const { error } = await supabase.auth.verifyOtp({
    email: email.trim(),
    token: token.trim(),
    type: "email",
  });

  return error ? { error: error.message } : {};
}
