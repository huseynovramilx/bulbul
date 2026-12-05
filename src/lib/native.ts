export const APP_ID = "az.bulbul.app";
export const APP_VERSION = "1.0.0";
export const AUTH_CALLBACK_SCHEME = `${APP_ID}://auth-callback`;
export const PUBLIC_WEB_ORIGIN = "https://huseynovramilx.github.io/bulbul";

const DAILY_REMINDER_NOTIFICATION_ID = 1001;
const DAILY_REMINDER_CHANNEL_ID = "bulbul-daily-reminder";

interface CapacitorWindow extends Window {
  androidBridge?: unknown;
  webkit?: { messageHandlers?: { bridge?: unknown } };
  Capacitor?: { isNativePlatform?: () => boolean };
}

/**
 * Synchronous, SSR-safe check for Capacitor native runtime (Android/iOS)
 * without eagerly importing browser-only Capacitor plugins during Next.js static prerendering.
 */
export function isNativeApp(): boolean {
  if (typeof window === "undefined") return false;
  const win = window as CapacitorWindow;
  try {
    if (typeof win.Capacitor?.isNativePlatform === "function") {
      return win.Capacitor.isNativePlatform();
    }
    return Boolean(win.androidBridge || win.webkit?.messageHandlers?.bridge);
  } catch {
    return false;
  }
}

export async function configureNativeChrome(): Promise<void> {
  if (!isNativeApp()) return;
  try {
    const { SystemBars, SystemBarsStyle } = await import("@capacitor/core");
    await SystemBars.setStyle({ style: SystemBarsStyle.Light });
  } catch {
    // Ignore on platforms where SystemBars styling is unavailable
  }
  try {
    const { SplashScreen } = await import("@capacitor/splash-screen");
    await SplashScreen.hide();
  } catch {
    // SplashScreen may already be hidden
  }
}

export async function speakNativeTts(
  text: string,
  slow: boolean
): Promise<boolean> {
  if (!isNativeApp() || !text.trim()) return false;
  try {
    const { QueueStrategy, TextToSpeech } = await import(
      "@capacitor-community/text-to-speech"
    );
    await TextToSpeech.speak({
      text: text.trim(),
      lang: "en-US",
      rate: slow ? 0.72 : 0.96,
      pitch: 1.0,
      volume: 1.0,
      queueStrategy: QueueStrategy.Flush,
    });
    return true;
  } catch {
    return false;
  }
}

export async function stopNativeTts(): Promise<void> {
  if (!isNativeApp()) return;
  try {
    const { TextToSpeech } = await import("@capacitor-community/text-to-speech");
    await TextToSpeech.stop();
  } catch {
    // Ignore stop errors if TTS engine was not speaking
  }
}

export function triggerHapticTap(): void {
  if (!isNativeApp()) return;
  void import("@capacitor/haptics")
    .then(({ Haptics, ImpactStyle }) =>
      Haptics.impact({ style: ImpactStyle.Light })
    )
    .catch(() => {});
}

export function triggerHapticSuccess(): void {
  if (!isNativeApp()) return;
  void import("@capacitor/haptics")
    .then(({ Haptics, NotificationType }) =>
      Haptics.notification({ type: NotificationType.Success })
    )
    .catch(() => {});
}

export function triggerHapticWarning(): void {
  if (!isNativeApp()) return;
  void import("@capacitor/haptics")
    .then(({ Haptics, NotificationType }) =>
      Haptics.notification({ type: NotificationType.Warning })
    )
    .catch(() => {});
}

export function triggerHapticCelebration(): void {
  if (!isNativeApp()) return;
  void import("@capacitor/haptics")
    .then(({ Haptics, NotificationType }) =>
      Haptics.notification({ type: NotificationType.Success })
    )
    .catch(() => {});
}

/**
 * Writes a base64 PNG data URL to the app's cache directory and launches the
 * native Android Share sheet (WhatsApp, Instagram, Telegram, etc.).
 */
export async function sharePngDataUrlNative(params: {
  dataUrl: string;
  fileName: string;
  title: string;
  text: string;
}): Promise<boolean> {
  if (!isNativeApp() || !params.dataUrl) return false;
  try {
    const [{ Directory, Filesystem }, { Share }] = await Promise.all([
      import("@capacitor/filesystem"),
      import("@capacitor/share"),
    ]);

    const base64Payload = params.dataUrl.includes(",")
      ? params.dataUrl.split(",")[1]
      : params.dataUrl;

    const written = await Filesystem.writeFile({
      path: params.fileName,
      data: base64Payload,
      directory: Directory.Cache,
    });

    await Share.share({
      title: params.title,
      text: params.text,
      files: [written.uri],
      dialogTitle: params.title,
    });
    return true;
  } catch {
    return false;
  }
}

export async function openAuthBrowser(url: string): Promise<void> {
  if (!isNativeApp()) return;
  const { Browser } = await import("@capacitor/browser");
  await Browser.open({
    url,
    presentationStyle: "popover",
    toolbarColor: "#0B6E8C",
  });
}

export async function closeAuthBrowser(): Promise<void> {
  if (!isNativeApp()) return;
  try {
    const { Browser } = await import("@capacitor/browser");
    await Browser.close();
  } catch {
    // Browser may already be closed by the user
  }
}

/**
 * Extracts a Supabase PKCE OAuth authorization code from an incoming
 * az.bulbul.app://auth-callback?code=... deep link URL.
 */
export function extractOAuthCodeFromUrl(url: string): string | null {
  if (!url || !url.startsWith(AUTH_CALLBACK_SCHEME)) {
    return null;
  }
  try {
    const parsed = new URL(url);
    const code = parsed.searchParams.get("code")?.trim();
    return code || null;
  } catch {
    return null;
  }
}

export function isDailyReminderSupported(): boolean {
  return isNativeApp();
}

export async function enableDailyStreakReminder(
  hour = 20,
  minute = 0
): Promise<{ enabled: boolean; reason?: string }> {
  if (!isNativeApp()) {
    return {
      enabled: false,
      reason: "Xatırlatmalar yalnız mobil tətbiqdə aktivləşdirilə bilər.",
    };
  }

  try {
    const { LocalNotifications } = await import(
      "@capacitor/local-notifications"
    );

    const current = await LocalNotifications.checkPermissions();
    let granted = current.display === "granted";

    if (!granted) {
      const requested = await LocalNotifications.requestPermissions();
      granted = requested.display === "granted";
    }

    if (!granted) {
      return {
        enabled: false,
        reason:
          "Bildiriş icazəsi verilmədi. İstəsəniz cihaz tənzimləmələrindən aktiv edə bilərsiniz.",
      };
    }

    await LocalNotifications.createChannel({
      id: DAILY_REMINDER_CHANNEL_ID,
      name: "Gündəlik Seriya Xatırlatması",
      description:
        "Gündə 5 dəqiqəlik İngilis dili məşqi üçün mehriban xatırlatma",
      importance: 3,
      visibility: 1,
    }).catch(() => {});

    await LocalNotifications.cancel({
      notifications: [{ id: DAILY_REMINDER_NOTIFICATION_ID }],
    }).catch(() => {});

    await LocalNotifications.schedule({
      notifications: [
        {
          id: DAILY_REMINDER_NOTIFICATION_ID,
          channelId: DAILY_REMINDER_CHANNEL_ID,
          title: "Bülbül səni gözləyir! 🔥",
          body: "Gündə cəmi 5 dəqiqə məşq et və öyrənmə seriyanı qoru.",
          schedule: {
            on: { hour, minute },
            repeats: true,
          },
        },
      ],
    });

    return { enabled: true };
  } catch {
    return {
      enabled: false,
      reason: "Xatırlatma planlaşdırılarkən xəta baş verdi.",
    };
  }
}

export async function disableDailyStreakReminder(): Promise<void> {
  if (!isNativeApp()) return;
  try {
    const { LocalNotifications } = await import(
      "@capacitor/local-notifications"
    );
    await LocalNotifications.cancel({
      notifications: [{ id: DAILY_REMINDER_NOTIFICATION_ID }],
    });
  } catch {
    // Ignore cancellation errors
  }
}
