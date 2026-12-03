import posthog from "posthog-js";

const posthogKey = process.env.NEXT_PUBLIC_POSTHOG_KEY?.trim() || "";
const posthogHost =
  process.env.NEXT_PUBLIC_POSTHOG_HOST?.trim() || "https://us.i.posthog.com";

let initialized = false;

export function initAnalytics(): void {
  if (typeof window === "undefined" || !posthogKey || initialized) return;
  try {
    posthog.init(posthogKey, {
      api_host: posthogHost,
      persistence: "localStorage",
      capture_pageview: true,
    });
    initialized = true;
  } catch {
    // Analytics is strictly optional
  }
}

export function trackEvent(
  eventName: string,
  properties?: Record<string, unknown>
): void {
  if (typeof window === "undefined" || !posthogKey) return;
  if (!initialized) initAnalytics();
  try {
    posthog.capture(eventName, properties);
  } catch {
    // Ignore analytics errors
  }
}
