const rawBase = process.env.NEXT_PUBLIC_BASE_PATH?.trim() || "";

export const BASE_PATH =
  rawBase && rawBase !== "/" ? rawBase.replace(/\/+$/, "") : "";

/**
 * Prefixes static asset URLs (audio MP3s, manifest icons, share images) with NEXT_PUBLIC_BASE_PATH.
 * Note: Do NOT wrap Next.js <Link href="..."> or router.push(...) with this, as Next.js
 * automatically prepends basePath from next.config.ts.
 */
export function withBasePath(assetPath: string): string {
  if (!assetPath) return BASE_PATH || "/";
  if (/^https?:\/\//i.test(assetPath)) return assetPath;
  const clean = assetPath.startsWith("/") ? assetPath : `/${assetPath}`;
  return `${BASE_PATH}${clean}`;
}
