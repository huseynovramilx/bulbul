"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Bell,
  BookOpen,
  Cloud,
  Flame,
  Gem,
  Headphones,
  LogOut,
  Mail,
  PenLine,
  RefreshCw,
  RotateCcw,
  Share2,
  Shield,
  ShieldCheck,
  Trash2,
  Zap,
} from "lucide-react";
import { ALL_LESSONS, LEXEMES, UNITS } from "@/lib/curriculum";
import { computeLearnerLevel } from "@/lib/levels";
import {
  computePackCatalogProgress,
  TOTAL_PACK_WORDS,
  VOCAB_PACK_CATALOG,
} from "@/lib/packs";
import { READING_CATALOG } from "@/lib/readings";
import { STUDIO_CATALOG } from "@/lib/studio";
import { getLexemeMasteryTier } from "@/lib/srs";
import { playTapSfx } from "@/lib/audio";
import {
  computeLiveStreak,
  type DailyGoalMinutes,
  useLearnerStore,
} from "@/lib/store";
import {
  deleteCloudAccount,
  getSupabaseClient,
  isSupabaseConfigured,
  sendEmailOtp,
  signInWithGoogleOAuth,
  verifyEmailOtpCode,
} from "@/lib/supabase";
import {
  APP_VERSION,
  disableDailyStreakReminder,
  enableDailyStreakReminder,
  isDailyReminderSupported,
} from "@/lib/native";
import { syncGuestToAccount } from "@/lib/sync";
import { BottomNav } from "@/components/BottomNav";
import { BulbulMascot } from "@/components/BulbulMascot";
import {
  LevelProgressCard,
  LevelScaleSettingCard,
} from "@/components/LevelProgressCard";
import { StreakShareModal } from "@/components/StreakShareModal";

const subscribeNoop = () => () => {};

export default function ProfilePage() {
  const totalXp = useLearnerStore((s) => s.totalXp);
  const currentStreak = useLearnerStore((s) => s.currentStreak);
  const longestStreak = useLearnerStore((s) => s.longestStreak);
  const lastActiveDate = useLearnerStore((s) => s.lastActiveDate);
  const gems = useLearnerStore((s) => s.gems);
  const streakFreezes = useLearnerStore((s) => s.streakFreezes);
  const dailyGoalMinutes = useLearnerStore((s) => s.dailyGoalMinutes);
  const levelScale = useLearnerStore((s) => s.levelScale);
  const unlockedUnit = useLearnerStore((s) => s.unlockedUnit);
  const soundEnabled = useLearnerStore((s) => s.soundEnabled);
  const dailyReminderEnabled = useLearnerStore((s) => s.dailyReminderEnabled);
  const completedLessons = useLearnerStore((s) => s.completedLessons);
  const completedReadings = useLearnerStore((s) => s.completedReadings);
  const completedStudioPrompts = useLearnerStore(
    (s) => s.completedStudioPrompts
  );
  const srs = useLearnerStore((s) => s.srs);
  const reports = useLearnerStore((s) => s.reports);
  const setDailyGoalMinutes = useLearnerStore((s) => s.setDailyGoalMinutes);
  const setLevelScale = useLearnerStore((s) => s.setLevelScale);
  const setDailyReminderEnabled = useLearnerStore(
    (s) => s.setDailyReminderEnabled
  );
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
  const [reminderMessage, setReminderMessage] = useState<string>("");
  const [busy, setBusy] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [confirmDeleteAccount, setConfirmDeleteAccount] = useState(false);

  const reminderSupported = useSyncExternalStore(
    subscribeNoop,
    isDailyReminderSupported,
    () => false
  );

  const completedCount = Object.keys(completedLessons).length;
  const levelInfo = computeLearnerLevel({
    completedLessons,
    unlockedUnit,
    scale: levelScale,
    srs,
    completedReadings,
    completedStudioPrompts,
  });
  const liveStreak = computeLiveStreak({
    currentStreak,
    lastActiveDate,
    streakFreezes,
  });

  const vocabStats = useMemo(() => {
    const now = new Date();
    let coreLearned = 0;
    let coreStrong = 0;
    let coreWeak = 0;
    for (const lex of LEXEMES) {
      const tier = getLexemeMasteryTier(srs[lex.id], now);
      if (tier === "strong") {
        coreStrong += 1;
        coreLearned += 1;
      } else if (tier === "learning") {
        coreLearned += 1;
      } else if (tier === "weak") {
        coreWeak += 1;
      }
    }
    const packProg = computePackCatalogProgress(srs, now);
    const totalWords = LEXEMES.length + TOTAL_PACK_WORDS;
    const totalLearned = coreLearned + packProg.learnedPackWords;
    const totalStrong = coreStrong + packProg.strongPackWords;
    const totalWeak = coreWeak + packProg.weakPackWordIds.length;
    const masteryPct = Math.round(
      (((totalLearned - totalStrong) * 0.5 + totalStrong) /
        Math.max(1, totalWords)) *
        100
    );
    return {
      totalWords,
      totalLearned,
      totalStrong,
      totalWeak,
      coreLearned,
      packLearned: packProg.learnedPackWords,
      masteryPct,
    };
  }, [srs]);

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

  const handleToggleReminder = async () => {
    setReminderMessage("");
    if (dailyReminderEnabled) {
      await disableDailyStreakReminder();
      setDailyReminderEnabled(false);
      setReminderMessage("Gündəlik xatırlatma söndürüldü.");
      return;
    }

    const res = await enableDailyStreakReminder(20, 0);
    if (res.enabled) {
      setDailyReminderEnabled(true);
      setReminderMessage("✓ Hər gün saat 20:00-da seriya xatırlatması aktivdir!");
    } else if (res.reason) {
      setReminderMessage(res.reason);
    }
  };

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
    setConfirmDeleteAccount(false);
    setSyncMessage("Hesabdan çıxıldı (yerli tərəqqi qorunub saxlanılır).");
  };

  const handleDeleteCloudAccount = async () => {
    setBusy(true);
    setSyncMessage("");
    const { error } = await deleteCloudAccount();
    setBusy(false);
    if (error) {
      setSyncMessage(`Hesab silinərkən xəta: ${error}`);
      return;
    }
    resetGuestProgress();
    setUserEmail(null);
    setConfirmDeleteAccount(false);
    setSyncMessage("✓ Hesabınız və bütün bulud məlumatlarınız birdəfəlik silindi.");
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

        <LevelProgressCard
          levelInfo={levelInfo}
          onToggleScale={() => {
            playTapSfx(soundEnabled);
            setLevelScale(levelScale === "cefr" ? "ielts" : "cefr");
          }}
        />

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
          id="profile-vocab-mastery-card"
          style={{ display: "flex", flexDirection: "column", gap: 10 }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 8,
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 7,
                color: "var(--brand-600)",
                fontWeight: 900,
                fontSize: "0.94rem",
              }}
            >
              <BookOpen size={17} />
              <span>Lüğət Mənimsəməsi</span>
            </div>
            <Link
              href="/vocabulary"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 4,
                fontSize: "0.78rem",
                fontWeight: 900,
                color: "var(--brand-600)",
              }}
            >
              Lüğəti aç <ArrowRight size={14} />
            </Link>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "baseline",
              justifyContent: "space-between",
              gap: 8,
            }}
          >
            <div style={{ fontSize: "1.35rem", fontWeight: 900 }}>
              {vocabStats.totalLearned}{" "}
              <span
                style={{
                  fontSize: "0.86rem",
                  fontWeight: 700,
                  color: "var(--ink-muted)",
                }}
              >
                / {vocabStats.totalWords} söz
              </span>
            </div>
            <span
              style={{
                fontSize: "0.8rem",
                fontWeight: 900,
                color: "var(--brand-600)",
              }}
            >
              {vocabStats.masteryPct}%
            </span>
          </div>

          <div
            style={{
              width: "100%",
              height: 8,
              borderRadius: 999,
              backgroundColor: "var(--bg-subtle)",
              overflow: "hidden",
            }}
            aria-hidden="true"
          >
            <div
              style={{
                width: `${vocabStats.masteryPct}%`,
                height: "100%",
                borderRadius: 999,
                backgroundColor: "var(--brand-500)",
                transition: "width 0.25s ease",
              }}
            />
          </div>

          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: 10,
              fontSize: "0.76rem",
              fontWeight: 800,
              color: "var(--ink-secondary)",
            }}
          >
            <span>
              Əsas: {vocabStats.coreLearned}/{LEXEMES.length}
            </span>
            <span>
              Paketlər ({VOCAB_PACK_CATALOG.length}): {vocabStats.packLearned}/
              {TOTAL_PACK_WORDS}
            </span>
            <span style={{ color: "var(--brand-600)" }}>
              Möhkəm: {vocabStats.totalStrong}
            </span>
            {vocabStats.totalWeak > 0 && (
              <span style={{ color: "var(--pomegranate-600)" }}>
                Zəif: {vocabStats.totalWeak}
              </span>
            )}
          </div>
        </section>

        <section
          id="profile-ielts-labs-grid"
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: 10,
          }}
        >
          <Link
            href="/reading"
            id="profile-reading-lab-card"
            className="card"
            style={{
              padding: 14,
              display: "flex",
              flexDirection: "column",
              gap: 4,
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 6,
                color: "var(--lapis-600)",
                fontWeight: 800,
                fontSize: "0.78rem",
              }}
            >
              <Headphones size={15} /> OXU &amp; DİNLƏMƏ
            </div>
            <div style={{ fontSize: "1.32rem", fontWeight: 900, marginTop: 2 }}>
              {Object.keys(completedReadings ?? {}).length}{" "}
              <span
                style={{
                  fontSize: "0.84rem",
                  fontWeight: 700,
                  color: "var(--ink-muted)",
                }}
              >
                / {READING_CATALOG.length} mətn
              </span>
            </div>
            <div
              style={{
                fontSize: "0.74rem",
                color: "var(--brand-600)",
                fontWeight: 800,
                display: "inline-flex",
                alignItems: "center",
                gap: 3,
              }}
            >
              Mətnlərə keç <ArrowRight size={12} />
            </div>
          </Link>

          <Link
            href="/studio"
            id="profile-studio-lab-card"
            className="card"
            style={{
              padding: 14,
              display: "flex",
              flexDirection: "column",
              gap: 4,
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 6,
                color: "var(--saffron-600)",
                fontWeight: 800,
                fontSize: "0.78rem",
              }}
            >
              <PenLine size={15} /> YAZI &amp; DANIŞIQ
            </div>
            <div style={{ fontSize: "1.32rem", fontWeight: 900, marginTop: 2 }}>
              {Object.keys(completedStudioPrompts ?? {}).length}{" "}
              <span
                style={{
                  fontSize: "0.84rem",
                  fontWeight: 700,
                  color: "var(--ink-muted)",
                }}
              >
                / {STUDIO_CATALOG.length} tapşırıq
              </span>
            </div>
            <div
              style={{
                fontSize: "0.74rem",
                color: "var(--brand-600)",
                fontWeight: 800,
                display: "inline-flex",
                alignItems: "center",
                gap: 3,
              }}
            >
              Studiyanı aç <ArrowRight size={12} />
            </div>
          </Link>
        </section>

        <LevelScaleSettingCard
          scale={levelScale}
          onChangeScale={(nextScale) => {
            playTapSfx(soundEnabled);
            setLevelScale(nextScale);
          }}
        />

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

        {reminderSupported && (
          <section
            className="card"
            style={{ display: "flex", flexDirection: "column", gap: 10 }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 10,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <Bell size={19} color="var(--saffron-500)" />
                <div>
                  <h2 style={{ fontSize: "0.98rem", fontWeight: 900 }}>
                    Gündəlik Xatırlatma (20:00)
                  </h2>
                  <p
                    style={{
                      fontSize: "0.8rem",
                      color: "var(--ink-secondary)",
                      fontWeight: 600,
                    }}
                  >
                    Seriyanı itirməmək üçün hər axşam mehriban bildiriş al.
                  </p>
                </div>
              </div>
              <button
                type="button"
                id="toggle-daily-reminder-btn"
                className={`btn ${
                  dailyReminderEnabled ? "btn-primary" : "btn-secondary"
                }`}
                style={{ width: "auto", minHeight: 40, paddingInline: 14, fontSize: "0.84rem" }}
                onClick={handleToggleReminder}
              >
                {dailyReminderEnabled ? "Aktivdir" : "Aç"}
              </button>
            </div>
            {reminderMessage && (
              <div
                style={{
                  fontSize: "0.82rem",
                  fontWeight: 800,
                  color: "var(--brand-600)",
                }}
              >
                {reminderMessage}
              </div>
            )}
          </section>
        )}

        <section
          className="card"
          style={{ display: "flex", flexDirection: "column", gap: 12 }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <Cloud size={20} color="var(--brand-500)" />
            <h2 style={{ fontSize: "1rem", fontWeight: 900 }}>
              Yaddaş və Sinxronizasiya
            </h2>
          </div>

          <p
            style={{
              fontSize: "0.86rem",
              color: "var(--ink-secondary)",
              fontWeight: 600,
            }}
          >
            Bütün dərslərin, XP balın və SM-2 söz tarixçən bu cihazda avtomatik
            olaraq qorunur və <strong>100% oflayn</strong> işləyir.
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
              ✓ Qonaq rejimi aktivdir — qeydiyyatsız və internetsiz bütün{" "}
              {UNITS.length} bölməni ({ALL_LESSONS.length} dərs) rahatlıqla öyrənə
              bilərsən.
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
                disabled={busy}
                onClick={handleSignOut}
              >
                <LogOut size={17} /> Hesabdan çıx
              </button>

              {!confirmDeleteAccount ? (
                <button
                  type="button"
                  id="delete-cloud-account-btn"
                  className="btn btn-secondary"
                  style={{
                    minHeight: 42,
                    fontSize: "0.85rem",
                    color: "var(--pomegranate-600)",
                  }}
                  disabled={busy}
                  onClick={() => setConfirmDeleteAccount(true)}
                >
                  <Trash2 size={16} /> Hesabı və bulud məlumatlarını sil
                </button>
              ) : (
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: 8,
                    padding: 12,
                    borderRadius: 12,
                    backgroundColor: "var(--pomegranate-50)",
                    border: "1.5px solid var(--pomegranate-500)",
                  }}
                >
                  <div
                    style={{
                      fontSize: "0.84rem",
                      fontWeight: 800,
                      color: "var(--pomegranate-600)",
                    }}
                  >
                    Əminsiniz? Bulud hesabınız, XP və bütün sinxronlaşdırılmış
                    məlumatlar birdəfəlik silinəcək.
                  </div>
                  <div style={{ display: "flex", gap: 8 }}>
                    <button
                      type="button"
                      id="confirm-delete-cloud-account-btn"
                      className="btn btn-pomegranate"
                      style={{ minHeight: 40, fontSize: "0.84rem" }}
                      disabled={busy}
                      onClick={handleDeleteCloudAccount}
                    >
                      Bəli, birdəfəlik sil
                    </button>
                    <button
                      type="button"
                      id="cancel-delete-cloud-account-btn"
                      className="btn btn-secondary"
                      style={{ minHeight: 40, fontSize: "0.84rem" }}
                      disabled={busy}
                      onClick={() => setConfirmDeleteAccount(false)}
                    >
                      Ləğv et
                    </button>
                  </div>
                </div>
              )}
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

        {/* Legal, Privacy & App Version (Google Play Compliance) */}
        <section
          className="card"
          style={{ display: "flex", flexDirection: "column", gap: 10, padding: 14 }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <ShieldCheck size={18} color="var(--brand-500)" />
            <h2 style={{ fontSize: "0.95rem", fontWeight: 900 }}>
              Məxfilik və Haqqında
            </h2>
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
            <Link
              href="/privacy"
              id="profile-privacy-link"
              style={{
                fontSize: "0.85rem",
                fontWeight: 800,
                color: "var(--brand-600)",
                textDecoration: "underline",
              }}
            >
              Məxfilik Siyasəti
            </Link>
            <Link
              href="/delete-account"
              id="profile-delete-account-link"
              style={{
                fontSize: "0.85rem",
                fontWeight: 800,
                color: "var(--brand-600)",
                textDecoration: "underline",
              }}
            >
              Hesabın və Məlumatların Silinməsi
            </Link>
          </div>

          <div
            style={{
              fontSize: "0.78rem",
              fontWeight: 700,
              color: "var(--ink-muted)",
            }}
          >
            Bülbül v{APP_VERSION} • az.bulbul.app
          </div>
        </section>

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
          levelBadge: levelInfo.shortBadge,
        }}
      />
    </>
  );
}
