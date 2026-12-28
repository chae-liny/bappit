"use client";

import type { CSSProperties } from "react";
import { Toaster as Sonner } from "sonner";
import { Spinner } from "@/components/ui/spinner";

export function Toaster() {
  return (
    <Sonner
      position="bottom-center"
      icons={{ loading: <span className="flex size-5 items-center justify-center text-fg-neutral-primary"><Spinner className="size-5" /></span> }}
      toastOptions={{
        style: { "--normal-bg": "var(--bg-layer-floating)", "--border-radius": "var(--radius-full)", border: "none" } as CSSProperties,
        classNames: {
          toast: "font-sans text-sm shadow-floating [&[data-type=loading]_[data-icon]]:size-5",
          error: "[&_[data-icon]]:text-fg-critical-contrast",
        },
      }}
    />
  );
}
