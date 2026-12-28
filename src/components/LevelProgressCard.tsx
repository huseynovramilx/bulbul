"use client";

import { motion } from "framer-motion";
import { ArrowLeftRight, GraduationCap, Sparkles } from "lucide-react";
import type {
  LevelProgressInfo,
  LevelScale,
  LevelTransitionSummary,
} from "@/lib/levels";

interface LevelProgressCardProps {
  levelInfo: LevelProgressInfo;
  transition?: LevelTransitionSummary;
  onToggleScale?: () => void;
  embedded?: boolean;
}

export function LevelProgressCard({
  levelInfo,
  transition,
  onToggleScale,
  embedded = false,
}: LevelProgressCardProps) {
  const leveledUp = Boolean(
    transition &&
      transition.after.scale === levelInfo.scale &&
      transition.leveledUp
  );
  const percentGain =
    transition && transition.after.scale === levelInfo.scale
      ? transition.percentGainDisplay
      : 0;
  const initialPct =
    transition && transition.after.scale === levelInfo.scale
      ? leveledUp && !levelInfo.isMaxLevel
        ? 0
        : transition.before.percentToNext
      : levelInfo.percentToNext;

  const accentIsSaffron =
    leveledUp || levelInfo.isMaxLevel || levelInfo.awaitingNextTierContent;

  const containerStyle: React.CSSProperties = embedded
    ? {
        padding: "12px 13px",
        borderRadius: 14,
        backgroundColor: leveledUp ? "var(--saffron-50)" : "var(--brand-50)",
        border: `1.5px solid ${
          leveledUp ? "var(--saffron-500)" : "var(--brand-100)"
        }`,
        display: "flex",
        flexDirection: "column",
        gap: 9,
        width: "100%",
        textAlign: "left",
      }
    : {
        padding: 15,
        backgroundColor: leveledUp ? "var(--saffron-50)" : "var(--bg-card)",
        borderColor: leveledUp ? "var(--saffron-500)" : "var(--border-card)",
        display: "flex",
        flexDirection: "column",
        gap: 10,
        width: "100%",
        textAlign: "left",
      };

  const toggleTargetLabel =
    levelInfo.scale === "cefr" ? "IELTS Hədəf" : "A1–B2";

  return (
    <div className={embedded ? undefined : "card"} style={containerStyle}>
      {/* Top Row: Level Title + Percentage Badge */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 10,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 9,
            minWidth: 0,
          }}
        >
          <div
            style={{
              width: 36,
              height: 36,
              borderRadius: 11,
              backgroundColor: accentIsSaffron
                ? "var(--saffron-500)"
                : "var(--brand-500)",
              color: "#ffffff",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
            }}
          >
            {leveledUp ? <Sparkles size={18} /> : <GraduationCap size={19} />}
          </div>

          <div style={{ minWidth: 0 }}>
            <div
              style={{
                fontSize: "0.72rem",
                fontWeight: 900,
                textTransform: "uppercase",
                letterSpacing: "0.04em",
                color: accentIsSaffron
                  ? "var(--saffron-600)"
                  : "var(--brand-600)",
              }}
            >
              {leveledUp
                ? `🎉 Yeni Səviyyə! • ${levelInfo.scaleLabelAz}`
                : `İngilis Dili Səviyyəsi • ${
                    levelInfo.scale === "cefr" ? "CEFR" : "IELTS"
                  }`}
            </div>
            <div
              style={{
                fontSize: "1.06rem",
                fontWeight: 900,
                color: "var(--ink-primary)",
                lineHeight: 1.2,
              }}
            >
              {levelInfo.titleAz}
            </div>
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 6,
            flexShrink: 0,
          }}
        >
          {percentGain > 0 && (
            <span
              style={{
                padding: "3px 8px",
                borderRadius: 999,
                backgroundColor: "var(--saffron-100)",
                color: "var(--saffron-600)",
                fontSize: "0.75rem",
                fontWeight: 900,
              }}
            >
              +{percentGain}%
            </span>
          )}

          <span
            style={{
              padding: "4px 11px",
              borderRadius: 999,
              backgroundColor: accentIsSaffron
                ? "var(--saffron-100)"
                : "var(--brand-100)",
              color: accentIsSaffron
                ? "var(--saffron-600)"
                : "var(--brand-600)",
              fontSize: "0.92rem",
              fontWeight: 900,
            }}
          >
            {levelInfo.percentToNext}%
          </span>
        </div>
      </div>

      {/* Smooth Animated Progress Bar */}
      <div
        role="progressbar"
        aria-valuenow={levelInfo.percentToNext}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`${levelInfo.currentLabel} irəliləyişi: ${levelInfo.percentToNext}%`}
        style={{
          width: "100%",
          height: 11,
          borderRadius: 999,
          backgroundColor: embedded ? "rgba(11, 110, 140, 0.14)" : "var(--bg-muted)",
          overflow: "hidden",
        }}
      >
        <motion.div
          key={`${levelInfo.scale}-${levelInfo.levelCode}`}
          initial={{ width: `${initialPct}%` }}
          animate={{ width: `${levelInfo.percentToNext}%` }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          style={{
            height: "100%",
            borderRadius: 999,
            backgroundColor: accentIsSaffron
              ? "var(--saffron-500)"
              : "var(--brand-500)",
          }}
        />
      </div>

      {/* Bottom Row: Next-level % caption + optional quick scale toggle */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 8,
          flexWrap: "wrap",
        }}
      >
        <span
          style={{
            fontSize: "0.79rem",
            fontWeight: 700,
            color: "var(--ink-secondary)",
          }}
        >
          {levelInfo.subtitleAz}
        </span>

        {onToggleScale && (
          <button
            type="button"
            onClick={onToggleScale}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 4,
              padding: "3px 9px",
              borderRadius: 999,
              border: "1.5px solid var(--border-card)",
              backgroundColor: "var(--bg-card)",
              color: "var(--brand-600)",
              fontSize: "0.73rem",
              fontWeight: 900,
              cursor: "pointer",
              flexShrink: 0,
            }}
            aria-label={`${toggleTargetLabel} — şkalanı dəyiş`}
            title="Səviyyə şkalasını dəyiş (A1–B2 / IELTS)"
          >
            <ArrowLeftRight size={12} aria-hidden="true" />
            <span>{toggleTargetLabel}</span>
          </button>
        )}
      </div>
    </div>
  );
}

interface LevelScaleSettingCardProps {
  scale: LevelScale;
  onChangeScale: (nextScale: LevelScale) => void;
}

const SCALE_OPTIONS: Array<{
  value: LevelScale;
  titleAz: string;
  descAz: string;
}> = [
  {
    value: "cefr",
    titleAz: "A1 – B2",
    descAz: "Ümumi İngiliscə (CEFR)",
  },
  {
    value: "ielts",
    titleAz: "IELTS Hədəf",
    descAz: "< 4.0 təməl → 6.0 hədəf",
  },
];

export function LevelScaleSettingCard({
  scale,
  onChangeScale,
}: LevelScaleSettingCardProps) {
  return (
    <section
      className="card"
      style={{ display: "flex", flexDirection: "column", gap: 10 }}
    >
      <div>
        <h2 style={{ fontSize: "1rem", fontWeight: 900 }}>Səviyyə Şkalası</h2>
        <p
          style={{
            fontSize: "0.8rem",
            color: "var(--ink-secondary)",
            fontWeight: 600,
            marginTop: 2,
          }}
        >
          İrəliləyişini Ümumi İngiliscə (A1–B2) və ya IELTS (&lt; 4.0 təməl →
          6.0 hədəf) şkalası ilə izlə.
        </p>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: 8,
        }}
      >
        {SCALE_OPTIONS.map((opt) => {
          const active = scale === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              id={`profile-scale-${opt.value}`}
              onClick={() => onChangeScale(opt.value)}
              style={{
                padding: "10px 10px",
                borderRadius: 11,
                border: `1.5px solid ${
                  active ? "var(--brand-500)" : "var(--border-card)"
                }`,
                backgroundColor: active ? "var(--brand-50)" : "var(--bg-card)",
                boxShadow: active
                  ? "0 2px 0 var(--brand-500)"
                  : "0 2px 0 var(--border-card-lip)",
                cursor: "pointer",
                textAlign: "center",
              }}
            >
              <div
                style={{
                  fontSize: "0.94rem",
                  fontWeight: 900,
                  color: active ? "var(--brand-600)" : "var(--ink-primary)",
                }}
              >
                {opt.titleAz}
              </div>
              <div
                style={{
                  fontSize: "0.74rem",
                  fontWeight: 700,
                  color: "var(--ink-secondary)",
                  marginTop: 2,
                }}
              >
                {opt.descAz}
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
