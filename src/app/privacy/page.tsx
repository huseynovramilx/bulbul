import Link from "next/link";
import type { Metadata } from "next";
import { ArrowLeft, ShieldCheck } from "lucide-react";

export const metadata: Metadata = {
  title: "Məxfilik Siyasəti — Bülbül",
  description:
    "Bülbül İngilis Dili tətbiqinin məxfilik siyasəti və istifadəçi məlumatlarının qorunması qaydaları.",
};

export default function PrivacyPolicyPage() {
  return (
    <>
      <header className="top-stats-bar">
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <Link
            href="/profile"
            aria-label="Profilə qayıt"
            style={{
              width: 34,
              height: 34,
              borderRadius: 10,
              border: "1.5px solid var(--border-card)",
              backgroundColor: "var(--bg-card)",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <ArrowLeft size={17} />
          </Link>
          <h1 style={{ fontSize: "1.08rem", fontWeight: 900 }}>
            Məxfilik Siyasəti
          </h1>
        </div>
      </header>

      <main
        style={{
          flex: 1,
          padding: "16px 16px 32px",
          display: "flex",
          flexDirection: "column",
          gap: 14,
        }}
      >
        <section className="card" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <ShieldCheck size={20} color="var(--brand-500)" />
            <h2 style={{ fontSize: "1.04rem", fontWeight: 900 }}>
              Bülbül — Məxfilik Siyasəti
            </h2>
          </div>
          <p style={{ fontSize: "0.82rem", color: "var(--ink-muted)", fontWeight: 700 }}>
            Son yenilənmə: Dekabr 2026 • Tətbiq ID: az.bulbul.app
          </p>
          <p style={{ fontSize: "0.9rem", color: "var(--ink-secondary)", fontWeight: 600 }}>
            <strong>Bülbül</strong> ana dili Azərbaycan dili olan öyrəncilər üçün hazırlanmış pulsuz
            İngilis dili öyrənmə tətbiqidir. Məxfiliyinizə hörmət edirik və yalnız öyrənmə
            təcrübəsini təmin etmək üçün minimum məlumatlardan istifadə edirik.
          </p>
        </section>

        <section className="card" style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <h3 style={{ fontSize: "0.96rem", fontWeight: 900 }}>
            1. Cihazda Saxlanılan Məlumatlar (Qonaq Rejimi)
          </h3>
          <p style={{ fontSize: "0.88rem", color: "var(--ink-secondary)", fontWeight: 600 }}>
            Bülbül qeydiyyatsız və 100% oflayn işləyir. Tamamlanmış dərsləriniz, XP balınız,
            günlük seriyanız, SM-2 lüğət təkrar cədvəliniz və tənzimləmələriniz yalnız sizin
            cihazınızın yerli yaddaşında (<strong>IndexedDB / localStorage</strong>) saxlanılır.
            Bu məlumatlar Qonaq rejimində xarici serverlərə göndərilmir.
          </p>
        </section>

        <section className="card" style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <h3 style={{ fontSize: "0.96rem", fontWeight: 900 }}>
            2. Könüllü Bulud Hesabı və Sinxronizasiya
          </h3>
          <p style={{ fontSize: "0.88rem", color: "var(--ink-secondary)", fontWeight: 600 }}>
            Gələcək versiyalarda bulud sinxronizasiyası aktiv edildikdə və siz öz istəyinizlə
            Google və ya e-poçt kodu ilə daxil olduqda, cihazlararası tərəqqinizi qorumaq üçün
            e-poçt ünvanınız və öyrənmə göstəriciləriniz (XP, seriya, tamamlanmış dərslər,
            söz təkrar tarixçəsi) şifrələnmiş HTTPS bağlantısı vasitəsilə Supabase bulud
            bazasında saxlanılır. Məlumatlar heç vaxt üçüncü tərəflərə satılmır və reklam
            məqsədilə istifadə edilmir.
          </p>
        </section>

        <section className="card" style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <h3 style={{ fontSize: "0.96rem", fontWeight: 900 }}>
            3. Səs, Bildirişlər və İcazələr
          </h3>
          <p style={{ fontSize: "0.88rem", color: "var(--ink-secondary)", fontWeight: 600 }}>
            Tətbiq İngiliscə tələffüz üçün cihazın daxili mətn-nitq (TTS) mühərrikindən və ya
            tətbiq daxilindəki səs fayllarından istifadə edir — mikrofon yazısı aparılmır.
            Gündəlik seriya xatırlatması yalnız sizin açıq razılığınızla yerli bildiriş kimi
            planlaşdırılır.
          </p>
        </section>

        <section className="card" style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <h3 style={{ fontSize: "0.96rem", fontWeight: 900 }}>
            4. Məlumatların Silinməsi və Əlaqə
          </h3>
          <p style={{ fontSize: "0.88rem", color: "var(--ink-secondary)", fontWeight: 600 }}>
            Yerli tərəqqinizi istənilən vaxt <strong>Profil → Yerli tərəqqini sıfırla</strong>{" "}
            bölməsindən və ya tətbiqi silməklə ləğv edə bilərsiniz. Bulud hesabının silinməsi
            üçün{" "}
            <Link
              href="/delete-account"
              style={{ color: "var(--brand-600)", textDecoration: "underline", fontWeight: 800 }}
            >
              Hesabın Silinməsi səhifəsinə
            </Link>{" "}
            baxın.
          </p>
        </section>

        <section className="card" style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <h3 style={{ fontSize: "0.96rem", fontWeight: 900 }}>
            English Summary (Google Play Review)
          </h3>
          <p style={{ fontSize: "0.86rem", color: "var(--ink-secondary)", fontWeight: 600 }}>
            <strong>Bülbül</strong> (<code>az.bulbul.app</code>) is a free English-learning app for
            Azerbaijani speakers aimed at a general audience (13+). In Guest Mode (default in v1.0),
            all learning progress is stored exclusively on the user&apos;s device via IndexedDB; no
            personal data is collected, sold, or shared with third parties, and the app contains no
            advertising SDKs. If optional cloud sync is enabled and a user chooses to sign in, only
            their email address and learning progress are stored over HTTPS to sync across devices,
            and users may permanently delete their account in-app or via{" "}
            <Link
              href="/delete-account"
              style={{ color: "var(--brand-600)", textDecoration: "underline", fontWeight: 800 }}
            >
              /delete-account
            </Link>
            . Support inquiries: GitHub repository{" "}
            <code>github.com/huseynovramilx/bulbul</code>.
          </p>
        </section>
      </main>
    </>
  );
}
