"use client";

import { motion } from "framer-motion";

export type BulbulPose = "idle" | "encouraging" | "celebrating" | "grammar-tip";

interface BulbulMascotProps {
  pose?: BulbulPose;
  size?: number;
  label?: string;
}

/**
 * Slender Caucasian Nightingale (Bülbül) mascot with Azerbaijani cultural details:
 * - Graceful songbird posture perched on a pomegranate twig
 * - Layered rufous-chestnut tail feathers & warm cinnamon crest (zero green owl tropes)
 * - Caspian Sapphire (#0B6E8C) neckerchief with golden geometric diamond pin
 */
export function BulbulMascot({
  pose = "idle",
  size = 128,
  label = "Bülbül maskotu",
}: BulbulMascotProps) {
  const isCelebrating = pose === "celebrating";
  const isEncouraging = pose === "encouraging";
  const isGrammar = pose === "grammar-tip";

  return (
    <motion.div
      style={{
        width: size,
        height: size,
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        flexShrink: 0,
      }}
      animate={
        isCelebrating
          ? { y: [0, -7, 0], rotate: [0, -2.5, 2.5, 0] }
          : { y: [0, -3.5, 0] }
      }
      transition={{
        duration: isCelebrating ? 1.15 : 2.8,
        repeat: Infinity,
        ease: "easeInOut",
      }}
      role="img"
      aria-label={label}
    >
      <svg
        viewBox="0 0 200 200"
        width="100%"
        height="100%"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Subtle geometric 8-pointed star / warm sunlit medallion backdrop */}
        <circle
          cx="102"
          cy="104"
          r="76"
          fill={isCelebrating ? "#FFF3D6" : isGrammar ? "#E4F3F8" : "#F3EFE6"}
        />
        <rect
          x="52"
          y="54"
          width="100"
          height="100"
          rx="12"
          transform="rotate(45 102 104)"
          stroke={isCelebrating ? "#E5A93B" : "#D6CFC1"}
          strokeWidth="1.5"
          opacity="0.55"
        />

        {/* Perched Pomegranate Twig & Ruby Bud */}
        <path
          d="M36 164 Q102 156 168 166"
          stroke="#6E472B"
          strokeWidth="6"
          strokeLinecap="round"
        />
        <ellipse
          cx="154"
          cy="158"
          rx="9"
          ry="5"
          transform="rotate(-22 154 158)"
          fill="#8C6239"
        />
        {/* Tiny Pomegranate accent on branch */}
        <circle cx="48" cy="157" r="7.5" fill="#B8332A" />
        <path d="M45 150 L48 147 L51 150" stroke="#B8332A" strokeWidth="2" />

        {/* Long Rufous-Chestnut Nightingale Tail Feathers */}
        <path
          d="M72 134 L26 168 C24 174, 34 179, 44 173 L82 144 Z"
          fill="#7C3414"
        />
        <path
          d="M76 138 L36 176 C38 182, 48 182, 56 174 L86 146 Z"
          fill="#9E471E"
        />

        {/* Slender Songbird Legs gripping the branch */}
        <path
          d="M92 146 L88 161 M114 146 L112 161"
          stroke="#C97A00"
          strokeWidth="3.8"
          strokeLinecap="round"
        />
        <path
          d="M84 161 H93 M108 161 H117"
          stroke="#C97A00"
          strokeWidth="3.8"
          strokeLinecap="round"
        />

        {/* Left Songbird Wing */}
        {isCelebrating ? (
          <path
            d="M72 102 C38 72, 30 46, 52 46 C68 46, 78 74, 80 98 Z"
            fill="#9E471E"
          />
        ) : (
          <path
            d="M68 96 C52 108, 52 132, 68 140 C76 132, 78 112, 76 96 Z"
            fill="#8A3B16"
          />
        )}

        {/* Slender Upright Songbird Body & Head */}
        <path
          d="M70 112 C70 76, 84 52, 105 52 C126 52, 138 76, 136 112 C135 138, 120 150, 102 150 C82 150, 70 136, 70 112 Z"
          fill="#A64E24"
        />

        {/* Warm Almond-Cream Songbird Throat & Breast */}
        <ellipse cx="106" cy="118" rx="24" ry="27" fill="#FFF7EB" />

        {/* Warm Cinnamon Nightingale Crest Feathers (No green!) */}
        <path
          d="M98 53 C92 38, 102 33, 108 46 C113 36, 121 40, 114 54 Z"
          fill="#8A3B16"
        />

        {/* Caspian Sapphire Neckerchief Scarf + Gold Geometric Pin */}
        <path
          d="M81 97 Q105 109 129 97 L124 108 Q105 118 85 108 Z"
          fill="#0B6E8C"
        />
        <path d="M114 106 L122 122 L110 119 Z" fill="#074D63" />
        <rect
          x="102"
          y="102"
          width="6"
          height="6"
          transform="rotate(45 105 105)"
          fill="#F59E0B"
        />

        {/* Right Wing (Expressive per pose) */}
        {isCelebrating || isEncouraging ? (
          <path
            d="M130 100 C162 72, 174 48, 154 46 C138 45, 130 74, 128 98 Z"
            fill="#8A3B16"
          />
        ) : isGrammar ? (
          <path
            d="M128 104 C156 92, 164 78, 152 72 C140 67, 130 84, 126 102 Z"
            fill="#8A3B16"
          />
        ) : (
          <path
            d="M126 96 C142 108, 140 132, 124 140 C118 130, 118 112, 126 96 Z"
            fill="#8A3B16"
          />
        )}

        {/* Expressive Songbird Brow & Separated Eyes */}
        <path
          d="M85 68 Q92 64 98 67 M112 67 Q118 64 125 68"
          stroke="#5C240C"
          strokeWidth="2.4"
          strokeLinecap="round"
        />

        {isCelebrating ? (
          <>
            <path
              d="M86 78 Q92 70 99 78"
              stroke="#1A262B"
              strokeWidth="3.8"
              strokeLinecap="round"
            />
            <path
              d="M112 78 Q118 70 125 78"
              stroke="#1A262B"
              strokeWidth="3.8"
              strokeLinecap="round"
            />
          </>
        ) : (
          <>
            <circle cx="92" cy="77" r="6.2" fill="#1A262B" />
            <circle cx="118" cy="77" r="6.2" fill="#1A262B" />
            <circle cx="94" cy="74.8" r="2.1" fill="#FFFFFF" />
            <circle cx="120" cy="74.8" r="2.1" fill="#FFFFFF" />
          </>
        )}

        {/* Warm Terracotta Cheek Glow */}
        <ellipse cx="83" cy="86" rx="5.5" ry="3.5" fill="#E07A5F" opacity="0.55" />
        <ellipse cx="126" cy="86" rx="5.5" ry="3.5" fill="#E07A5F" opacity="0.55" />

        {/* Scholar Spectacles in grammar-tip pose */}
        {isGrammar && (
          <g stroke="#0B6E8C" strokeWidth="2.8">
            <circle cx="92" cy="77" r="10.5" fill="rgba(255,255,255,0.18)" />
            <circle cx="118" cy="77" r="10.5" fill="rgba(255,255,255,0.18)" />
            <line x1="102.5" y1="77" x2="107.5" y2="77" />
          </g>
        )}

        {/* Slender Pointed Songbird Beak */}
        {isCelebrating || isEncouraging ? (
          <>
            <path d="M100 81 L115 84 L103 91 Z" fill="#E08E00" />
            <path d="M101 87 L112 88 L104 94 Z" fill="#B45309" />
          </>
        ) : (
          <path d="M100 82 L116 85 L102 90 Z" fill="#E08E00" />
        )}

        {/* Musical Song Notes & Stars */}
        {(pose === "idle" || isEncouraging) && (
          <g fill="#0B6E8C">
            <circle cx="154" cy="44" r="5" />
            <path
              d="M158 44 V25 L170 29 V35 L158 31"
              stroke="#0B6E8C"
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
          </g>
        )}

        {isCelebrating && (
          <>
            <path
              d="M40 36 L43 44 L52 45 L45 50 L47 59 L40 54 L33 59 L35 50 L28 45 L37 44 Z"
              fill="#C97A00"
            />
            <path
              d="M162 32 L165 40 L174 41 L167 46 L169 55 L162 50 L155 55 L157 46 L150 41 L159 40 Z"
              fill="#B8332A"
            />
            <circle cx="140" cy="24" r="4" fill="#0B6E8C" />
          </>
        )}

        {isGrammar && (
          <g>
            <circle
              cx="162"
              cy="60"
              r="13"
              fill="#FFF1D4"
              stroke="#C97A00"
              strokeWidth="2.4"
            />
            <path
              d="M162 53 V62 M162 66.5 V67.5"
              stroke="#945800"
              strokeWidth="3"
              strokeLinecap="round"
            />
          </g>
        )}
      </svg>
    </motion.div>
  );
}
