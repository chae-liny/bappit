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
  metadataBase: new URL("https://bappit.vercel.app"),
  title: "밥핏 — 저장한 레시피, 내게 딱 맞게.",
  description: "SNS 레시피 캡처를 올리면 카드로 정리하고, 내 재료에 맞게 바꿔드려요.",
  openGraph: {
    title: "밥핏(bappit) | 캡처만 해둔 레시피, 내 재료에 딱 맞게",
    description: "없는 재료는 대체하거나 빼고, 내 재료에 맞는 레시피를 한 장으로 정리해 드려요.",
    url: "https://bappit.vercel.app/",
    siteName: "밥핏(bappit)",
    images: [
      {
        url: "/opengraph-image.png",
        width: 1200,
        height: 630,
        alt: "SNS 레시피를 내 재료에 맞게 변경하고 한 장의 레시피 카드로 정리한 예시",
      },
    ],
    locale: "ko_KR",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "밥핏(bappit) | 캡처만 해둔 레시피, 내 재료에 딱 맞게",
    description: "없는 재료는 대체하거나 빼고, 내 재료에 맞는 레시피를 한 장으로 정리해 드려요.",
    images: ["/opengraph-image.png"],
  },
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
      <body className={cn(
        "bg-bg-layer-default sm:bg-bg-neutral-solid min-h-dvh",
        // 데스크톱: 가로/세로 중앙 정렬, 24px 여백
        "sm:flex sm:items-center sm:justify-center sm:p-6",
      )}>
        <div data-phone-container className={cn(
          "relative w-full bg-bg-layer-default",
          // 모바일: 뷰포트 전체 높이
          "min-h-dvh",
          // 데스크톱: 393×852 폰 비율 컨테이너
          // height = min(852px, viewport_height - 48px)
          // width  = min(393px, height × 393/852) → 비율 유지, 최소 360px
          "sm:min-h-0",
          "sm:h-[min(852px,calc(100dvh-48px))]",
          "sm:w-[min(393px,calc((100dvh-48px)*393/852))]",
          "sm:min-w-[360px]",
          "sm:overflow-y-auto",
          "sm:rounded-2xl",
        )}>
          <MixpanelPageTracker />
          {children}
          <Toaster />
        </div>
      </body>
    </html>
  );
}
