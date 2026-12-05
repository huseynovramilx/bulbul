import type { Metadata, Viewport } from "next";
import { Nunito } from "next/font/google";
import { withBasePath } from "@/lib/basePath";
import { NativeBridge } from "@/components/NativeBridge";
import "./globals.css";

const nunito = Nunito({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "600", "700", "800", "900"],
  variable: "--font-nunito",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Bülbül — İngilis Dili",
  description:
    "İngiliscə bülbül kimi danış! Öz ana dilində, gündə cəmi 5 dəqiqəyə öyrən.",
  applicationName: "Bülbül",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Bülbül",
  },
  icons: {
    icon: [
      { url: withBasePath("/icon.svg"), type: "image/svg+xml" },
      { url: withBasePath("/icon-192.png"), sizes: "192x192", type: "image/png" },
    ],
    apple: withBasePath("/icon-192.png"),
  },
};

export const viewport: Viewport = {
  themeColor: "#0B6E8C",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="az" className={nunito.variable}>
      <body>
        <div className="app-outer">
          <div className="app-shell">
            <NativeBridge />
            {children}
          </div>
        </div>
      </body>
    </html>
  );
}
