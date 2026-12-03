export interface StreakCardStats {
  streakDays: number;
  totalXp: number;
  completedLessonsCount: number;
}

/**
 * Renders a crisp 1080x1080 shareable Bülbül Streak Milestone card onto an HTML5 Canvas
 * and returns a PNG Blob + Data URL for Web Share API or direct download.
 */
export async function renderStreakShareCard(
  stats: StreakCardStats
): Promise<{ dataUrl: string; blob: Blob | null }> {
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1080;
  const ctx = canvas.getContext("2d");

  if (!ctx) {
    return { dataUrl: "", blob: null };
  }

  // Warm cream & emerald celebration backdrop
  ctx.fillStyle = "#FAF8F5";
  ctx.fillRect(0, 0, 1080, 1080);

  // Subtle decorative warm sun circles
  ctx.fillStyle = "#E8F6EE";
  ctx.beginPath();
  ctx.arc(540, 410, 340, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#FFF4D9";
  ctx.beginPath();
  ctx.arc(540, 410, 235, 0, Math.PI * 2);
  ctx.fill();

  // Outer card frame
  ctx.strokeStyle = "#189952";
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.roundRect(48, 48, 984, 984, 48);
  ctx.stroke();

  // Top brand header
  ctx.fillStyle = "#189952";
  ctx.font = "800 54px Nunito, system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("BÜLBÜL • İNGİLİS DİLİ", 540, 145);

  // Draw stylized Bülbül nightingale emblem in center-top
  ctx.save();
  ctx.translate(540, 335);

  // Wings spread in celebration
  ctx.fillStyle = "#B85D28";
  ctx.beginPath();
  ctx.ellipse(-95, -5, 65, 32, -0.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(95, -5, 65, 32, 0.45, 0, Math.PI * 2);
  ctx.fill();

  // Nightingale body
  ctx.fillStyle = "#9C4A1E";
  ctx.beginPath();
  ctx.ellipse(0, 10, 82, 76, 0, 0, Math.PI * 2);
  ctx.fill();

  // Warm cream belly
  ctx.fillStyle = "#FFF5E4";
  ctx.beginPath();
  ctx.ellipse(0, 28, 56, 48, 0, 0, Math.PI * 2);
  ctx.fill();

  // Eyes
  ctx.fillStyle = "#1F2937";
  ctx.beginPath();
  ctx.arc(-28, -14, 11, 0, Math.PI * 2);
  ctx.arc(28, -14, 11, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#FFFFFF";
  ctx.beginPath();
  ctx.arc(-24, -18, 4, 0, Math.PI * 2);
  ctx.arc(32, -18, 4, 0, Math.PI * 2);
  ctx.fill();

  // Golden beak
  ctx.fillStyle = "#F59E0B";
  ctx.beginPath();
  ctx.moveTo(-14, 2);
  ctx.lineTo(14, 2);
  ctx.lineTo(0, 22);
  ctx.closePath();
  ctx.fill();

  // Crown feather tuft
  ctx.fillStyle = "#189952";
  ctx.beginPath();
  ctx.ellipse(0, -72, 14, 26, 0.15, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();

  // Big Streak Number Pill
  ctx.fillStyle = "#E59500";
  ctx.beginPath();
  ctx.roundRect(270, 470, 540, 170, 40);
  ctx.fill();

  ctx.fillStyle = "#FFFFFF";
  ctx.font = "900 96px Nunito, system-ui, sans-serif";
  ctx.fillText(`🔥 ${stats.streakDays} GÜN`, 540, 585);

  // Subtitle
  ctx.fillStyle = "#1C2421";
  ctx.font = "800 50px Nunito, system-ui, sans-serif";
  ctx.fillText("Ardıcıl Öyrənmə Seriyası!", 540, 725);

  // Stats pills row
  ctx.fillStyle = "#FFFFFF";
  ctx.strokeStyle = "#E6E1D6";
  ctx.lineWidth = 5;

  ctx.beginPath();
  ctx.roundRect(140, 785, 370, 120, 28);
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.roundRect(570, 785, 370, 120, 28);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#189952";
  ctx.font = "800 42px Nunito, system-ui, sans-serif";
  ctx.fillText(`⚡ ${stats.totalXp} XP`, 325, 860);

  ctx.fillStyle = "#0E7C90";
  ctx.fillText(`📚 ${stats.completedLessonsCount} Dərs`, 755, 860);

  // Tagline footer
  ctx.fillStyle = "#5A6560";
  ctx.font = "700 32px Nunito, system-ui, sans-serif";
  ctx.fillText("İngiliscə bülbül kimi danış!", 540, 975);

  const dataUrl = canvas.toDataURL("image/png");
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob((b) => resolve(b), "image/png")
  );

  return { dataUrl, blob };
}

export async function shareOrDownloadStreakCard(
  stats: StreakCardStats
): Promise<"shared" | "downloaded"> {
  const { dataUrl, blob } = await renderStreakShareCard(stats);

  if (
    blob &&
    typeof navigator !== "undefined" &&
    typeof navigator.share === "function"
  ) {
    const file = new File([blob], `bulbul-seriya-${stats.streakDays}-gun.png`, {
      type: "image/png",
    });
    const shareData: ShareData = {
      title: "Bülbül — İngilis Dili",
      text: `Bülbül ilə ardıcıl ${stats.streakDays} gündür İngilis dili öyrənirəm! (${stats.totalXp} XP)`,
      files: [file],
    };

    try {
      if (!navigator.canShare || navigator.canShare({ files: [file] })) {
        await navigator.share(shareData);
        return "shared";
      }
    } catch {
      // User cancelled or file share unsupported — fall back to PNG download
    }
  }

  const link = document.createElement("a");
  link.href = dataUrl;
  link.download = `bulbul-seriya-${stats.streakDays}-gun.png`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  return "downloaded";
}
