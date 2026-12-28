import Image from "next/image";
// 정적 import: 파일이 바뀌면 URL(해시)도 바뀌어 브라우저·이미지 캐시가 옛 이미지를 내주지 않는다
import beforeImage from "@/public/image/before.png";
import afterImage from "@/public/image/after.png";

/**
 * 기준 화면(393px)에서 미리보기 폭은 353px. 아래 모든 치수는 이 353 단위의 좌표이며,
 * --u(= 컨테이너 폭 / 353)를 곱해 그룹 전체가 같은 비율로 커지고 줄어든다.
 * 화면 높이별로 개별 요소를 따로 조정하지 않는다.
 * 폭 상한은 앱 높이 × 353/852 이므로, 낮은 화면에서는 그룹 높이가 앱 높이의 약 43.8%(373/852)가 된다.
 */
const u = (n: number) => `calc(${n} * var(--u))`;
const text = (size: number, lineHeight: number) => ({ fontSize: u(size), lineHeight: u(lineHeight) });

/** 홈 결과 미리보기: 내 캡처(원본)가 내 재료에 맞춘 레시피 한 장으로 바뀌는 모습 */
export function HomeResultPreview() {
  return (
    <figure className="w-full max-w-[min(var(--spacing)*90,var(--app-h,100svh)*353/852)] mx-auto [container-type:inline-size]">
      {/* flow-root: 결과 박스의 margin-top 이 밖으로 빠져 원본까지 함께 내려가지 않게 한다 */}
      <div className="relative flow-root [--u:calc(100cqw/353)]">
        {/* 원본 캡처: 좌측 상단 */}
        <div
          className="absolute top-0 overflow-hidden bg-bg-layer-default opacity-80"
          style={{ left: u(8), width: u(161.76), borderRadius: u(16) }}
        >
          <div className="relative aspect-square">
            <Image src={beforeImage} alt="캡처한 원본 레시피" fill sizes="220px" className="object-contain" />
          </div>
        </div>

        {/* 원본 → 결과 화살표: 시작점은 원본 카드 하단, 화살촉은 결과 박스 앞. 선 두께 1.5px */}
        <svg
          aria-hidden
          className="absolute h-auto overflow-visible text-stroke-neutral-weak"
          style={{ left: u(38.14), top: u(161.76), width: u(36) }}
          width="56"
          height="44"
          viewBox="0 0 56 44"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M2 0 C2 23 17 36 40 36 H53" vectorEffect="non-scaling-stroke" />
          <path d="M46 29 L53 36 L46 43" vectorEffect="non-scaling-stroke" />
        </svg>

        {/* 변환 결과(우측 하단): 노란 배경 위에 '바꾼 재료' → 레시피 카드.
            흐름에 두어 박스 높이가 그룹 높이가 된다 */}
        <div
          className="relative bg-bg-brand-weak shadow-floating"
          style={{ marginLeft: u(82.14), marginTop: u(74.14), width: u(262.86), padding: u(16), paddingTop: u(12), borderRadius: u(24) }}
        >
          {/* 박스 위 끝 ↔ 카드 사이에서 문구가 세로 가운데: 위 12+4, 아래 4+12 */}
          <figcaption className="flex justify-center">
            <span className="sr-only">바꾼 재료</span>
            <span
              className="inline-flex items-baseline whitespace-nowrap"
              style={{ columnGap: u(4), paddingBlock: u(4) }}
            >
              <del className="type-body-2 text-(--palette-gray-600) line-through" style={text(14, 20)}>굴소스</del>
              <span className="type-label text-(--palette-gray-600)" style={text(14, 20)} aria-label="대신">→</span>
              <span className="type-label text-fg-neutral-primary" style={text(14, 20)}>간장 + 액젓 + 설탕</span>
            </span>
          </figcaption>
          <div
            className="relative aspect-square overflow-hidden bg-bg-layer-default"
            style={{ marginTop: u(12), borderRadius: u(16) }}
          >
            <Image
              src={afterImage}
              alt="정리된 레시피"
              fill
              sizes="280px"
              className="object-contain"
              priority
            />
          </div>
        </div>
      </div>
    </figure>
  );
}
