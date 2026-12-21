"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Plus, Info, ChevronRight } from "lucide-react";
import { setPendingUpload } from "@/lib/pending-upload";
import { SAMPLE_RECIPE_ID } from "@/lib/demo-recipes";
import { trackEvent } from "@/lib/analytics";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { FeedbackSheet } from "@/components/FeedbackSheet";

const MAX_FILES = 3;
const MAX_FILE_SIZE = 5 * 1024 * 1024;

export default function UploadPage() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [isStartingSample, setIsStartingSample] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);

  function handleSampleStart() {
    if (isStartingSample) return;
    setIsStartingSample(true);
    const recipeId = crypto.randomUUID();
    const journeyId = crypto.randomUUID();
    const sampleImagePath = "/image/원팬 나폴리탄.png";
    setPendingUpload({
      recipeId,
      journeyId,
      inputType: "sample",
      previewUrls: [sampleImagePath],
      sampleImagePath,
    });
    trackEvent("Sample Recipe Started", {
      input_type: "sample",
      sample_recipe_id: SAMPLE_RECIPE_ID,
      journey_id: journeyId,
    });
    router.push(`/analyzing/${recipeId}`);
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const rawFiles = Array.from(e.target.files ?? []);
    e.target.value = ""; // allow re-selecting same file
    if (!rawFiles.length) return;

    const files = rawFiles.slice(0, MAX_FILES);

    trackEvent("Upload File Selected", { image_count: files.length });

    for (const f of files) {
      const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];
      if (!ALLOWED_TYPES.includes(f.type)) {
        toast.error("JPEG, PNG, WebP 형식만 올릴 수 있어요.");
        trackEvent("Upload Failed", {
          error_code: "invalid_type",
          error_stage: "validation",
          image_count: files.length,
        });
        return;
      }
      if (f.size > MAX_FILE_SIZE) {
        toast.error("이미지는 한 장당 5MB 이하로 올려주세요.");
        trackEvent("Upload Failed", {
          error_code: "file_too_large",
          error_stage: "validation",
          image_count: files.length,
        });
        return;
      }
    }

    const recipeId = crypto.randomUUID();
    const journeyId = crypto.randomUUID();
    const previewUrls = files.map((f) => URL.createObjectURL(f));

    setPendingUpload({ recipeId, journeyId, inputType: "image", files, previewUrls });

    trackEvent("Recipe Submitted", {
      input_type: "image",
      image_count: files.length,
      recipe_id: recipeId,
      journey_id: journeyId,
    });

    router.push(`/analyzing/${recipeId}`);
  }

  return (
    <div className="min-h-dvh sm:min-h-full flex flex-col">
      <div className="sm:max-w-content-max mx-auto w-full px-page-x flex-1 flex flex-col pt-[calc(1.25rem+env(safe-area-inset-top))] pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
        {/* Hero */}
        <div className={cn(
          "mb-7 [@media(min-height:900px)]:mb-9",
          "[@media(max-width:639px)_and_(max-height:750px)]:mb-2",
        )}>
          <div className={cn(
            "flex items-center justify-between mb-7 [@media(min-height:900px)]:mb-8",
            "[@media(max-width:639px)_and_(max-height:750px)]:mb-3",
          )}>
            <Image src="/bappit.svg" alt="bappit" width={73} height={20} priority />
            <Button
              variant="ghost"
              size="sm"
              className="text-fg-neutral-tertiary px-2 -mr-2"
              onClick={() => setFeedbackOpen(true)}
            >
              의견 남기기
            </Button>
          </div>
          <h1 className="type-title-1 text-fg-neutral-primary">
            캡처만 해둔 레시피, 내 재료에 맞게!
          </h1>
          <p className="mt-1 type-body-1 text-fg-neutral-secondary">
            없는 재료는 대체하고, 한눈에 볼 수 있게 정리해요.
          </p>
        </div>

        {/* A: Before / After */}
        <div className={cn(
          "mb-3 [@media(min-height:900px)]:mb-4",
          "[@media(max-width:639px)_and_(max-height:750px)]:mb-2",
          "flex items-start gap-0",
        )}>
          <div className="flex-1 min-w-0">
            <p className="type-caption text-fg-neutral-tertiary text-center mb-1">캡처한 레시피</p>
            <div className={cn(
              "relative rounded-lg overflow-hidden bg-bg-neutral-muted",
              "h-[155px] sm:h-[130px]",
              "max-sm:[@media(min-height:900px)]:h-[200px]",
              "[@media(min-width:640px)_and_(min-height:900px)]:h-[175px]",
              "[@media(max-width:639px)_and_(max-height:750px)]:h-[105px]",
            )}>
              <Image src="/image/before.png" alt="Before 레시피" fill className="object-contain" />
            </div>
          </div>
          <div className="shrink-0 flex flex-col">
            <div aria-hidden className="h-[1.125rem] mb-1" />
            <div className={cn(
              "flex items-center",
              "h-[155px] sm:h-[130px]",
              "max-sm:[@media(min-height:900px)]:h-[200px]",
              "[@media(min-width:640px)_and_(min-height:900px)]:h-[175px]",
              "[@media(max-width:639px)_and_(max-height:750px)]:h-[105px]",
            )}>
              <ChevronRight className="w-4 h-4 text-fg-neutral-tertiary" />
            </div>
          </div>
          <div className="flex-1 min-w-0">
            <p className="type-caption text-fg-neutral-tertiary text-center mb-1">내 재료로 정리</p>
            <div className={cn(
              "relative rounded-lg overflow-hidden bg-bg-neutral-muted",
              "h-[155px] sm:h-[130px]",
              "max-sm:[@media(min-height:900px)]:h-[200px]",
              "[@media(min-width:640px)_and_(min-height:900px)]:h-[175px]",
              "[@media(max-width:639px)_and_(max-height:750px)]:h-[105px]",
            )}>
              <Image src="/image/after.png" alt="After 레시피" fill className="object-contain" />
            </div>
          </div>
        </div>

        {/* A: 재료 대체 예시 */}
        <div className={cn(
          "rounded-lg p-3 bg-bg-layer-basement",
          "[@media(max-width:639px)_and_(max-height:750px)]:py-2",
        )}>
          <p className="type-caption text-fg-neutral-secondary mb-0.5">없는 재료를 바꿔요</p>
          <p className="type-caption-strong text-fg-neutral-secondary">
            <span className="line-through text-fg-neutral-tertiary decoration-fg-neutral-disabled">굴소스</span> <span className="text-fg-neutral-tertiary font-normal">→</span> 진간장 + 멸치액젓 + 설탕
          </p>
        </div>

        {/* Spacer A-B: 1:1 균등, 최소 24px (짧은 화면 16px) */}
        <div className={cn(
          "flex-1 min-h-6",
          "[@media(max-width:639px)_and_(max-height:750px)]:min-h-4",
        )} aria-hidden />

        {/* B: Upload area – primary CTA */}
        <button
          onClick={() => { trackEvent("Upload Picker Opened", {}); inputRef.current?.click(); }}
          className={cn(
            "w-full border-2 border-dashed rounded-xl flex flex-col items-center gap-3 transition-colors",
            "py-10 [@media(min-height:900px)]:py-16",
            "[@media(max-width:639px)_and_(max-height:750px)]:py-4",
            "bg-bg-brand-weak/80 border-stroke-brand-weak hover:bg-bg-brand-weak active:bg-bg-brand-weak",
          )}
        >
          <div className="w-10 h-10 rounded-md bg-bg-brand-solid flex items-center justify-center">
            <Plus className="w-6 h-6 text-fg-on-brand-solid" />
          </div>
          <div className="text-center">
            <p className="type-heading-3">레시피 캡처 올리기</p>
            <p className="type-caption text-fg-neutral-tertiary mt-0.5">
              최대 3장 · 재료와 조리 순서가 보이도록 업로드
            </p>
          </div>
        </button>

        {/* B: Text input – secondary CTA */}
        <Button
          variant="outline"
          size="md"
          className={cn(
            "mt-3 w-full",
            "[@media(max-width:639px)_and_(max-height:750px)]:mt-2",
          )}
          onClick={() => router.push("/text-input")}
        >
          텍스트로 입력하기
        </Button>

        {/* Spacer B-C: 1:1 균등, 최소 24px (짧은 화면 16px) */}
        <div className={cn(
          "flex-1 min-h-6",
          "[@media(max-width:639px)_and_(max-height:750px)]:min-h-4",
        )} aria-hidden />

        {/* C: Sample CTA */}
        <div className="flex flex-col items-center gap-2 pb-2">
          <p className="type-caption text-fg-neutral-tertiary">지금 준비된 레시피가 없나요?</p>
          <button
            onClick={handleSampleStart}
            disabled={isStartingSample}
            className="flex items-center gap-1 type-label text-fg-neutral-primary hover:opacity-70 transition-opacity disabled:opacity-40"
          >
            샘플 레시피로 체험하기
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        className="hidden"
        onChange={handleFileChange}
      />

      <FeedbackSheet open={feedbackOpen} onOpenChange={setFeedbackOpen} />
    </div>
  );
}
