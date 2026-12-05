import { describe, expect, it } from "vitest";
import {
  APP_ID,
  AUTH_CALLBACK_SCHEME,
  extractOAuthCodeFromUrl,
  isDailyReminderSupported,
  isNativeApp,
} from "./native";
import {
  isActiveSessionRoute,
  isRootNavigationRoute,
} from "@/components/NativeBridge";

describe("Capacitor native bridge helpers", () => {
  it("reports web/non-native environment cleanly in Node/Vitest", () => {
    expect(APP_ID).toBe("az.bulbul.app");
    expect(isNativeApp()).toBe(false);
    expect(isDailyReminderSupported()).toBe(false);
  });

  it("extracts PKCE OAuth code from az.bulbul.app callback deep links", () => {
    expect(
      extractOAuthCodeFromUrl(`${AUTH_CALLBACK_SCHEME}?code=abc123_pkce`)
    ).toBe("abc123_pkce");

    expect(
      extractOAuthCodeFromUrl(
        `${AUTH_CALLBACK_SCHEME}?state=xyz&code=token-999#ignored`
      )
    ).toBe("token-999");

    // Reject non-matching schemes or missing codes
    expect(extractOAuthCodeFromUrl("https://evil.example/?code=abc")).toBeNull();
    expect(extractOAuthCodeFromUrl(`${AUTH_CALLBACK_SCHEME}?error=denied`)).toBeNull();
    expect(extractOAuthCodeFromUrl("")).toBeNull();
  });

  it("classifies active lesson sessions vs root navigation routes for Android back button", () => {
    expect(isActiveSessionRoute("/lesson/1-1")).toBe(true);
    expect(isActiveSessionRoute("/lesson/6-5/")).toBe(true);
    expect(isActiveSessionRoute("/placement")).toBe(true);
    expect(isActiveSessionRoute("/placement/")).toBe(true);
    expect(isActiveSessionRoute("/learn")).toBe(false);
    expect(isActiveSessionRoute("/profile")).toBe(false);

    expect(isRootNavigationRoute("/")).toBe(true);
    expect(isRootNavigationRoute("/learn")).toBe(true);
    expect(isRootNavigationRoute("/learn/")).toBe(true);
    expect(isRootNavigationRoute("/vocabulary")).toBe(false);
    expect(isRootNavigationRoute("/privacy")).toBe(false);
  });
});
