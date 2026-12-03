"use client";

import { motion } from "framer-motion";

export type BulbulPose = "idle" | "encouraging" | "celebrating" | "grammar-tip";

interface BulbulMascotProps {
  pose?: BulbulPose;
  size?: number;
  label?: string;
}

/**
 * Expressive custom SVG Nightingale mascot (Bülbül) with 4 distinct poses:
 * - idle: Friendly perched nightingale with gentle bobbing & floating eighth note
 * - encouraging: Right wing lifted cheering you forward with wide sparkling eyes
 * - celebrating: Both wings raised high, joyful curved eyes, golden stars & notes
 * - grammar-tip: Scholarly round reading glasses & emerald leaf pointer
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
          ? { y: [0, -8, 0], rotate: [0, -3, 3, 0] }
          : { y: [0, -4, 0] }
      }
      transition={{
        duration: isCelebrating ? 1.1 : 2.6,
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
        {/* Soft warm halo */}
        <circle
          cx="100"
          cy="108"
          r="76"
          fill={isCelebrating ? "#FFF3CC" : isGrammar ? "#E6F6F8" : "#E8F6EE"}
        />

        {/* Ground shadow */}
        <ellipse cx="100" cy="180" rx="42" ry="8" fill="#D8D1C5" opacity="0.65" />

        {/* Tail feathers (Azerbaijani buta-inspired curve) */}
        <path
          d="M62 146 C40 156, 34 172, 48 176 C60 179, 72 165, 78 152 Z"
          fill="#7D3511"
        />

        {/* Left Wing */}
        {isCelebrating ? (
          <path
            d="M56 108 C22 80, 18 54, 42 52 C58 51, 66 78, 66 102 Z"
            fill="#B85D28"
          />
        ) : (
          <ellipse
            cx="52"
            cy="118"
            rx="20"
            ry="34"
            transform="rotate(-18 52 118)"
            fill="#B85D28"
          />
        )}

        {/* Right Wing */}
        {isCelebrating || isEncouraging ? (
          <path
            d="M144 108 C178 80, 182 54, 158 52 C142 51, 134 78, 134 102 Z"
            fill="#B85D28"
          />
        ) : isGrammar ? (
          <path
            d="M140 112 C168 96, 174 82, 160 76 C148 70, 136 88, 134 106 Z"
            fill="#B85D28"
          />
        ) : (
          <ellipse
            cx="148"
            cy="118"
            rx="20"
            ry="34"
            transform="rotate(18 148 118)"
            fill="#B85D28"
          />
        )}

        {/* Feet */}
        <path
          d="M84 166 L78 178 M84 166 L84 179 M84 166 L90 178"
          stroke="#E59500"
          strokeWidth="4.5"
          strokeLinecap="round"
        />
        <path
          d="M116 166 L110 178 M116 166 L116 179 M116 166 L122 178"
          stroke="#E59500"
          strokeWidth="4.5"
          strokeLinecap="round"
        />

        {/* Nightingale Main Body */}
        <ellipse cx="100" cy="114" rx="50" ry="54" fill="#9C4A1E" />

        {/* Warm Cream Belly with subtle feather scallops */}
        <ellipse cx="100" cy="128" rx="35" ry="35" fill="#FFF5E4" />
        <path
          d="M84 118 Q92 124 100 118 Q108 124 116 118"
          stroke="#E6D2B5"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <path
          d="M88 132 Q100 138 112 132"
          stroke="#E6D2B5"
          strokeWidth="2.5"
          strokeLinecap="round"
        />

        {/* Emerald Head Crest Tuft */}
        <path
          d="M100 40 C90 46, 91 60, 100 65 C109 60, 110 46, 100 40 Z"
          fill="#189952"
        />
        <path
          d="M108 46 C114 48, 117 57, 106 63"
          stroke="#189952"
          strokeWidth="5"
          strokeLinecap="round"
        />

        {/* Rosy Cheeks */}
        <ellipse cx="72" cy="105" rx="8" ry="5" fill="#F59E8B" opacity="0.65" />
        <ellipse cx="128" cy="105" rx="8" ry="5" fill="#F59E8B" opacity="0.65" />

        {/* Eyes */}
        {isCelebrating ? (
          <>
            <path
              d="M74 94 Q83 83 92 94"
              stroke="#1C2421"
              strokeWidth="4.5"
              strokeLinecap="round"
            />
            <path
              d="M108 94 Q117 83 126 94"
              stroke="#1C2421"
              strokeWidth="4.5"
              strokeLinecap="round"
            />
          </>
        ) : (
          <>
            <circle cx="82" cy="92" r="11" fill="#FFFFFF" />
            <circle cx="118" cy="92" r="11" fill="#FFFFFF" />
            <circle cx="84" cy="92" r="6.5" fill="#1C2421" />
            <circle cx="116" cy="92" r="6.5" fill="#1C2421" />
            <circle cx="86" cy="89.5" r="2.3" fill="#FFFFFF" />
            <circle cx="118" cy="89.5" r="2.3" fill="#FFFFFF" />
          </>
        )}

        {/* Scholar Glasses in grammar-tip pose */}
        {isGrammar && (
          <g stroke="#0E7C90" strokeWidth="3.2">
            <circle cx="82" cy="92" r="14" fill="rgba(255,255,255,0.18)" />
            <circle cx="118" cy="92" r="14" fill="rgba(255,255,255,0.18)" />
            <line x1="96" y1="92" x2="104" y2="92" />
          </g>
        )}

        {/* Golden Singing Beak */}
        {isCelebrating || isEncouraging ? (
          <>
            <path d="M90 101 L110 101 L100 117 Z" fill="#D97706" />
            <path d="M90 101 L110 101 L100 110 Z" fill="#FBBF24" />
          </>
        ) : (
          <path d="M91 101 L109 101 L100 113 Z" fill="#F59E0B" />
        )}

        {/* Pose Accessories: Musical Notes, Stars, or Leaf Quill */}
        {(pose === "idle" || isEncouraging) && (
          <g fill="#189952">
            <circle cx="156" cy="46" r="5.5" />
            <path
              d="M160 46 V26 L173 30 V37 L160 33"
              stroke="#189952"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
          </g>
        )}

        {isCelebrating && (
          <>
            <path
              d="M36 38 L40 47 L50 48 L42 54 L44 64 L36 59 L28 64 L30 54 L22 48 L32 47 Z"
              fill="#F59E0B"
            />
            <path
              d="M164 34 L167 42 L176 43 L169 48 L171 57 L164 52 L157 57 L159 48 L152 43 L161 42 Z"
              fill="#189952"
            />
            <circle cx="142" cy="26" r="4" fill="#0E7C90" />
            <circle cx="58" cy="26" r="4" fill="#D9383A" />
          </>
        )}

        {isGrammar && (
          <g>
            {/* Glowing tip lightbulb / emerald leaf badge */}
            <circle cx="164" cy="62" r="14" fill="#FFF3CC" stroke="#E59500" strokeWidth="2.5" />
            <path
              d="M164 54 V64 M164 69 V70"
              stroke="#B27400"
              strokeWidth="3.2"
              strokeLinecap="round"
            />
          </g>
        )}
      </svg>
    </motion.div>
  );
}
