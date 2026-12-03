import type { Metadata, Viewport } from "next";
import { Nunito } from "next/font/google";
import { withBasePath } from "@/lib/basePath";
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
    icon: withBasePath("/icon.svg"),
    apple: withBasePath("/icon.svg"),
  },
};

export const viewport: Viewport = {
  themeColor: "#189952",
  width: "device-width",
  initialScale: 1,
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
          <div className="app-shell">{children}</div>
        </div>
      </body>
    </html>
  );
}
