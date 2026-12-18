"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { setPendingUpload } from "@/lib/pending-upload";
import { trackEvent } from "@/lib/analytics";
import { Button } from "@/components/ui/button";

const PLACEHOLDER = `예) 재료: 두부 반모, 대파 1대, 고추장 2큰술...

조리 방법:
1. 두부를 먹기 좋은 크기로 썰어주세요.
2. 팬에 기름을 두르고...`;

export default function TextInputPage() {
  const router = useRouter();
  const [text, setText] = useState("");

  function handleSubmit() {
    const trimmed = text.trim();
    if (!trimmed) return;

    const recipeId = crypto.randomUUID();
    setPendingUpload({ recipeId, inputType: "text", text: trimmed });

    trackEvent("Recipe Submitted", { input_type: "text", recipe_id: recipeId });
    router.push(`/analyzing/${recipeId}`);
  }

  return (
    <div className="min-h-dvh flex flex-col bg-bg-layer-default">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-bg-layer-default/95 backdrop-blur-sm px-6 py-4 pt-[calc(1rem+env(safe-area-inset-top))] flex items-center gap-3">
        <button
          onClick={() => router.back()}
          className="text-fg-neutral-muted hover:text-fg-neutral transition-colors"
          aria-label="뒤로 가기"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <h1 className="type-heading-3">텍스트로 입력하기</h1>
      </div>

      <div className="flex-1 sm:max-w-content-max mx-auto w-full px-page-x pt-5 pb-32 flex flex-col">
        <p className="type-heading-1 text--text mt-0 mb-4">
          재료와 조리 순서를 복사해<br>
          </br>붙여넣거나 직접 입력해 주세요.
        </p>

        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={PLACEHOLDER}
          className="flex-1 min-h-[280px] w-full rounded-lg bg-bg-neutral-muted border-2 border-stroke-neutral-weak px-4 py-3.5 type-body-1 text-fg-neutral placeholder:text-fg-neutral-subtle resize-none outline-none focus:border-stroke-focus-ring"
          autoFocus
        />

        <p className="mt-2 type-caption text-fg-neutral-subtle">
          {text.length}자
        </p>
      </div>

      {/* Sticky CTA */}
      <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full sm:max-w-content-max zoom-desktop bg-bg-layer-default/95 backdrop-blur-sm shadow-bottom p-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))]">
        <div>
          <Button
            variant="brand"
            size="lg"
            className="w-full font-semibold"
            onClick={handleSubmit}
            disabled={!text.trim()}
          >
            레시피 불러오기
          </Button>
        </div>
      </div>
    </div>
  );
}
