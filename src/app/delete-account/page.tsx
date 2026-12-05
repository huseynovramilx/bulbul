import Link from "next/link";
import type { Metadata } from "next";
import { ArrowLeft, Trash2 } from "lucide-react";

export const metadata: Metadata = {
  title: "Hesabın və Məlumatların Silinməsi — Bülbül",
  description:
    "Bülbül tətbiqində yerli məlumatların və bulud hesabının birdəfəlik silinməsi qaydaları.",
};

export default function DeleteAccountPage() {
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
            Hesabın Silinməsi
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
            <Trash2 size={20} color="var(--pomegranate-500)" />
            <h2 style={{ fontSize: "1.04rem", fontWeight: 900 }}>
              Bülbül — Hesab və Məlumatların Silinməsi
            </h2>
          </div>
          <p style={{ fontSize: "0.88rem", color: "var(--ink-secondary)", fontWeight: 600 }}>
            İstifadəçilər istənilən vaxt həm cihazdakı yerli tərəqqilərini, həm də (bulud
            sinxronizasiyası aktiv olduqda) bulud hesablarını birdəfəlik silə bilərlər.
          </p>
        </section>

        <section className="card" style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <h3 style={{ fontSize: "0.96rem", fontWeight: 900 }}>
            1. Tətbiq Daxilində Silmə (Dərhal)
          </h3>
          <ol
            style={{
              paddingLeft: 18,
              display: "flex",
              flexDirection: "column",
              gap: 6,
              fontSize: "0.88rem",
              color: "var(--ink-secondary)",
              fontWeight: 600,
            }}
          >
            <li>Bülbül tətbiqini açın və alt menyudan <strong>Profil</strong> bölməsinə keçin.</li>
            <li>
              <strong>Qonaq rejimi üçün:</strong> <em>«Yerli tərəqqini sıfırla»</em> düyməsinə
              basın və təsdiqləyin.
            </li>
            <li>
              <strong>Bulud hesabı üçün (daxil olunubsa):</strong>{" "}
              <em>«Hesabı və bulud məlumatlarını sil»</em> düyməsinə basın və təsdiqləyin.
              Hesabınız və əlaqəli bütün cədvəllər dərhal silinir.
            </li>
          </ol>
        </section>

        <section className="card" style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <h3 style={{ fontSize: "0.96rem", fontWeight: 900 }}>
            2. Hansı Məlumatlar Silinir?
          </h3>
          <ul
            style={{
              paddingLeft: 18,
              display: "flex",
              flexDirection: "column",
              gap: 6,
              fontSize: "0.88rem",
              color: "var(--ink-secondary)",
              fontWeight: 600,
            }}
          >
            <li>
              <strong>Birdəfəlik silinir:</strong> autentifikasiya hesabı (e-poçt), profil
              məlumatları (XP, seriya, mükafat daşları), tamamlanmış dərslər və SM-2 söz
              təkrar tarixçəsi.
            </li>
            <li>
              <strong>Anonimləşdirilir:</strong> göndərilmiş dərs/tərcümə düzəliş bildirişləri
              istifadəçi kimliyindən ayrılır (<code>user_id = null</code>) ki, kurrikulum
              keyfiyyəti qorunsun.
            </li>
          </ul>
        </section>

        <section className="card" style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <h3 style={{ fontSize: "0.96rem", fontWeight: 900 }}>
            English Summary (Google Play Data Deletion Policy)
          </h3>
          <p style={{ fontSize: "0.86rem", color: "var(--ink-secondary)", fontWeight: 600 }}>
            Users of <strong>Bülbül</strong> (<code>az.bulbul.app</code>) can delete their local
            progress or cloud account immediately inside the app via{" "}
            <strong>Profile → Reset Local Progress</strong> or{" "}
            <strong>Profile → Delete Account &amp; Cloud Data</strong> (when signed in). Deleting a
            cloud account permanently removes the authentication record, learner profile, completed
            lessons, and spaced-repetition records immediately, with zero retention period. If you
            cannot access the app and need manual account deletion assistance, open a deletion
            request at <code>github.com/huseynovramilx/bulbul/issues</code>.
          </p>
        </section>
      </main>
    </>
  );
}
