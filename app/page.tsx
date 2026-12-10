"use client";

import { useRef } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Plus, FileText, Info } from "lucide-react";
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
          <Image src="/bappit.svg" alt="bappit" width={100} height={24} className="mb-4" priority />
          <h1 className="type-heading-1 text-foreground">
            저장한 레시피, 내게 딱 맞게.
          </h1>
          <p className="mt-2 text-muted-foreground type-body-2">
            SNS 레시피를 한 장으로 정리하고, 없는 재료는 바꿔보세요.
          </p>
        </div>

        {/* How it works */}
        <div className="mb-12 flex items-start justify-between gap-1">
          {[
            { emoji: "📷", step: "올리고", desc: "SNS 레시피 캡처" },
            { emoji: "🍳", step: "확인하고", desc: "필요한 재료와 대체 방법" },
            { emoji: "📄", step: "저장하고", desc: "깔끔한 레시피 한 장" },
          ].map(({ emoji, step, desc }, i) => (
            <div key={step} className="flex items-start gap-1 flex-1">
              <div className="flex-1 flex flex-col items-center gap-1.5">
                <span className="text-2xl leading-none">{emoji}</span>
                <p className="type-label text-foreground">{step}</p>
                <p className="type-caption text-muted-foreground text-center">{desc}</p>
              </div>
              {i < 2 && (
                <span className="type-caption text-muted-foreground mt-3 shrink-0">→</span>
              )}
            </div>
          ))}
        </div>

        {/* Upload area – primary CTA */}
        <button
          onClick={() => inputRef.current?.click()}
          className={cn(
            "w-full border-2 border-dashed rounded-xl py-14 flex flex-col items-center gap-3 transition-colors",
            "border-border hover:border-primary/40 hover:bg-muted/50 active:bg-muted"
          )}
        >
          <div className="w-12 h-12 rounded-lg bg-primary flex items-center justify-center">
            <Plus className="w-6 h-6 text-primary-foreground" />
          </div>
          <div className="text-center">
            <p className="type-heading-3">사진을 올려주세요</p>
            <p className="type-caption text-muted-foreground mt-1">
              JPEG · PNG · WebP · 최대 5MB · 최대 3장
            </p>
          </div>
        </button>

        {/* Guide */}
        <div className="mt-4 flex items-start gap-2 p-3.5 rounded-lg bg-secondary">
          <Info className="w-4 h-4 text-muted-foreground mt-0.5 shrink-0" />
          <p className="type-caption text-muted-foreground">
            재료와 조리 순서가 모두 보이는 캡처를 올려주세요.<br />여러 요리가 섞인 캡처는 인식이 어려울 수 있어요.
          </p>
        </div>

        {/* Text input – secondary CTA */}
        <button
          onClick={() => router.push("/text-input")}
          className="mt-2 w-full flex items-center justify-center gap-1.5 py-3 type-label text-muted-foreground hover:text-foreground transition-colors"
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
