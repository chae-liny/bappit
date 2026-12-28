"use client";

import { useRef, useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { ImagePlus } from "lucide-react";
import { setPendingUpload } from "@/lib/pending-upload";
import { SAMPLE_RECIPE_ID } from "@/lib/demo-recipes";
import { trackEvent, trackPageView } from "@/lib/analytics";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { HomeResultPreview } from "@/components/HomeResultPreview";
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
    // 페이지 안의 이미지를 끌어다 놓으면 파일 업로드로 처리되므로, 내부 요소의 드래그 시작을 막는다.
    // 바깥(파일 탐색기 등)에서 끌어오는 파일은 dragstart 가 발생하지 않아 그대로 올릴 수 있다.
    <div className="min-h-dvh sm:min-h-full flex flex-col [--app-h:100svh] sm:[--app-h:min(852px,100dvh-48px)]" onDragStart={(e) => e.preventDefault()}>
      {/* Header */}
      <header className="w-full flex items-center justify-between px-page-x bg-bg-layer-default pt-[calc(1rem+env(safe-area-inset-top))] pb-4">
        <Image src="/bappit.svg" alt="bappit" width={70} height={20} priority />
        <Button
          variant="ghost"
          size="sm"
          className="text-fg-neutral-tertiary h-11 -my-1.5 px-2 -mr-2"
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

      {/* Main: 화면 전체가 드래그 앤 드롭 영역 */}
      <main
        className={cn(
          "w-full flex-1 flex flex-col px-page-x pt-4 pb-[calc(1rem+env(safe-area-inset-bottom))] transition-colors",
          dragActive && "bg-bg-brand-weak",
        )}
        onDragEnter={handleDragEnter}
        onDragLeave={handleDragLeave}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
      >
        {/* 서비스 소개 */}
        <div>
          <h1 className="type-title-1 text-fg-neutral-primary">
            캡처만 해둔 레시피,<br />내 재료에 딱 맞게 정리해요
          </h1>
          {/* 타이틀 ↔ 서브 텍스트: 8px */}
          <p className="mt-2 type-body-2 text-fg-neutral-secondary">
            없는 재료는 대체하거나 빼고, 한 장으로 저장해요.
          </p>
        </div>

        {/* 결과 미리보기: 크기는 앱 높이(--app-h, layout 의 폰 컨테이너 공식과 동일)에 비례해 줄어든다.
            위 여백 24~48px, 아래 여백 32px 이상이며 남는 높이는 아래로. 그래도 부족하면 스크롤한다 */}
        <div className="flex-1 flex flex-col">
          <div aria-hidden className="grow basis-6 max-h-12" />
          <HomeResultPreview />
          <div aria-hidden className="grow basis-8" />
        </div>

        {/* 하단 행동: 업로드(주) → 텍스트 입력·샘플 체험(보조) */}
        <div>
          <div ref={uploadCtaRef}>
            <Button
              variant="default"
              size="lg"
              className="w-full"
              onClick={() => {
                trackEvent("Upload Picker Opened", {
                  cta_type: "image_upload",
                  source: "home",
                  home_view_id: homeViewIdRef.current,
                });
                inputRef.current?.click();
              }}
            >
              <ImagePlus className="size-5" aria-hidden />
              레시피 캡처 올리기
            </Button>
          </div>
          <p className="mt-2 text-center type-caption text-fg-neutral-tertiary">
            {dragActive ? (
              "여기에 놓아주세요."
            ) : (
              "재료와 조리법이 보이게 올려주세요 · 최대 3장"
            )}
          </p>

          <div className="mt-1 flex items-center justify-center gap-4">
            <Button
              ref={textInputCtaRef}
              variant="ghost"
              size="md"
              className="h-11 text-fg-neutral-secondary"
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
              텍스트로 입력
            </Button>
            <span className="h-3 w-px bg-bg-neutral-solid" aria-hidden />
            <div ref={sampleCtaRef}>
              <Button
                variant="ghost"
                size="md"
                className="h-11 text-fg-neutral-secondary"
                onClick={handleSampleStart}
                disabled={isStartingSample}
              >
                샘플로 체험
              </Button>
            </div>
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
