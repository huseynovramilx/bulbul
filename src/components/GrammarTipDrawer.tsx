"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Volume2, X } from "lucide-react";
import type { GrammarTip } from "@/lib/schema";
import { playEnglishAudio } from "@/lib/audio";
import { BulbulMascot } from "./BulbulMascot";

interface GrammarTipDrawerProps {
  tip: GrammarTip | null;
  unitNumber?: number;
  onClose: () => void;
}

export function GrammarTipDrawer({
  tip,
  unitNumber,
  onClose,
}: GrammarTipDrawerProps) {
  return (
    <AnimatePresence>
      {tip && (
        <motion.div
          className="drawer-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            className="drawer-sheet"
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", damping: 28, stiffness: 320 }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label={tip.titleAz}
          >
            <div
              style={{
                display: "flex",
                alignItems: "flex-start",
                justifyContent: "space-between",
                gap: 12,
                marginBottom: 14,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <BulbulMascot pose="grammar-tip" size={68} />
                <div>
                  <span
                    style={{
                      fontSize: "0.76rem",
                      fontWeight: 800,
                      textTransform: "uppercase",
                      letterSpacing: "0.04em",
                      color: "var(--brand-500)",
                    }}
                  >
                    {unitNumber
                      ? `Bölmə ${unitNumber} • Qrammatika İpucu`
                      : "Qrammatika İpucu"}
                  </span>
                  <h2
                    style={{
                      fontSize: "1.18rem",
                      fontWeight: 900,
                      lineHeight: 1.25,
                    }}
                  >
                    {tip.titleAz}
                  </h2>
                </div>
              </div>

              <button
                type="button"
                id="close-grammar-drawer-btn"
                onClick={onClose}
                aria-label="Bağla"
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 10,
                  border: "1.5px solid var(--border-card)",
                  backgroundColor: "var(--bg-card)",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  cursor: "pointer",
                  flexShrink: 0,
                }}
              >
                <X size={19} />
              </button>
            </div>

            <p
              style={{
                color: "var(--ink-secondary)",
                fontSize: "0.94rem",
                fontWeight: 600,
                marginBottom: 18,
              }}
            >
              {tip.summaryAz}
            </p>

            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              {tip.sections.map((sec, idx) => (
                <section key={idx} className="card" style={{ padding: 16 }}>
                  <h3
                    style={{
                      fontSize: "1.02rem",
                      fontWeight: 800,
                      marginBottom: 6,
                      color: "var(--ink-primary)",
                    }}
                  >
                    {sec.headingAz}
                  </h3>
                  <p
                    style={{
                      fontSize: "0.91rem",
                      color: "var(--ink-secondary)",
                      marginBottom: 12,
                    }}
                  >
                    {sec.explanationAz}
                  </p>

                  <div
                    style={{ display: "flex", flexDirection: "column", gap: 10 }}
                  >
                    {sec.contrastPairs.map((pair, pIdx) => {
                      const cleanSpeakableEn = (
                        pair.audioText ||
                        pair.en
                          .replace(/\/[^/]+\//g, "")
                          .replace(/\s*\(.*?\)/g, "")
                          .replace(/\s*\/\s*/g, ", ")
                          .replace(/\s+/g, " ")
                      ).trim();
                      return (
                        <div
                          key={pIdx}
                          style={{
                            padding: "10px 12px",
                            borderRadius: 12,
                            backgroundColor: "var(--bg-subtle)",
                            border: "1.5px solid var(--border-card)",
                          }}
                        >
                          <div
                            style={{
                              fontSize: "0.88rem",
                              color: "var(--ink-secondary)",
                              fontWeight: 700,
                              marginBottom: 4,
                            }}
                          >
                            🇦🇿 {pair.az}
                          </div>
                          <div
                            style={{
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "space-between",
                              gap: 8,
                            }}
                          >
                            <span
                              style={{
                                fontSize: "0.98rem",
                                fontWeight: 800,
                                color: "var(--brand-600)",
                              }}
                            >
                              🇬🇧 {pair.en}
                            </span>
                            <button
                              type="button"
                              onClick={() => playEnglishAudio(cleanSpeakableEn)}
                              aria-label={`${cleanSpeakableEn} tələffüzünü dinlə`}
                              style={{
                                width: 32,
                                height: 32,
                                borderRadius: 9,
                                border: "none",
                                backgroundColor: "var(--brand-500)",
                                color: "#fff",
                                display: "inline-flex",
                                alignItems: "center",
                                justifyContent: "center",
                                cursor: "pointer",
                                flexShrink: 0,
                              }}
                            >
                              <Volume2 size={16} />
                            </button>
                          </div>

                          {pair.wrongEn && (
                            <div
                              style={{
                                marginTop: 6,
                                fontSize: "0.84rem",
                                fontWeight: 700,
                                color: "var(--pomegranate-600)",
                              }}
                            >
                              ✗ Yanlış:{" "}
                              <span style={{ textDecoration: "line-through" }}>
                                {pair.wrongEn}
                              </span>
                            </div>
                          )}

                          {pair.noteAz && (
                            <div
                              style={{
                                marginTop: 4,
                                fontSize: "0.83rem",
                                color: "var(--ink-secondary)",
                              }}
                            >
                              💡 {pair.noteAz}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {sec.phoneticNoteAz && (
                    <div
                      style={{
                        marginTop: 12,
                        padding: "10px 12px",
                        borderRadius: 12,
                        backgroundColor: "var(--saffron-50)",
                        border: "1.5px solid var(--saffron-100)",
                        fontSize: "0.86rem",
                        fontWeight: 700,
                        color: "var(--saffron-600)",
                      }}
                    >
                      🔊 {sec.phoneticNoteAz}
                    </div>
                  )}
                </section>
              ))}
            </div>

            <button
              type="button"
              id="confirm-grammar-drawer-btn"
              className="btn btn-primary"
              style={{ marginTop: 18 }}
              onClick={onClose}
            >
              Aydındır, davam edək!
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
