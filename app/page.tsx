"use client";

import { useRef, useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { ImagePlus, ChevronRight, ArrowRight } from "lucide-react";
import { setPendingUpload } from "@/lib/pending-upload";
import { SAMPLE_RECIPE_ID } from "@/lib/demo-recipes";
import { trackEvent, trackPageView } from "@/lib/analytics";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { FeedbackSheet } from "@/components/FeedbackSheet";

const MAX_FILES = 3;
const MAX_FILE_SIZE = 5 * 1024 * 1024;

function getDeviceType(): "mobile" | "tablet" | "desktop" {
  if (typeof window === "undefined") return "desktop";
  if (window.matchMedia("(hover: none) and (pointer: coarse)").matches) return "mobile";
  if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) return "desktop";
  return "tablet";
}

export default function UploadPage() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [isStartingSample, setIsStartingSample] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const dragCounterRef = useRef(0);

  // 홈 방문 식별자: 마운트마다 새로 생성 (뒤로가기/재방문 구분)
  const homeViewIdRef = useRef<string>("");
  if (!homeViewIdRef.current) homeViewIdRef.current = crypto.randomUUID();

  // 이번 홈 방문에서 노출된 CTA 목록 (중복 집계 방지)
  const viewedCtasRef = useRef<Set<string>>(new Set());

  // 현재 업로드 시도 ID (Upload File Selected ↔ Upload Failed ↔ Recipe Submitted 연결)
  const uploadAttemptIdRef = useRef<string | null>(null);

  // CTA IntersectionObserver 대상 refs
  const uploadCtaRef = useRef<HTMLDivElement>(null);
  const textInputCtaRef = useRef<HTMLButtonElement>(null);
  const sampleCtaRef = useRef<HTMLDivElement>(null);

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

  // 홈 방문 기록: home_view_id 연결로 첫 가치 도달 시간 계산에 사용
  useEffect(() => {
    trackPageView("home", { home_view_id: homeViewIdRef.current });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Home CTA Viewed: 각 CTA가 화면에 50% 이상 노출될 때 최초 1회 기록
  const trackCtaViewed = useCallback((ctaType: string) => {
    if (viewedCtasRef.current.has(ctaType)) return;
    if (typeof document !== "undefined" && document.visibilityState !== "visible") return;
    viewedCtasRef.current.add(ctaType);
    trackEvent("Home CTA Viewed", {
      cta_type: ctaType,
      source: "home",
      viewport_width: window.innerWidth,
      viewport_height: window.innerHeight,
      device_type: getDeviceType(),
      home_view_id: homeViewIdRef.current,
    });
  }, []);

  useEffect(() => {
    // service_feedback 버튼은 헤더에 항상 노출 → 마운트 시점에 바로 기록
    // (브라우저 탭이 활성 상태인지 확인)
    if (document.visibilityState === "visible") {
      trackCtaViewed("service_feedback");
    }

    const ctaMap: Array<{ ref: React.RefObject<HTMLElement | null>; type: string }> = [
      { ref: uploadCtaRef, type: "image_upload" },
      { ref: textInputCtaRef as React.RefObject<HTMLElement | null>, type: "text_input" },
      { ref: sampleCtaRef, type: "sample_recipe" },
    ];

    const observers: IntersectionObserver[] = [];

    for (const { ref, type } of ctaMap) {
      const el = ref.current;
      if (!el) continue;
      const obs = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting) trackCtaViewed(type);
        },
        { threshold: 0.5 }
      );
      obs.observe(el);
      observers.push(obs);
    }

    // 탭 재활성화 시 아직 노출되지 않은 CTA를 다시 감지할 수 있도록 visibility 변경 감지
    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        // 헤더 feedback 버튼: 항상 노출 상태이므로 재방문 시에도 체크
        trackCtaViewed("service_feedback");
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      observers.forEach((o) => o.disconnect());
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [trackCtaViewed]);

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
      source: "home",
      home_view_id: homeViewIdRef.current,
    });
    router.push(`/analyzing/${recipeId}`);
  }

  function processFiles(rawFiles: File[], selectionMethod: "picker" | "drop" = "picker") {
    const files = rawFiles.slice(0, MAX_FILES);
    const uploadAttemptId = crypto.randomUUID();
    uploadAttemptIdRef.current = uploadAttemptId;

    trackEvent("Upload File Selected", {
      input_type: "image",
      image_count: files.length,
      selection_method: selectionMethod,
      upload_attempt_id: uploadAttemptId,
      home_view_id: homeViewIdRef.current,
    });

    const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];
    for (const f of files) {
      if (!ALLOWED_TYPES.includes(f.type)) {
        toast.error("JPEG, PNG, WebP 형식만 올릴 수 있어요.");
        trackEvent("Upload Failed", {
          input_type: "image",
          error_type: "unsupported_format",
          failure_stage: "validation",
          image_count: files.length,
          file_size_mb: parseFloat((f.size / (1024 * 1024)).toFixed(2)),
          file_format: f.type || "unknown",
          upload_attempt_id: uploadAttemptId,
        });
        return;
      }
      if (f.size > MAX_FILE_SIZE) {
        toast.error("이미지는 한 장당 5MB 이하로 올려주세요.");
        trackEvent("Upload Failed", {
          input_type: "image",
          error_type: "file_too_large",
          failure_stage: "validation",
          image_count: files.length,
          file_size_mb: parseFloat((f.size / (1024 * 1024)).toFixed(2)),
          file_format: f.type,
          upload_attempt_id: uploadAttemptId,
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
      selection_method: selectionMethod,
      upload_attempt_id: uploadAttemptIdRef.current,
      home_view_id: homeViewIdRef.current,
    });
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
    processFiles(rawFiles, "drop");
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
          onClick={() => {
            trackEvent("Home CTA Clicked", {
              cta_type: "service_feedback",
              source: "home",
              home_view_id: homeViewIdRef.current,
            });
            setFeedbackOpen(true);
          }}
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
            "rounded-lg bg-bg-layer-basement p-5",
          )}>
            {/* 재료 대체 안내 */}
            <div className="mb-3 flex items-center justify-center gap-3 flex-wrap gap-y-1">
              <p className="type-caption text-fg-neutral-secondary shrink-0">바꾼 재료</p>
              <div className="flex items-center gap-1.5">
                <span className="type-caption-strong text-fg-neutral-tertiary line-through decoration-fg-neutral-tertiary">굴소스</span>
                <ArrowRight className="w-3 h-3 text-fg-neutral-tertiary" aria-hidden />
                <span className="type-caption-strong text-fg-neutral-primary">간장 + 액젓 + 설탕</span>
              </div>
            </div>
            {/* Before / Arrow / After */}
            <div className="flex items-center">
              <div className="flex-1 min-w-0">
                <div className={cn(
                  "relative rounded-lg overflow-hidden",
                  "aspect-[105/95]",
                  "[@media(max-width:639px)_and_(max-height:700px)]:w-[85.5%]",
                  "[@media(max-width:639px)_and_(max-height:700px)]:mx-auto",
                )}>
                  <Image src="/image/before.png" alt="Before 레시피" fill className="object-contain" />
                </div>
              </div>
              <div className="w-8 shrink-0 flex justify-center items-center">
                <ArrowRight className="w-4 h-4 text-fg-neutral-tertiary" aria-hidden />
              </div>
              <div className="flex-1 min-w-0">
                <div className={cn(
                  "relative rounded-lg overflow-hidden",
                  "aspect-[105/95]",
                  "[@media(max-width:639px)_and_(max-height:700px)]:w-[85.5%]",
                  "[@media(max-width:639px)_and_(max-height:700px)]:mx-auto",
                )}>
                  <Image src="/image/after.png" alt="After 레시피" fill className="object-contain" />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 카드 ↔ 업로드 가변 간격: Default 48~64px, Compact 24px 고정 */}
        <div className={cn(
          "flex-1 min-h-10 max-h-10",
          "[@media(max-height:700px)]:flex-none [@media(max-height:700px)]:min-h-0 [@media(max-height:700px)]:max-h-none [@media(max-height:700px)]:h-6",
        )} aria-hidden />

        {/* Group 2+3: 레시피 입력 + 샘플 체험 */}
        <div>
          {/* Upload – 노란 카드 컨테이너 (드래그 앤 드롭 영역) */}
          <div
            ref={uploadCtaRef}
            className={cn(
              "w-full border-2 border-dashed rounded-lg flex flex-col items-center gap-5 [@media(max-height:700px)]:gap-4 cursor-pointer transition-colors",
              "py-10 [@media(max-height:700px)]:py-7",
              dragActive
                ? "bg-bg-brand-weak-pressed border-stroke-brand-solid"
                : "bg-bg-brand-weak border-stroke-brand-weak",
            )}
            onClick={() => {
              trackEvent("Upload Picker Opened", {
                cta_type: "image_upload",
                source: "home",
                home_view_id: homeViewIdRef.current,
              });
              inputRef.current?.click();
            }}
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
                onClick={(e) => {
                  e.stopPropagation();
                  trackEvent("Upload Picker Opened", {
                    cta_type: "image_upload",
                    source: "home",
                    home_view_id: homeViewIdRef.current,
                  });
                  inputRef.current?.click();
                }}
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
            ref={textInputCtaRef}
            variant="outline"
            size="md"
            className={cn(
              "mt-3 w-full",
              "[@media(max-height:700px)]:h-8 [@media(max-height:700px)]:gap-1 [@media(max-height:700px)]:rounded-sm-plus [@media(max-height:700px)]:type-caption-strong",
            )}
            onClick={() => {
              trackEvent("Text Input Opened", {
                source: "home",
                input_type: "text",
                cta_type: "text_input",
                home_view_id: homeViewIdRef.current,
              });
              router.push("/text-input");
            }}
          >
            텍스트로 입력하기
          </Button>

          {/* Sample CTA: gap-8 Default / gap-6 Compact */}
          <div ref={sampleCtaRef} className="mt-8 [@media(max-height:700px)]:mt-6 flex flex-col items-center gap-1.5">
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
