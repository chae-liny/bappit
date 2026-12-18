"use client";

import { useRef } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Plus, FileText, Info, ChevronRight } from "lucide-react";
import { setPendingUpload } from "@/lib/pending-upload";
import { trackEvent } from "@/lib/analytics";
import { cn } from "@/lib/utils";

const MAX_FILES = 3;
const MAX_FILE_SIZE = 5 * 1024 * 1024;

export default function UploadPage() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const rawFiles = Array.from(e.target.files ?? []);
    e.target.value = ""; // allow re-selecting same file
    if (!rawFiles.length) return;

    const files = rawFiles.slice(0, MAX_FILES);

    trackEvent("Upload File Selected", { image_count: files.length });

    for (const f of files) {
      if (!f.type.startsWith("image/")) {
        trackEvent("Upload Failed", {
          error_code: "invalid_type",
          error_stage: "validation",
          image_count: files.length,
        });
        return;
      }
      if (f.size > MAX_FILE_SIZE) {
        trackEvent("Upload Failed", {
          error_code: "file_too_large",
          error_stage: "validation",
          image_count: files.length,
        });
        return;
      }
    }

    const recipeId = crypto.randomUUID();
    const previewUrls = files.map((f) => URL.createObjectURL(f));

    setPendingUpload({ recipeId, inputType: "image", files, previewUrls });

    trackEvent("Recipe Submitted", {
      input_type: "image",
      image_count: files.length,
      recipe_id: recipeId,
    });

    router.push(`/analyzing/${recipeId}`);
  }

  return (
    <div className="min-h-dvh flex flex-col">
      <div className="sm:max-w-content-max mx-auto w-full px-page-x pt-[calc(1.25rem+env(safe-area-inset-top))] pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
        {/* Hero */}
        <div className="mb-7">
          <Image src="/bappit.svg" alt="bappit" width={73} height={20} className="mb-4" priority />
          <h1 className="type-title-1 text-fg-neutral">
            저장한 레시피, 내게 딱 맞게.
          </h1>
          <p className="mt-1 type-body-1 text-fg-neutral-muted">
            SNS 레시피를 올리고, 내 재료에 맞게 바꿔보세요.
          </p>
        </div>



        {/* Before / After */}
        <div className="mb-3 flex items-start gap-0">
          <div className="flex-1 min-w-0">
            <p className="type-caption text-fg-neutral-subtle text-center mb-1">캡처한 레시피</p>
            <div className="relative h-[137px] rounded-lg overflow-hidden bg-bg-neutral-muted">
              <Image src="/image/before.png" alt="Before 레시피" fill className="object-contain" />
            </div>
          </div>
          <div className="shrink-0 flex flex-col">
            <div aria-hidden className="h-[1.125rem] mb-1" />
            <div className="h-[137px] flex items-center">
              <ChevronRight className="w-3 h-3 text-fg-neutral-subtle" />
            </div>
          </div>
          <div className="flex-1 min-w-0">
            <p className="type-caption text-fg-neutral-subtle text-center mb-1">내 재료로 정리</p>
            <div className="relative h-[137px] rounded-lg overflow-hidden bg-bg-neutral-muted">
              <Image src="/image/after.png" alt="After 레시피" fill className="object-contain" />
            </div>
          </div>
        </div>

        {/* Substitution example */}
        <div className="mb-8 rounded-lg p-3 bg-bg-layer-basement">
          <p className="type-caption text-fg-neutral-muted mb-0.5">없는 재료는 이렇게 바꿔요</p>
          <p className="type-caption-strong text-fg-neutral">
            굴소스 <span className="text-fg-neutral-subtle font-normal">→</span> 진간장 + 멸치액젓 + 설탕
          </p>
        </div>

        {/* Upload area – primary CTA */}
        <button
          onClick={() => { trackEvent("Upload Picker Opened", {}); inputRef.current?.click(); }}
          className={cn(
            "w-full border-2 border-dashed rounded-xl py-9 flex flex-col items-center gap-3 transition-colors",
            "bg-bg-brand-weak/50 border-stroke-brand-solid/40 hover:bg-bg-brand-weak hover:border-fg-neutral/25 active:bg-bg-brand-weak"
          )}
        >
          <div className="w-11 h-11 rounded-md bg-bg-brand-solid flex items-center justify-center">
            <Plus className="w-6 h-6 text-fg-on-brand-solid" />
          </div>
          <div className="text-center">
            <p className="type-heading-3">사진을 올려주세요</p>
            <p className="type-caption text-fg-neutral-subtle mt-1">
              JPEG · PNG · WebP · 최대 5MB · 최대 3장
            </p>
          </div>
        </button>

        {/* Guide */}
        <div className="mt-3 flex items-start gap-2 p-3.5 rounded-lg bg-bg-neutral-muted">
          <Info className="w-4 h-4 text-fg-neutral-muted mt-0.5 shrink-0" />
          <p className="type-caption text-fg-neutral-muted">
            재료와 조리 순서가 모두 보이는 캡처를 올려주세요.<br />여러 요리가 섞인 캡처는 인식이 어려울 수 있어요.
          </p>
        </div>

        {/* Text input – secondary CTA */}
        <button
          onClick={() => router.push("/text-input")}
          className="mt-2 w-full flex items-center justify-center gap-1.5 py-2 type-label text-fg-neutral-muted hover:text-fg-neutral transition-colors"
        >
          <FileText className="w-4 h-4" />
          텍스트로 입력하기
        </button>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        className="hidden"
        onChange={handleFileChange}
      />
    </div>
  );
}
