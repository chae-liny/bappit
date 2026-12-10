import type { Metadata, Viewport } from "next";
import "./globals.css";
import localFont from "next/font/local";
import { cn } from "@/lib/utils";
import { Toaster } from "sonner";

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
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko" className={cn("font-sans", pretendard.variable)}>
      <body className="bg-muted-foreground min-h-dvh">
        <div className="max-w-content-max mx-auto bg-background min-h-dvh relative">
          {children}
          <Toaster
            position="bottom-center"
            toastOptions={{
              classNames: {
                toast: "font-sans text-sm",
              },
            }}
          />
        </div>
      </body>
    </html>
  );
}
