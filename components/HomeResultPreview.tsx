import Image from "next/image";
import { ArrowRight } from "lucide-react";

/** 홈 결과 미리보기: 내 캡처(원본)가 내 재료에 맞춘 레시피 한 장으로 바뀌는 모습 */
export function HomeResultPreview() {
  return (
    <figure className="w-full max-w-90 mx-auto [@media(max-height:700px)]:max-w-62">
      <div className="relative aspect-square">
        {/* 상하좌우 16px 패딩: absolute 자식은 padding이 먹지 않아 inset-4 래퍼로 적용 */}
        <div className="absolute inset-4">
          {/* 원본 캡처: 뒤쪽에 수직·수평을 맞춰 배치 */}
          <div className="absolute left-0 top-0 w-[58%] rounded-lg border border-stroke-neutral-subtle bg-bg-layer-default overflow-hidden">
            <div className="relative aspect-square">
              <Image src="/image/before.png" alt="캡처한 원본 레시피" fill sizes="220px" className="object-contain" />
            </div>
          </div>

          {/* 원본 → 결과를 잇는 작은 곡선 화살표: 두 카드가 만나는 모서리에서 16px 띄움 */}
          <svg
            aria-hidden
            className="absolute left-[calc(32%-48px)] top-[calc(58%+16px)] text-stroke-neutral-weak"
            width="32"
            height="32"
            viewBox="0 0 32 32"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M5 2c0 12.7 9.3 22 23 22" />
            <path d="M23 19l5 5-5 5" />
          </svg>

          {/* 변환 결과 */}
          <div className="absolute right-0 bottom-0 w-[68%] rounded-xl bg-bg-layer-default overflow-hidden shadow-floating">
            <div className="relative aspect-square">
              <Image
                src="/image/after.png"
                alt="정리된 레시피"
                fill
                sizes="260px"
                className="object-contain"
                priority
              />
            </div>
          </div>
        </div>
      </div>

      <figcaption className="mx-auto mt-2 flex w-fit items-center gap-1.5 whitespace-nowrap rounded-full bg-bg-brand-weak px-3 py-1.5">
        <span className="type-caption text-fg-neutral-secondary">바꾼 재료</span>
        <span className="type-caption-strong text-fg-neutral-tertiary line-through">굴소스</span>
        <ArrowRight className="w-3 h-3 text-fg-neutral-tertiary" aria-label="대신" />
        <span className="type-caption-strong text-fg-neutral-primary">간장 + 액젓 + 설탕</span>
      </figcaption>
    </figure>
  );
}
