"use client";

import { useRef, useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { ImagePlus, ChevronRight, ArrowRight } from "lucide-react";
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
  const [dragActive, setDragActive] = useState(false);
  const dragCounterRef = useRef(0);

  // 드롭 영역 외부에서 파일을 놓을 때 브라우저가 파일을 직접 여는 현상 방지
  useEffect(() => {
    const prevent = (e: DragEvent) => { e.preventDefault(); };
    document.addEventListener("dragover", prevent);
    document.addEventListener("drop", prevent);
    return () => {
      document.removeEventListener("dragover", prevent);
      document.removeEventListener("drop", prevent);
    };
  }, []);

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

  function processFiles(rawFiles: File[]) {
    const files = rawFiles.slice(0, MAX_FILES);

    trackEvent("Upload File Selected", { image_count: files.length });

    const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];
    for (const f of files) {
      if (!ALLOWED_TYPES.includes(f.type)) {
        toast.error("JPEG, PNG, WebP 형식만 올릴 수 있어요.");
        trackEvent("Upload Failed", { error_code: "invalid_type", error_stage: "validation", image_count: files.length });
        return;
      }
      if (f.size > MAX_FILE_SIZE) {
        toast.error("이미지는 한 장당 5MB 이하로 올려주세요.");
        trackEvent("Upload Failed", { error_code: "file_too_large", error_stage: "validation", image_count: files.length });
        return;
      }
    }

    const recipeId = crypto.randomUUID();
    const journeyId = crypto.randomUUID();
    const previewUrls = files.map((f) => URL.createObjectURL(f));

    setPendingUpload({ recipeId, journeyId, inputType: "image", files, previewUrls });
    trackEvent("Recipe Submitted", { input_type: "image", image_count: files.length, recipe_id: recipeId, journey_id: journeyId });
    router.push(`/analyzing/${recipeId}`);
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const rawFiles = Array.from(e.target.files ?? []);
    e.target.value = ""; // allow re-selecting same file
    if (!rawFiles.length) return;
    processFiles(rawFiles);
  }

  function handleDragEnter(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault();
    dragCounterRef.current++;
    setDragActive(true);
  }

  function handleDragLeave(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault();
    dragCounterRef.current--;
    if (dragCounterRef.current === 0) setDragActive(false);
  }

  function handleDragOver(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault();
  }

  function handleDrop(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault();
    dragCounterRef.current = 0;
    setDragActive(false);
    const rawFiles = Array.from(e.dataTransfer.files);
    if (!rawFiles.length) return;
    processFiles(rawFiles);
  }

  return (
    <div className="min-h-dvh sm:min-h-full flex flex-col">
      {/* Header */}
      <header className="w-full flex items-center justify-between px-page-x bg-bg-layer-default pt-[calc(1rem+env(safe-area-inset-top))] pb-4">
        <Image src="/bappit.svg" alt="bappit" width={70} height={20} priority />
        <Button
          variant="ghost"
          size="sm"
          className="text-fg-neutral-tertiary px-2 -mr-2"
          onClick={() => setFeedbackOpen(true)}
        >
          의견 남기기
        </Button>
      </header>

      {/* Main */}
      <main className="w-full flex-1 flex flex-col px-page-x pb-[calc(1.25rem+env(safe-area-inset-bottom))]">

        {/* Group 1: 서비스 소개 */}
        <div>
          <h1 className="type-title-1 text-fg-neutral-primary mt-4 [@media(max-height:700px)]:mt-0">
            캡처만 해둔 레시피,<br />내 재료에 딱 맞게
          </h1>
          {/* 타이틀 ↔ 서브 텍스트: 8px */}
          <p className="mt-1.5 type-body-1 [@media(max-height:700px)]:type-body-2 text-fg-neutral-secondary">
            없는 재료는 대체하거나 빼고, 한 장으로 정리해요.
          </p>
          {/* 서브 텍스트 ↔ 카드: 24px Default / 16px Compact */}
          <div className={cn(
            "mt-10 [@media(max-height:700px)]:mt-4",
            "rounded-lg bg-bg-layer-basement px-3 py-4",
          )}>
            {/* 재료 대체 안내 */}
            <div className="mb-2 flex items-center justify-center gap-3 flex-wrap gap-y-1">
              <p className="type-caption text-fg-neutral-secondary shrink-0">바꾼 재료</p>
              <div className="flex items-center gap-1.5">
                <span className="type-caption-strong text-fg-neutral-tertiary line-through decoration-fg-neutral-tertiary">굴소스</span>
                <ArrowRight className="w-3 h-3 text-fg-neutral-tertiary" aria-hidden />
                <span className="type-caption-strong text-fg-neutral-primary">진간장 + 설탕</span>
              </div>
            </div>
            {/* Before / Arrow / After */}
            <div className="flex items-center">
              <div className="flex-1 min-w-0">
                <div className={cn(
                  "relative rounded-lg overflow-hidden",
                  "h-[152px]",
                  "sm:h-[124px]",
                  "[@media(max-width:639px)_and_(min-height:900px)]:h-[176px]",
                  "[@media(max-width:639px)_and_(min-height:701px)_and_(max-height:750px)]:h-[114px]",
                  "[@media(max-width:639px)_and_(max-height:700px)]:h-auto",
                  "[@media(max-width:639px)_and_(max-height:700px)]:w-[85.5%]",
                  "[@media(max-width:639px)_and_(max-height:700px)]:mx-auto",
                  "[@media(max-width:639px)_and_(max-height:700px)]:aspect-[105/95]",
                )}>
                  <Image src="/image/before.png" alt="Before 레시피" fill className="object-contain" />
                </div>
              </div>
              <div className="w-3 shrink-0 flex justify-center items-center">
                <ArrowRight className="w-4 h-4 text-fg-neutral-tertiary" aria-hidden />
              </div>
              <div className="flex-1 min-w-0">
                <div className={cn(
                  "relative rounded-lg overflow-hidden",
                  "h-[152px]",
                  "sm:h-[124px]",
                  "[@media(max-width:639px)_and_(min-height:900px)]:h-[176px]",
                  "[@media(max-width:639px)_and_(min-height:701px)_and_(max-height:750px)]:h-[114px]",
                  "[@media(max-width:639px)_and_(max-height:700px)]:h-auto",
                  "[@media(max-width:639px)_and_(max-height:700px)]:w-[85.5%]",
                  "[@media(max-width:639px)_and_(max-height:700px)]:mx-auto",
                  "[@media(max-width:639px)_and_(max-height:700px)]:aspect-[105/95]",
                )}>
                  <Image src="/image/after.png" alt="After 레시피" fill className="object-contain" />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 카드 ↔ 업로드 가변 간격: Default 48~64px, Compact 24px 고정 */}
        <div className={cn(
          "flex-1 min-h-10 max-h-12",
          "[@media(max-height:700px)]:flex-none [@media(max-height:700px)]:min-h-0 [@media(max-height:700px)]:max-h-none [@media(max-height:700px)]:h-6",
        )} aria-hidden />

        {/* Group 2+3: 레시피 입력 + 샘플 체험 */}
        <div>
          {/* Upload – 노란 카드 컨테이너 (드래그 앤 드롭 영역) */}
          <div
            className={cn(
              "w-full border-2 border-dashed rounded-lg flex flex-col items-center gap-5 [@media(max-height:700px)]:gap-4 cursor-pointer transition-colors",
              "py-10 [@media(max-height:700px)]:py-7",
              dragActive
                ? "bg-bg-brand-weak-pressed border-stroke-brand-solid"
                : "bg-bg-brand-weak border-stroke-brand-weak",
            )}
            onClick={() => { trackEvent("Upload Picker Opened", {}); inputRef.current?.click(); }}
            onDragEnter={handleDragEnter}
            onDragLeave={handleDragLeave}
            onDragOver={handleDragOver}
            onDrop={handleDrop}
          >
            <ImagePlus className="w-8 h-8 text-fg-neutral-primary" strokeWidth={2} />
            {/* 버튼 + 안내 문구 그룹 (gap-2 = 8px) */}
            <div className="flex flex-col items-center gap-2">
              <Button
                variant="default"
                size="lg"
                onClick={(e) => { e.stopPropagation(); trackEvent("Upload Picker Opened", {}); inputRef.current?.click(); }}
              >
                레시피 올리기
              </Button>
              {dragActive ? (
                <p className="type-caption text-fg-neutral-tertiary">여기에 놓아주세요.</p>
              ) : (
                <>
                  {/* 모바일 (터치/스타일러스 기기) */}
                  <p className="type-caption text-fg-neutral-tertiary [@media(hover:hover)_and_(pointer:fine)]:hidden">
                    최대 3장 · 재료와 조리 순서가 보이도록 업로드
                  </p>
                  {/* 데스크톱 (마우스 포인터) */}
                  <p className="type-caption text-fg-neutral-tertiary hidden [@media(hover:hover)_and_(pointer:fine)]:block">
                    이미지를 끌어다 놓아도 돼요 · 최대 3장
                  </p>
                </>
              )}
            </div>
          </div>

          {/* Text input – secondary CTA: gap-3 = 12px */}
          <Button
            variant="outline"
            size="md"
            className={cn(
              "mt-3 w-full",
              "[@media(max-height:700px)]:h-8 [@media(max-height:700px)]:gap-1 [@media(max-height:700px)]:rounded-sm-plus [@media(max-height:700px)]:type-caption-strong",
            )}
            onClick={() => router.push("/text-input")}
          >
            텍스트로 입력하기
          </Button>

          {/* Sample CTA: gap-8 Default / gap-6 Compact */}
          <div className="mt-8 [@media(max-height:700px)]:mt-6 flex flex-col items-center gap-1.5">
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

      </main>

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
