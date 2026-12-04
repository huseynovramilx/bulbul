"use client";

import { useEffect, useState } from "react";
import {
  Cloud,
  Flame,
  Gem,
  LogOut,
  Mail,
  RefreshCw,
  RotateCcw,
  Share2,
  Shield,
  Zap,
} from "lucide-react";
import { ALL_LESSONS } from "@/lib/curriculum";
import {
  computeLiveStreak,
  type DailyGoalMinutes,
  useLearnerStore,
} from "@/lib/store";
import {
  getSupabaseClient,
  isSupabaseConfigured,
  sendEmailOtp,
  signInWithGoogleOAuth,
  verifyEmailOtpCode,
} from "@/lib/supabase";
import { syncGuestToAccount } from "@/lib/sync";
import { BottomNav } from "@/components/BottomNav";
import { BulbulMascot } from "@/components/BulbulMascot";
import { StreakShareModal } from "@/components/StreakShareModal";

export default function ProfilePage() {
  const totalXp = useLearnerStore((s) => s.totalXp);
  const currentStreak = useLearnerStore((s) => s.currentStreak);
  const longestStreak = useLearnerStore((s) => s.longestStreak);
  const lastActiveDate = useLearnerStore((s) => s.lastActiveDate);
  const gems = useLearnerStore((s) => s.gems);
  const streakFreezes = useLearnerStore((s) => s.streakFreezes);
  const dailyGoalMinutes = useLearnerStore((s) => s.dailyGoalMinutes);
  const completedLessons = useLearnerStore((s) => s.completedLessons);
  const reports = useLearnerStore((s) => s.reports);
  const setDailyGoalMinutes = useLearnerStore((s) => s.setDailyGoalMinutes);
  const applyMergedSnapshot = useLearnerStore((s) => s.applyMergedSnapshot);
  const reconcileStreakForDate = useLearnerStore(
    (s) => s.reconcileStreakForDate
  );
  const resetGuestProgress = useLearnerStore((s) => s.resetGuestProgress);

  const [shareOpen, setShareOpen] = useState(false);
  const [authEmail, setAuthEmail] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [syncMessage, setSyncMessage] = useState<string>("");
  const [busy, setBusy] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const completedCount = Object.keys(completedLessons).length;
  const liveStreak = computeLiveStreak({
    currentStreak,
    lastActiveDate,
    streakFreezes,
  });

  useEffect(() => {
    const supabase = getSupabaseClient();
    if (!supabase) return;

    supabase.auth.getUser().then(({ data }) => {
      if (data.user?.email) {
        setUserEmail(data.user.email);
      }
    });

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setUserEmail(session?.user?.email ?? null);
      }
    );

    return () => {
      listener.subscription.unsubscribe();
    };
  }, []);

  const handleSyncNow = async () => {
    setBusy(true);
    setSyncMessage("");
    const res = await syncGuestToAccount(useLearnerStore.getState());
    if (res.synced && res.merged) {
      applyMergedSnapshot(res.merged);
      reconcileStreakForDate();
      setSyncMessage("✓ Buludla uğurla sinxronlaşdırıldı!");
    } else if (res.error) {
      setSyncMessage(`Xəta: ${res.error}`);
    } else {
      setSyncMessage("Sinxronizasiya üçün əvvəlcə hesaba daxil olun.");
    }
    setBusy(false);
  };

  const handleSendOtp = async () => {
    if (!authEmail.trim()) return;
    setBusy(true);
    const { error } = await sendEmailOtp(authEmail);
    setBusy(false);
    if (error) {
      setSyncMessage(error);
    } else {
      setOtpSent(true);
      setSyncMessage("Təsdiq kodu e-poçt ünvanınıza göndərildi!");
    }
  };

  const handleVerifyOtp = async () => {
    if (!otpCode.trim()) return;
    setBusy(true);
    const { error } = await verifyEmailOtpCode(authEmail, otpCode);
    if (error) {
      setSyncMessage(error);
      setBusy(false);
      return;
    }
    setOtpSent(false);
    await handleSyncNow();
  };

  const handleSignOut = async () => {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    await supabase.auth.signOut();
    setUserEmail(null);
    setSyncMessage("Hesabdan çıxıldı (yerli tərəqqi qorunub saxlanılır).");
  };

  return (
    <>
      <header className="top-stats-bar">
        <h1 style={{ fontSize: "1.14rem", fontWeight: 900 }}>
          👤 Profil və Tənzimləmələr
        </h1>
      </header>

      <main
        style={{
          flex: 1,
          padding: "16px 16px 26px",
          display: "flex",
          flexDirection: "column",
          gap: 16,
        }}
      >
        <section
          className="card"
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <BulbulMascot pose="idle" size={72} />
            <div>
              <div style={{ fontSize: "1.1rem", fontWeight: 900 }}>
                {userEmail ? userEmail : "Bülbül Öyrənci (Qonaq)"}
              </div>
              <div
                style={{
                  fontSize: "0.82rem",
                  fontWeight: 700,
                  color: "var(--ink-secondary)",
                }}
              >
                {completedCount} / {ALL_LESSONS.length} dərs tamamlanıb
              </div>
            </div>
          </div>

          <button
            type="button"
            id="profile-share-streak-btn"
            className="btn btn-secondary"
            style={{ width: "auto", minHeight: 42, paddingInline: 12 }}
            onClick={() => setShareOpen(true)}
          >
            <Share2 size={16} /> Paylaş
          </button>
        </section>

        <section
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: 10,
          }}
        >
          <div className="card" style={{ padding: 14 }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 6,
                color: "var(--saffron-600)",
                fontWeight: 800,
                fontSize: "0.8rem",
              }}
            >
              <Flame size={15} /> GÜN SERİYASI
            </div>
            <div style={{ fontSize: "1.42rem", fontWeight: 900, marginTop: 4 }}>
              {liveStreak} gün
            </div>
            <div
              style={{
                fontSize: "0.75rem",
                color: "var(--ink-muted)",
                fontWeight: 700,
              }}
            >
              Rekord: {longestStreak} gün
            </div>
          </div>

          <div className="card" style={{ padding: 14 }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 6,
                color: "var(--brand-600)",
                fontWeight: 800,
                fontSize: "0.8rem",
              }}
            >
              <Zap size={15} /> ÜMUMİ XP
            </div>
            <div style={{ fontSize: "1.42rem", fontWeight: 900, marginTop: 4 }}>
              {totalXp} XP
            </div>
            <div
              style={{
                fontSize: "0.75rem",
                color: "var(--ink-muted)",
                fontWeight: 700,
              }}
            >
              {completedCount} dərs bitib
            </div>
          </div>

          <div className="card" style={{ padding: 14 }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 6,
                color: "var(--pomegranate-600)",
                fontWeight: 800,
                fontSize: "0.8rem",
              }}
            >
              <Gem size={15} /> MÜKAFAT DAŞLARI
            </div>
            <div style={{ fontSize: "1.42rem", fontWeight: 900, marginTop: 4 }}>
              {gems} 💎
            </div>
          </div>

          <div className="card" style={{ padding: 14 }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 6,
                color: "var(--brand-600)",
                fontWeight: 800,
                fontSize: "0.8rem",
              }}
            >
              <Shield size={15} /> QORUYUCULAR
            </div>
            <div style={{ fontSize: "1.42rem", fontWeight: 900, marginTop: 4 }}>
              {streakFreezes} ədəd
            </div>
          </div>
        </section>

        <section
          className="card"
          style={{ display: "flex", flexDirection: "column", gap: 10 }}
        >
          <h2 style={{ fontSize: "1rem", fontWeight: 900 }}>Gündəlik Hədəf</h2>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(3, 1fr)",
              gap: 8,
            }}
          >
            {([5, 10, 15] as DailyGoalMinutes[]).map((m) => {
              const active = dailyGoalMinutes === m;
              return (
                <button
                  key={m}
                  type="button"
                  id={`profile-goal-${m}`}
                  onClick={() => setDailyGoalMinutes(m)}
                  style={{
                    padding: "10px 8px",
                    borderRadius: 11,
                    border: `1.5px solid ${
                      active ? "var(--brand-500)" : "var(--border-card)"
                    }`,
                    backgroundColor: active
                      ? "var(--brand-50)"
                      : "var(--bg-card)",
                    fontWeight: 900,
                    color: active ? "var(--brand-600)" : "var(--ink-primary)",
                    cursor: "pointer",
                  }}
                >
                  {m} dəq
                </button>
              );
            })}
          </div>
        </section>

        <section
          className="card"
          style={{ display: "flex", flexDirection: "column", gap: 12 }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <Cloud size={20} color="var(--brand-500)" />
            <h2 style={{ fontSize: "1rem", fontWeight: 900 }}>
              Yaddaş və Bulud Sinxronizasiyası
            </h2>
          </div>

          <p
            style={{
              fontSize: "0.86rem",
              color: "var(--ink-secondary)",
              fontWeight: 600,
            }}
          >
            Bütün dərslərin, XP və SM-2 söz tarixçən bu cihazın{" "}
            <strong>IndexedDB</strong> yaddaşında avtomatik qorunur.
          </p>

          {!isSupabaseConfigured ? (
            <div
              style={{
                padding: "10px 12px",
                borderRadius: 12,
                backgroundColor: "var(--bg-subtle)",
                fontSize: "0.83rem",
                fontWeight: 700,
                color: "var(--ink-secondary)",
              }}
            >
              ✓ Qonaq Rejimi (IndexedDB) tam aktivdir. Cihazlararası hesab
              sinxronizasiyası üçün <code>NEXT_PUBLIC_SUPABASE_URL</code> və{" "}
              <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> mühit dəyişənləri
              qoşulduqda Google və E-poçt girişi avtomatik aktivləşir.
            </div>
          ) : userEmail ? (
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <button
                type="button"
                id="sync-now-btn"
                className="btn btn-primary"
                disabled={busy}
                onClick={handleSyncNow}
              >
                <RefreshCw size={17} /> İndi Sinxronlaşdır
              </button>
              <button
                type="button"
                id="sign-out-btn"
                className="btn btn-secondary"
                onClick={handleSignOut}
              >
                <LogOut size={17} /> Hesabdan çıx
              </button>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <button
                type="button"
                id="google-oauth-btn"
                className="btn btn-primary"
                disabled={busy}
                onClick={() => signInWithGoogleOAuth()}
              >
                Google ilə daxil ol və sinxronlaşdır
              </button>

              <div style={{ display: "flex", gap: 8 }}>
                <input
                  id="email-otp-input"
                  type="email"
                  value={authEmail}
                  onChange={(e) => setAuthEmail(e.target.value)}
                  placeholder="E-poçt ünvanınız..."
                  className="lesson-input"
                  style={{ minHeight: 46, fontSize: "0.92rem" }}
                />
                <button
                  type="button"
                  id="send-otp-btn"
                  className="btn btn-secondary"
                  style={{ width: "auto", minHeight: 46, paddingInline: 14 }}
                  disabled={busy || !authEmail.trim()}
                  onClick={handleSendOtp}
                >
                  <Mail size={17} /> Kod
                </button>
              </div>

              {otpSent && (
                <div style={{ display: "flex", gap: 8 }}>
                  <input
                    id="verify-otp-code-input"
                    type="text"
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value)}
                    placeholder="6 rəqəmli kod..."
                    className="lesson-input"
                    style={{ minHeight: 46, fontSize: "0.92rem" }}
                  />
                  <button
                    type="button"
                    id="verify-otp-btn"
                    className="btn btn-primary"
                    style={{ width: "auto", minHeight: 46, paddingInline: 16 }}
                    disabled={busy || !otpCode.trim()}
                    onClick={handleVerifyOtp}
                  >
                    Təsdiqlə
                  </button>
                </div>
              )}
            </div>
          )}

          {syncMessage && (
            <div
              style={{
                fontSize: "0.84rem",
                fontWeight: 800,
                color: "var(--brand-600)",
              }}
            >
              {syncMessage}
            </div>
          )}
        </section>

        {reports.length > 0 && (
          <section className="card" style={{ padding: 14 }}>
            <div
              style={{
                fontSize: "0.85rem",
                fontWeight: 800,
                color: "var(--ink-secondary)",
              }}
            >
              Göndərdiyiniz cavab bildirişləri: {reports.length}
            </div>
          </section>
        )}

        {/* Two-step Confirmed Local Progress Reset */}
        <section className="card" style={{ padding: 14 }}>
          {!confirmReset ? (
            <button
              type="button"
              id="reset-progress-btn"
              className="btn btn-secondary"
              style={{ minHeight: 44, fontSize: "0.88rem", color: "var(--pomegranate-600)" }}
              onClick={() => setConfirmReset(true)}
            >
              <RotateCcw size={16} /> Yerli tərəqqini sıfırla
            </button>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <div
                style={{
                  fontSize: "0.85rem",
                  fontWeight: 800,
                  color: "var(--pomegranate-600)",
                }}
              >
                Əminsiniz? Bu cihazdakı bütün tamamlanmış dərslər, XP və seriya sıfırlanacaq.
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                <button
                  type="button"
                  id="confirm-reset-progress-btn"
                  className="btn btn-pomegranate"
                  style={{ minHeight: 42, fontSize: "0.86rem" }}
                  onClick={() => {
                    resetGuestProgress();
                    setConfirmReset(false);
                    setSyncMessage("Yerli tərəqqi sıfırlandı.");
                  }}
                >
                  Bəli, sıfırla
                </button>
                <button
                  type="button"
                  id="cancel-reset-progress-btn"
                  className="btn btn-secondary"
                  style={{ minHeight: 42, fontSize: "0.86rem" }}
                  onClick={() => setConfirmReset(false)}
                >
                  Ləğv et
                </button>
              </div>
            </div>
          )}
        </section>
      </main>

      <BottomNav />

      <StreakShareModal
        isOpen={shareOpen}
        onClose={() => setShareOpen(false)}
        stats={{
          streakDays: liveStreak,
          totalXp,
          completedLessonsCount: completedCount,
        }}
      />
    </>
  );
}
