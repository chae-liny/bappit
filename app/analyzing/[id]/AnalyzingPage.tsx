"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { Spinner } from "@/components/ui/spinner";
import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { toast } from "sonner";
import { getPendingUpload, clearPendingUpload } from "@/lib/pending-upload";
import { saveRecipe } from "@/lib/recipe-store";
import { setImageDataUrls } from "@/lib/image-store";
import { trackEvent } from "@/lib/analytics";
import { hashFiles, hashText } from "@/lib/input-hash";
import { getCachedExtraction, setCachedExtraction } from "@/lib/extraction-cache";
import { findDemoRecipeByHash, SAMPLE_RECIPE_NAPOLITANA } from "@/lib/demo-recipes";
import { COOKING_STEPS_VERSION, isCriticalStepIssue, isStepArray, stepStyleIssues } from "@/lib/cooking-steps";
import { cn } from "@/lib/utils";

const TOAST_ID = "analyzing";
const AUTO_RETRY_AFTER_MS = 4000; // service_unavailable 자동 재시도 대기 시간
const LOADING_TEXTS = [
  "레시피의 재료를 읽고 있어요.",
  "재료와 조리 방법을 정리하고 있어요.",
  "레시피를 준비하고 있어요.",
];
const SAMPLE_LOADING_TEXT = "레시피의 재료를 읽고 있어요.";
const SAMPLE_MIN_DURATION_MS = 1300; // 샘플: 최소 노출 시간 (1.2~1.5s)
const TEXT_INTERVAL_MS = 3000;

async function compressImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const MAX = 1200;
      const scale = Math.min(1, MAX / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      const ctx = canvas.getContext("2d");
      if (!ctx) { URL.revokeObjectURL(url); reject(new Error("canvas")); return; }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL("image/jpeg", 0.85));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("load")); };
    img.src = url;
  });
}

// 압축된 data URL을 Gemini API 전송용 File 객체로 변환
function dataUrlToFile(dataUrl: string, fileName: string): File {
  const [header, data] = dataUrl.split(",");
  const mimeType = header.match(/:(.*?);/)?.[1] ?? "image/jpeg";
  const bytes = atob(data);
  const arr = new Uint8Array(bytes.length);
  for (let i = 0; i < bytes.length; i++) arr[i] = bytes.charCodeAt(i);
  return new File([arr], fileName, { type: mimeType });
}

export default function AnalyzingPage({ recipeId }: { recipeId: string }) {
  const router = useRouter();
  const pending = getPendingUpload();
  const abortRef = useRef<AbortController | null>(null);
  const analysisStarted = useRef(false);
  const touchStartX = useRef(0);
  const retryCount = useRef(0);
  const lastErrorCode = useRef("extraction_failed");
  const autoRetryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const extractionAttemptId = useRef("");

  const previewUrls = pending?.previewUrls ?? [];
  const files = pending?.files ?? [];
  const inputType = pending?.inputType ?? "image";
  const journeyId = pending?.journeyId ?? "";

  const [slideIdx, setSlideIdx] = useState(0);
  const [hasError, setHasError] = useState(false);

  // Show initial loading toast and cycle message every 3s
  useEffect(() => {
    toast.loading(inputType === "sample" ? SAMPLE_LOADING_TEXT : LOADING_TEXTS[0], { id: TOAST_ID });
    return () => { toast.dismiss(TOAST_ID); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (hasError || inputType === "sample") return;
    let idx = 0;
    const id = setInterval(() => {
      idx = (idx + 1) % LOADING_TEXTS.length;
      toast.loading(LOADING_TEXTS[idx], { id: TOAST_ID });
    }, TEXT_INTERVAL_MS);
    return () => clearInterval(id);
  }, [hasError, inputType]);

  const handleRetry = useCallback(() => {
    setHasError(false);
    analysisStarted.current = false;
    toast.loading(LOADING_TEXTS[0], { id: TOAST_ID });
  }, []);

  const handleGoHome = useCallback(() => {
    trackEvent("Analysis Exit Clicked", { fail_reason: lastErrorCode.current, recipe_id: recipeId, journey_id: journeyId });
    toast.dismiss(TOAST_ID);
    clearPendingUpload();
    router.replace("/");
  }, [router, recipeId, journeyId]);

  const runAnalysis = useCallback(async () => {
    if (analysisStarted.current) return;
    analysisStarted.current = true;
    extractionAttemptId.current = crypto.randomUUID();

    const ctrl = new AbortController();
    abortRef.current = ctrl;
    const clientStart = Date.now();

    try {

      // 입력 해시 계산 (원본 파일 기준 — 캐시 키 일관성 보장)
      // 다중 이미지: 전체 파일 순서 조합 해시. 단일 파일: 기존 hashFile과 동일 (캐시 호환).
      let inputHash: string | null = null;
      try {
        if (inputType === "image" && files.length > 0) {
          inputHash = await hashFiles(files);
        } else if (inputType === "text" && pending?.text) {
          inputHash = await hashText(pending.text);
        }
      } catch {
        // 해시 실패 시 캐시 미사용으로 계속 진행
      }

      // 샘플 체험 흐름: AI API 호출 없이 정적 데이터 사용
      if (inputType === "sample") {
        const sampleImagePath = pending?.sampleImagePath ?? "/image/원팬 나폴리탄.png";
        const startTime = Date.now();
        let imageDataUrl: string | undefined;
        try {
          const res = await fetch(sampleImagePath, { signal: ctrl.signal });
          const blob = await res.blob();
          imageDataUrl = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result as string);
            reader.onerror = reject;
            reader.readAsDataURL(blob);
          });
        } catch (err) {
          if ((err as Error)?.name === "AbortError") return;
          // 이미지 로드 실패 시 imageDataUrl 없이 계속 진행
        }
        // 최소 노출 시간 보장
        const elapsed = Date.now() - startTime;
        if (elapsed < SAMPLE_MIN_DURATION_MS) {
          await new Promise<void>((resolve) => {
            const timer = setTimeout(resolve, SAMPLE_MIN_DURATION_MS - elapsed);
            ctrl.signal.addEventListener("abort", () => { clearTimeout(timer); resolve(); }, { once: true });
          });
          if (ctrl.signal.aborted) return;
        }
        saveRecipe({ recipeId, journeyId: journeyId || undefined, inputType: "sample", imageDataUrl, extraction: SAMPLE_RECIPE_NAPOLITANA, excluded: [], replacementStatus: {} });
        clearPendingUpload();
        router.replace(`/recipe/${recipeId}`);
        return;
      }

      // 이미지 압축 — 1~3장 모두 압축해 화면 표시용 + API 전송용으로 겸용
      // 일부 이미지라도 압축 실패 시 Promise.all이 reject → 에러로 전파 (조용한 누락 없음)
      const imgProcT0 = Date.now();
      let imageDataUrl: string | undefined;
      let apiImageFiles: File[] = [];
      if (inputType === "image" && files.length > 0) {
        const allUrls = await Promise.all(files.map(compressImage));
        imageDataUrl = allUrls[0];
        apiImageFiles = allUrls.map((url, i) => dataUrlToFile(url, `recipe_${i + 1}.jpg`));
        setImageDataUrls(recipeId, allUrls);
      }
      const imageProcessingMs = Date.now() - imgProcT0;

      // 사전 등록 이미지 감지: 단일 이미지에서만 (데모 레시피는 1장 기준으로 등록됨)
      if (inputHash && inputType === "image" && files.length === 1) {
        const demo = findDemoRecipeByHash(inputHash);
        if (demo) {
          if (process.env.NODE_ENV !== "production") {
            console.log(JSON.stringify({ tag: "client_perf", source: "demo", imageProcessingMs, totalDurationMs: Date.now() - clientStart }));
          }
          trackEvent("Recipe Extracted", {
            success: true,
            status: demo.extraction.status,
            ingredient_count: demo.extraction.ingredients?.length ?? 0,
            recipe_id: recipeId,
            journey_id: journeyId,
            from_cache: false,
            source: "demo",
            input_type: inputType,
            image_count: inputType === "image" ? files.length : 0,
            attempt_id: extractionAttemptId.current,
            analysis_duration_ms: Date.now() - clientStart,
          });
          saveRecipe({ recipeId, journeyId: journeyId || undefined, inputType: inputType as "image" | "text", imageDataUrl, inputHash, extraction: demo.extraction, excluded: [], replacementStatus: {} });
          clearPendingUpload();
          router.replace(`/recipe/${recipeId}`);
          return;
        }
      }

      // 캐시 히트: API 호출 없이 기존 결과 재사용
      if (inputHash) {
        const cached = getCachedExtraction(inputHash);
        if (cached) {
          if (process.env.NODE_ENV !== "production") {
            console.log(JSON.stringify({ tag: "client_perf", cacheHit: true, imageProcessingMs, totalDurationMs: Date.now() - clientStart, imageSize: files[0]?.size ?? 0 }));
          }
          trackEvent("Recipe Extracted", {
            success: true,
            status: cached.status,
            ingredient_count: cached.ingredients?.length ?? 0,
            recipe_id: recipeId,
            journey_id: journeyId,
            from_cache: true,
            input_type: inputType,
            image_count: inputType === "image" ? files.length : 0,
            attempt_id: extractionAttemptId.current,
            analysis_duration_ms: Date.now() - clientStart,
          });
          saveRecipe({ recipeId, journeyId: journeyId || undefined, inputType: inputType as "image" | "text", imageDataUrl, inputHash, extraction: cached, excluded: [], replacementStatus: {} });
          clearPendingUpload();
          router.replace(`/recipe/${recipeId}`);
          return;
        }
      }

      const formData = new FormData();
      if (apiImageFiles.length > 0) {
        // 1~3장 압축 이미지를 순서대로 전송 (원본 아님 — 업로드 속도 개선)
        for (const f of apiImageFiles) {
          formData.append("image", f);
        }
      } else if (inputType === "text" && pending?.text) {
        formData.append("text", pending.text);
      }
      formData.append("recipeId", recipeId);

      const res = await fetch("/api/extract", {
        method: "POST",
        body: formData,
        signal: ctrl.signal,
      });

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error ?? "extraction_failed");
      }

      const extraction = await res.json();

      // 조리 순서 버전 및 구조 검증 — style 이슈는 서버에서 허용된 경우 클라이언트도 허용
      if (extraction.cooking_steps_version !== COOKING_STEPS_VERSION ||
        !isStepArray(extraction.steps) || stepStyleIssues(extraction.steps).some(isCriticalStepIssue)) {
        throw new Error("steps_normalization_failed");
      }

      // 성공한 결과를 캐시에 저장
      if (inputHash) {
        try { setCachedExtraction(inputHash, extraction); } catch { /* 무시 */ }
      }

      if (process.env.NODE_ENV !== "production") {
        console.log(JSON.stringify({ tag: "client_perf", cacheHit: false, imageProcessingMs, totalDurationMs: Date.now() - clientStart, imageSize: apiImageFiles.reduce((s, f) => s + f.size, 0), originalSize: files[0]?.size ?? 0 }));
      }

      trackEvent("Recipe Extracted", {
        success: true,
        status: extraction.status,
        ingredient_count: extraction.ingredients?.length ?? 0,
        recipe_id: recipeId,
        journey_id: journeyId,
        from_cache: false,
        input_type: inputType,
        image_count: inputType === "image" ? files.length : 0,
        attempt_id: extractionAttemptId.current,
        analysis_duration_ms: Date.now() - clientStart,
      });

      saveRecipe({ recipeId, journeyId: journeyId || undefined, inputType: inputType as "image" | "text", imageDataUrl, inputHash: inputHash ?? undefined, extraction, excluded: [], replacementStatus: {} });
      clearPendingUpload();
      router.replace(`/recipe/${recipeId}`);
    } catch (err) {
      if ((err as Error)?.name === "AbortError") return;
      analysisStarted.current = false;

      const KNOWN_ERROR_CODES = new Set([
        "extraction_failed", "service_unavailable", "quota_exceeded",
        "gemini_timeout", "steps_normalization_failed", "image_too_large",
        "unsupported_format", "no_ingredients_found", "load",
      ]);
      const rawMsg = (err as Error)?.message ?? "";
      const errorCode = KNOWN_ERROR_CODES.has(rawMsg) ? rawMsg : "network_error";
      lastErrorCode.current = errorCode;

      // service_unavailable: 첫 번째 실패에 한해 4초 후 자동 재시도
      // (서버 3회 재시도로도 해소되지 않은 과부하 대응)
      if (errorCode === "service_unavailable" && retryCount.current === 0) {
        toast.loading("AI 서비스가 혼잡해요. 잠시 후 자동으로 다시 시도할게요.", { id: TOAST_ID });
        trackEvent("Recipe Extracted", { success: false, recipe_id: recipeId, journey_id: journeyId, fail_reason: errorCode, input_type: inputType, image_count: inputType === "image" ? files.length : 0, attempt_id: extractionAttemptId.current, analysis_duration_ms: Date.now() - clientStart });
        autoRetryTimerRef.current = setTimeout(() => {
          retryCount.current += 1;
          trackEvent("Analysis Retried", { fail_reason: errorCode, attempt: retryCount.current, recipe_id: recipeId, journey_id: journeyId, auto: true, prev_attempt_id: extractionAttemptId.current });
          runAnalysis();
        }, AUTO_RETRY_AFTER_MS);
        return;
      }

      setHasError(true);
      let errorMsg = "레시피를 불러오지 못했어요. 다시 시도해 주세요.";
      if (errorCode === "quota_exceeded") {
        errorMsg = "무료 사용 한도를 초과했어요. 잠시 후 다시 시도해 주세요.";
      } else if (errorCode === "gemini_timeout") {
        errorMsg = "AI 응답 시간이 초과됐어요. 잠시 후 다시 시도해 주세요.";
      } else if (errorCode === "service_unavailable") {
        errorMsg = "AI 서비스가 혼잡해요. 잠시 후 다시 시도해 주세요.";
      } else if (errorCode === "steps_normalization_failed") {
        errorMsg = "조리 순서를 확인하지 못했어요. 다시 시도해 주세요.";
      } else if (errorCode === "unreadable") {
        errorMsg = "레시피를 인식하지 못했어요. 더 선명한 이미지로 다시 시도해 주세요.";
      } else if (errorCode === "api_key_missing" || errorCode === "api_key_invalid") {
        errorMsg = "API 설정 오류가 발생했어요. 관리자에게 문의해 주세요.";
      } else if (errorCode === "model_not_found") {
        errorMsg = "AI 모델 설정 오류가 발생했어요. 관리자에게 문의해 주세요.";
      } else if (errorCode === "content_blocked") {
        errorMsg = "이미지 콘텐츠를 처리할 수 없어요. 다른 이미지로 시도해 주세요.";
      }

      toast.error(errorMsg, {
        id: TOAST_ID,
        classNames: errorCode === "steps_normalization_failed"
          ? { icon: "!text-fg-neutral-secondary" }
          : undefined,
        duration: Infinity,
        action: errorCode !== "api_key_missing" && errorCode !== "api_key_invalid" && errorCode !== "model_not_found"
          ? {
            label: "다시 시도",
            onClick: () => {
              retryCount.current += 1;
              trackEvent("Analysis Retried", {
                fail_reason: errorCode,
                attempt: retryCount.current,
                recipe_id: recipeId,
                journey_id: journeyId,
                prev_attempt_id: extractionAttemptId.current,
              });
              handleRetry();
              setTimeout(() => {
                analysisStarted.current = false;
                runAnalysis();
              }, 0);
            },
          }
          : undefined,
        cancel: { label: "홈으로", onClick: handleGoHome },
      });
      trackEvent("Recipe Extracted", {
        success: false,
        recipe_id: recipeId,
        journey_id: journeyId,
        fail_reason: errorCode,
        input_type: inputType,
        image_count: inputType === "image" ? files.length : 0,
        attempt_id: extractionAttemptId.current,
        analysis_duration_ms: Date.now() - clientStart,
      });
    }
  }, [recipeId, journeyId, files, inputType, pending, router, handleRetry, handleGoHome]);

  useEffect(() => {
    if (!pending) { router.replace("/"); return; }
    runAnalysis();
    return () => {
      abortRef.current?.abort();
      analysisStarted.current = false;
      if (autoRetryTimerRef.current) clearTimeout(autoRetryTimerRef.current);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  function prevSlide() { setSlideIdx((i) => Math.max(0, i - 1)); }
  function nextSlide() { setSlideIdx((i) => Math.min(previewUrls.length - 1, i + 1)); }

  function handleTouchStart(e: React.TouchEvent) {
    touchStartX.current = e.touches[0].clientX;
  }
  function handleTouchEnd(e: React.TouchEvent) {
    const diff = touchStartX.current - e.changedTouches[0].clientX;
    if (Math.abs(diff) > 50) {
      if (diff > 0) nextSlide();
      else prevSlide();
    }
  }

  const hasImages = previewUrls.length > 0;
  const isMulti = previewUrls.length > 1;

  return (
    <div className="fixed sm:absolute inset-y-0 sm:inset-0 left-1/2 sm:left-0 -translate-x-1/2 sm:translate-x-0 w-full bg-bg-layer-overlay">
      {hasImages ? (
        <div
          className="w-full h-full relative overflow-hidden select-none"
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          {previewUrls.map((url, i) => (
            <div
              key={i}
              className={cn(
                "absolute inset-0 flex items-center justify-center transition-opacity duration-200",
                i === slideIdx ? "opacity-100" : "opacity-0 pointer-events-none"
              )}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={url}
                alt={`레시피 이미지 ${i + 1}`}
                className="max-w-full max-h-full object-contain"
                draggable={false}
              />
            </div>
          ))}

          {isMulti && slideIdx > 0 && (
            <button
              onClick={prevSlide}
              className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-bg-layer-overlay/50 flex items-center justify-center text-fg-on-layer-overlay z-10"
              aria-label="이전 이미지"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
          )}
          {isMulti && slideIdx < previewUrls.length - 1 && (
            <button
              onClick={nextSlide}
              className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-bg-layer-overlay/50 flex items-center justify-center text-fg-on-layer-overlay z-10"
              aria-label="다음 이미지"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          )}

          {isMulti && (
            <div className="absolute top-[calc(1rem+env(safe-area-inset-top))] right-4 px-2.5 py-1 rounded-full bg-bg-layer-overlay/50 text-fg-on-layer-overlay text-xs font-medium z-10">
              {slideIdx + 1} / {previewUrls.length}
            </div>
          )}

          {isMulti && (
            <div className="absolute bottom-[calc(4rem+env(safe-area-inset-bottom))] left-0 right-0 flex items-center justify-center gap-1.5 z-10">
              {previewUrls.map((_, i) => (
                <div
                  key={i}
                  className={cn(
                    "rounded-full transition-all duration-200",
                    i === slideIdx ? "w-5 h-1.5 bg-bg-layer-default" : "w-1.5 h-1.5 bg-bg-layer-default/50"
                  )}
                />
              ))}
            </div>
          )}
        </div>
      ) : (
        /* Text mode: spinner only when not in error */
        <div className="w-full h-full flex items-center justify-center">
          {!hasError && (
            <Spinner className="size-10 text-fg-on-layer-overlay" />
          )}
        </div>
      )}
    </div>
  );
}
