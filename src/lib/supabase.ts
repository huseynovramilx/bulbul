import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { withBasePath } from "./basePath";
import {
  AUTH_CALLBACK_SCHEME,
  closeAuthBrowser,
  extractOAuthCodeFromUrl,
  isNativeApp,
  openAuthBrowser,
} from "./native";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() || "";
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() || "";

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

let clientSingleton: SupabaseClient | null = null;

export function getSupabaseClient(): SupabaseClient | null {
  if (!isSupabaseConfigured) return null;
  if (!clientSingleton) {
    clientSingleton = createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        flowType: "pkce",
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
    return {
      error: "Bulud sinxronizasiyası hazırda aktiv deyil (Qonaq rejimi aktivdir).",
    };
  }

  if (isNativeApp()) {
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: AUTH_CALLBACK_SCHEME,
        skipBrowserRedirect: true,
      },
    });
    if (error) {
      return { error: error.message };
    }
    if (data?.url) {
      await openAuthBrowser(data.url);
    }
    return {};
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

export async function handleNativeAuthCallback(
  callbackUrl: string
): Promise<{ handled: boolean; error?: string }> {
  const code = extractOAuthCodeFromUrl(callbackUrl);
  if (!code) {
    return { handled: false };
  }

  await closeAuthBrowser();

  const supabase = getSupabaseClient();
  if (!supabase) {
    return { handled: true, error: "Bulud sinxronizasiyası aktiv deyil." };
  }

  const { error } = await supabase.auth.exchangeCodeForSession(code);
  return error ? { handled: true, error: error.message } : { handled: true };
}

export async function sendEmailOtp(email: string): Promise<{ error?: string }> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return { error: "Bulud sinxronizasiyası hazırda aktiv deyil." };
  }
  const emailRedirectTo = isNativeApp()
    ? AUTH_CALLBACK_SCHEME
    : typeof window !== "undefined"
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

/**
 * Permanently deletes the signed-in user's Supabase account and cascades deletion
 * across learner_profiles, completed_lessons, and lexeme_srs via migration 003.
 */
export async function deleteCloudAccount(): Promise<{ error?: string }> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return { error: "Bulud sinxronizasiyası hazırda aktiv deyil." };
  }

  const { error } = await supabase.rpc("delete_my_account");
  if (error) {
    return { error: error.message };
  }

  await supabase.auth.signOut().catch(() => {});
  return {};
}
