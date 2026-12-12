"use client";

import { useRef } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Plus, FileText, Info, ArrowRight } from "lucide-react";
import { setPendingUpload } from "@/lib/pending-upload";
import { trackEvent } from "@/lib/amplitude";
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

    for (const f of files) {
      if (!f.type.startsWith("image/") || f.size > MAX_FILE_SIZE) return;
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
      <div className="flex-1 max-w-content-max mx-auto w-full px-page-x pt-12 pb-10">
        {/* Hero */}
        <div className="mb-12">
          <Image src="/bappit.svg" alt="bappit" width={100} height={24} className="mb-5" priority />
          <h1 className="type-heading-1 text-primary-text">
            저장한 레시피, 내게 딱 맞게.
          </h1>
          <p className="mt-2 type-body-1 text-secondary-text">
            SNS 레시피를 올리고, 내 재료에 맞게 바꿔보세요.
          </p>
        </div>



        {/* Before / After */}
        <div className="mb-14 flex items-start gap-2">
          <div className="flex-1 min-w-0">
            <p className="type-caption text-secondary-text text-center mb-1.5">캡처한 레시피</p>
            <div className="relative h-40 rounded-lg overflow-hidden bg-muted">
              <Image src="/image/before.jpg" alt="Before 레시피" fill className="object-contain" />
            </div>
          </div>
          <div className="shrink-0 flex flex-col">
            <div aria-hidden className="h-[1.125rem] mb-1.5" />
            <div className="h-40 flex items-center">
              <ArrowRight className="w-4 h-4 text-secondary-text" />
            </div>
          </div>
          <div className="flex-1 min-w-0">
            <p className="type-caption text-secondary-text text-center mb-1.5">한 장으로 정리</p>
            <div className="relative h-40 rounded-lg overflow-hidden bg-muted">
              <Image src="/image/after.jpg" alt="After 레시피" fill className="object-contain" />
            </div>
          </div>
        </div>

        {/* Upload area – primary CTA */}
        <button
          onClick={() => inputRef.current?.click()}
          className={cn(
            "w-full border-2 border-dashed rounded-xl py-14 flex flex-col items-center gap-3 transition-colors",
            "border-subtle-foreground hover:border-primary hover:bg-muted/50 active:bg-muted"
          )}
        >
          <div className="w-12 h-12 rounded-lg bg-primary flex items-center justify-center">
            <Plus className="w-6 h-6 text-primary-foreground" />
          </div>
          <div className="text-center">
            <p className="type-heading-3">사진을 올려주세요</p>
            <p className="type-caption text-secondary-text mt-1">
              JPEG · PNG · WebP · 최대 5MB · 최대 3장
            </p>
          </div>
        </button>

        {/* Guide */}
        <div className="mt-3 flex items-start gap-2 p-3.5 rounded-lg bg-secondary">
          <Info className="w-4 h-4 text-secondary-text mt-0.5 shrink-0" />
          <p className="type-caption text-secondary-text">
            재료와 조리 순서가 모두 보이는 캡처를 올려주세요.<br />여러 요리가 섞인 캡처는 인식이 어려울 수 있어요.
          </p>
        </div>

        {/* Text input – secondary CTA */}
        <button
          onClick={() => router.push("/text-input")}
          className="mt-2 w-full flex items-center justify-center gap-1.5 py-3 type-label text-secondary-text hover:text-foreground transition-colors"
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
