import { isNativeApp, sharePngDataUrlNative } from "./native";

export interface StreakCardStats {
  streakDays: number;
  totalXp: number;
  completedLessonsCount: number;
  levelBadge?: string;
}

/**
 * Renders a crisp 1080x1080 shareable Bülbül Streak Milestone card onto an HTML5 Canvas
 * featuring Caspian Sapphire, Absheron Saffron, 8-pointed star geometry, and the Bülbül songbird.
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

  // Warm Baku Limestone backdrop
  ctx.fillStyle = "#FAF7F2";
  ctx.fillRect(0, 0, 1080, 1080);

  // Outer Caspian Sapphire architectural frame
  ctx.strokeStyle = "#0B6E8C";
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.roundRect(44, 44, 992, 992, 42);
  ctx.stroke();

  // Inner subtle Pomegranate accent border
  ctx.strokeStyle = "#E5DDD0";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(68, 68, 944, 944, 32);
  ctx.stroke();

  // 8-Pointed Azerbaijani Star Geometric Medallion behind Bülbül
  ctx.save();
  ctx.translate(540, 345);
  ctx.fillStyle = "#DFF1F7";
  ctx.fillRect(-135, -135, 270, 270);
  ctx.rotate(Math.PI / 4);
  ctx.fillRect(-135, -135, 270, 270);
  ctx.restore();

  ctx.fillStyle = "#FFF9EB";
  ctx.beginPath();
  ctx.arc(540, 345, 138, 0, Math.PI * 2);
  ctx.fill();

  // Top brand header
  ctx.fillStyle = "#0B6E8C";
  ctx.font = "900 50px Nunito, system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("BÜLBÜL • İNGİLİS DİLİ", 540, 145);

  // Draw Slender Songbird Bülbül Emblem
  ctx.save();
  ctx.translate(540, 340);

  // Long rufous tail
  ctx.fillStyle = "#7C3414";
  ctx.beginPath();
  ctx.moveTo(-42, 48);
  ctx.lineTo(-108, 98);
  ctx.lineTo(-82, 106);
  ctx.lineTo(-24, 58);
  ctx.closePath();
  ctx.fill();

  // Slender upright songbird body
  ctx.fillStyle = "#A64E24";
  ctx.beginPath();
  ctx.ellipse(6, 5, 58, 78, 0, 0, Math.PI * 2);
  ctx.fill();

  // Cinnamon crest
  ctx.fillStyle = "#8A3B16";
  ctx.beginPath();
  ctx.moveTo(-8, -70);
  ctx.lineTo(0, -98);
  ctx.lineTo(14, -78);
  ctx.lineTo(26, -94);
  ctx.lineTo(20, -68);
  ctx.closePath();
  ctx.fill();

  // Warm cream breast
  ctx.fillStyle = "#FFF7EB";
  ctx.beginPath();
  ctx.ellipse(16, 24, 38, 44, 0, 0, Math.PI * 2);
  ctx.fill();

  // Pomegranate neckerchief
  ctx.fillStyle = "#B8332A";
  ctx.beginPath();
  ctx.moveTo(-36, -12);
  ctx.lineTo(48, -12);
  ctx.lineTo(40, 6);
  ctx.lineTo(-28, 6);
  ctx.closePath();
  ctx.fill();

  // Eyes
  ctx.fillStyle = "#1A262B";
  ctx.beginPath();
  ctx.arc(-10, -40, 9.5, 0, Math.PI * 2);
  ctx.arc(28, -40, 9.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#FFFFFF";
  ctx.beginPath();
  ctx.arc(-6, -44, 3.5, 0, Math.PI * 2);
  ctx.arc(32, -44, 3.5, 0, Math.PI * 2);
  ctx.fill();

  // Slender songbird beak
  ctx.fillStyle = "#E08E00";
  ctx.beginPath();
  ctx.moveTo(6, -30);
  ctx.lineTo(38, -24);
  ctx.lineTo(10, -16);
  ctx.closePath();
  ctx.fill();

  ctx.restore();

  // Big Streak Number Banner (Saffron / Ochre)
  ctx.fillStyle = "#C97A00";
  ctx.beginPath();
  ctx.roundRect(250, 520, 580, 156, 32);
  ctx.fill();

  ctx.fillStyle = "#FFFFFF";
  ctx.font = "900 90px Nunito, system-ui, sans-serif";
  ctx.fillText(`🔥 ${stats.streakDays} GÜN`, 540, 628);

  // Subtitle
  ctx.fillStyle = "#192A32";
  ctx.font = "800 46px Nunito, system-ui, sans-serif";
  ctx.fillText("Ardıcıl Öyrənmə Seriyası!", 540, 738);

  // Stats pills row (3 pills when levelBadge is provided, 2 otherwise)
  ctx.fillStyle = "#FFFFFF";
  ctx.strokeStyle = "#DFD7C8";
  ctx.lineWidth = 4;

  if (stats.levelBadge) {
    ctx.beginPath();
    ctx.roundRect(100, 792, 272, 114, 24);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.roundRect(394, 792, 292, 114, 24);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.roundRect(708, 792, 272, 114, 24);
    ctx.fill();
    ctx.stroke();

    ctx.font = "800 35px Nunito, system-ui, sans-serif";
    ctx.fillStyle = "#0B6E8C";
    ctx.fillText(`⚡ ${stats.totalXp} XP`, 236, 862);

    ctx.fillStyle = "#074D63";
    ctx.fillText(`🎓 ${stats.levelBadge}`, 540, 862);

    ctx.fillStyle = "#B8332A";
    ctx.fillText(`📚 ${stats.completedLessonsCount} Dərs`, 844, 862);
  } else {
    ctx.beginPath();
    ctx.roundRect(140, 800, 370, 114, 24);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.roundRect(570, 800, 370, 114, 24);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#0B6E8C";
    ctx.font = "800 42px Nunito, system-ui, sans-serif";
    ctx.fillText(`⚡ ${stats.totalXp} XP`, 325, 872);

    ctx.fillStyle = "#B8332A";
    ctx.fillText(`📚 ${stats.completedLessonsCount} Dərs`, 755, 872);
  }

  // Tagline footer
  ctx.fillStyle = "#536770";
  ctx.font = "700 32px Nunito, system-ui, sans-serif";
  ctx.fillText("İngiliscə bülbül kimi danış!", 540, 978);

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
  const fileName = `bulbul-seriya-${stats.streakDays}-gun.png`;
  const title = "Bülbül — İngilis Dili";
  const levelSuffix = stats.levelBadge ? `, Səviyyə: ${stats.levelBadge}` : "";
  const text = `Bülbül ilə ardıcıl ${stats.streakDays} gündür İngilis dili öyrənirəm! (${stats.totalXp} XP${levelSuffix})`;

  if (isNativeApp() && dataUrl) {
    const sharedNatively = await sharePngDataUrlNative({
      dataUrl,
      fileName,
      title,
      text,
    });
    if (sharedNatively) {
      return "shared";
    }
  }

  if (
    blob &&
    typeof navigator !== "undefined" &&
    typeof navigator.share === "function"
  ) {
    const file = new File([blob], fileName, {
      type: "image/png",
    });
    const shareData: ShareData = {
      title,
      text,
      files: [file],
    };

    try {
      if (!navigator.canShare || navigator.canShare({ files: [file] })) {
        await navigator.share(shareData);
        return "shared";
      }
    } catch {
      // Fall back to PNG download
    }
  }

  const link = document.createElement("a");
  link.href = dataUrl;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  return "downloaded";
}
