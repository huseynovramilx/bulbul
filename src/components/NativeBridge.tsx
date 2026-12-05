"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { stopAllAudio } from "@/lib/audio";
import { configureNativeChrome, isNativeApp } from "@/lib/native";
import { handleNativeAuthCallback } from "@/lib/supabase";

export function isActiveSessionRoute(pathname: string): boolean {
  return (
    pathname.startsWith("/lesson/") ||
    pathname === "/placement" ||
    pathname === "/placement/"
  );
}

export function isRootNavigationRoute(pathname: string): boolean {
  return (
    pathname === "/" ||
    pathname === "/learn" ||
    pathname === "/learn/"
  );
}

/**
 * Mounts Android/Capacitor lifecycle handlers:
 * - Light system bar icon styling + splash screen dismissal
 * - Audio stop when backgrounded
 * - Custom Tabs OAuth deep link callback (az.bulbul.app://auth-callback)
 * - Hardware Back button handling with exit confirmation during active lessons
 */
export function NativeBridge() {
  const pathname = usePathname() || "/";
  const router = useRouter();
  const pathnameRef = useRef(pathname);
  const [confirmExitOpen, setConfirmExitOpen] = useState(false);

  useEffect(() => {
    pathnameRef.current = pathname;
  }, [pathname]);

  useEffect(() => {
    if (!isNativeApp()) return;

    void configureNativeChrome();

    let cancelled = false;
    const handles: Array<{ remove: () => Promise<void> }> = [];

    const registerListeners = async () => {
      try {
        const { App } = await import("@capacitor/app");
        if (cancelled) return;

        const stateHandle = await App.addListener("appStateChange", ({ isActive }) => {
          if (!isActive) {
            stopAllAudio();
          }
        });
        if (cancelled) {
          await stateHandle.remove();
        } else {
          handles.push(stateHandle);
        }

        const urlHandle = await App.addListener("appUrlOpen", async ({ url }) => {
          const result = await handleNativeAuthCallback(url);
          if (result.handled) {
            router.push("/profile");
          }
        });
        if (cancelled) {
          await urlHandle.remove();
        } else {
          handles.push(urlHandle);
        }

        const backHandle = await App.addListener("backButton", () => {
          const currentPath = pathnameRef.current;

          if (isActiveSessionRoute(currentPath)) {
            stopAllAudio();
            setConfirmExitOpen(true);
            return;
          }

          if (isRootNavigationRoute(currentPath)) {
            void App.exitApp();
            return;
          }

          if (
            currentPath.startsWith("/privacy") ||
            currentPath.startsWith("/delete-account")
          ) {
            router.push("/profile");
            return;
          }

          router.push("/learn");
        });
        if (cancelled) {
          await backHandle.remove();
        } else {
          handles.push(backHandle);
        }
      } catch {
        // Native App plugin unavailable
      }
    };

    void registerListeners();

    return () => {
      cancelled = true;
      for (const h of handles) {
        void h.remove();
      }
    };
  }, [router]);

  if (!confirmExitOpen) {
    return null;
  }

  const handleConfirmExit = () => {
    setConfirmExitOpen(false);
    stopAllAudio();
    const target = pathnameRef.current.startsWith("/placement") ? "/" : "/learn";
    router.push(target);
  };

  return (
    <div
      className="drawer-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Dərsdən çıxış təsdiqi"
      onClick={() => setConfirmExitOpen(false)}
    >
      <div
        className="drawer-sheet"
        style={{ display: "flex", flexDirection: "column", gap: 14 }}
        onClick={(e) => e.stopPropagation()}
      >
        <h2 style={{ fontSize: "1.12rem", fontWeight: 900 }}>
          Dərsdən çıxmaq istəyirsiniz?
        </h2>
        <p
          style={{
            fontSize: "0.92rem",
            color: "var(--ink-secondary)",
            fontWeight: 600,
          }}
        >
          İndi çıxsanız bu sessiyadakı cari irəliləyişiniz yadda saxlanılmayacaq.
        </p>
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setConfirmExitOpen(false)}
          >
            Dərsə davam et
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            style={{ color: "var(--pomegranate-600)" }}
            onClick={handleConfirmExit}
          >
            Bəli, dərsdən çıx
          </button>
        </div>
      </div>
    </div>
  );
}
