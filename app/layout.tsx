import type { Metadata, Viewport } from "next";
import "./globals.css";
import localFont from "next/font/local";
import { cn } from "@/lib/utils";
import { Toaster } from "@/components/ui/sonner";
import { MixpanelPageTracker } from "@/components/MixpanelPageTracker";

const pretendard = localFont({
  src: "./fonts/PretendardVariable.woff2",
  variable: "--font-sans",
  weight: "100 900",
  display: "swap",
  preload: true,
});

export const metadata: Metadata = {
  title: "밥핏 — 저장한 레시피, 내게 딱 맞게.",
  description: "SNS 레시피 캡처를 올리면 카드로 정리하고, 내 재료에 맞게 바꿔드려요.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko" className={cn("font-sans", pretendard.variable)}>
      <body className="bg-bg-layer-basement min-h-dvh">
        <div className="w-full sm:max-w-content-max mx-auto bg-bg-layer-default min-h-dvh sm:min-h-[calc(100dvh/1.221)] relative zoom-desktop">
          <MixpanelPageTracker />
          {children}
          <Toaster />
        </div>
      </body>
    </html>
  );
}
