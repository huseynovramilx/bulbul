"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Download, Share2, X } from "lucide-react";
import {
  renderStreakShareCard,
  shareOrDownloadStreakCard,
  type StreakCardStats,
} from "@/lib/streakCard";

interface StreakShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  stats: StreakCardStats;
}

export function StreakShareModal({
  isOpen,
  onClose,
  stats,
}: StreakShareModalProps) {
  const [previewUrl, setPreviewUrl] = useState<string>("");
  const [statusNote, setStatusNote] = useState<string>("");

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    renderStreakShareCard(stats).then(({ dataUrl }) => {
      if (active) setPreviewUrl(dataUrl);
    });
    return () => {
      active = false;
    };
  }, [isOpen, stats]);

  const handleShare = async () => {
    const res = await shareOrDownloadStreakCard(stats);
    if (res === "shared") {
      setStatusNote("Uğurla paylaşıldı!");
    } else {
      setStatusNote("Şəkil cihazınıza endirildi (PNG)!");
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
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
            aria-label="Seriya Uğur Kartı"
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                marginBottom: 14,
              }}
            >
              <div>
                <h2 style={{ fontSize: "1.18rem", fontWeight: 900 }}>
                  Seriya Uğur Kartı
                </h2>
                <p
                  style={{
                    fontSize: "0.88rem",
                    color: "var(--ink-secondary)",
                  }}
                >
                  Dostlarınla uğurunu paylaş və motivasiyanı qoru!
                </p>
              </div>
              <button
                type="button"
                id="close-streak-modal-btn"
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
                }}
              >
                <X size={18} />
              </button>
            </div>

            {previewUrl && (
              <div
                style={{
                  borderRadius: 16,
                  overflow: "hidden",
                  border: "1.5px solid var(--border-card)",
                  marginBottom: 16,
                }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={previewUrl}
                  alt="Bülbül Seriya Kartı"
                  style={{ width: "100%", height: "auto", display: "block" }}
                />
              </div>
            )}

            {statusNote && (
              <div
                style={{
                  padding: "10px 14px",
                  borderRadius: 12,
                  backgroundColor: "var(--brand-100)",
                  color: "var(--brand-600)",
                  fontWeight: 800,
                  fontSize: "0.9rem",
                  marginBottom: 12,
                  textAlign: "center",
                }}
              >
                ✓ {statusNote}
              </div>
            )}

            <div style={{ display: "flex", gap: 10 }}>
              <button
                type="button"
                id="share-streak-card-btn"
                className="btn btn-primary"
                onClick={handleShare}
              >
                <Share2 size={18} />
                Paylaş / Endir (PNG)
              </button>
              {previewUrl && (
                <a
                  href={previewUrl}
                  download={`bulbul-seriya-${stats.streakDays}-gun.png`}
                  className="btn btn-secondary"
                  style={{ width: "auto", paddingInline: 16 }}
                  aria-label="PNG kimi endir"
                >
                  <Download size={18} />
                </a>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
