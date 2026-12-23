/**
 * 다중 이미지 추출 관련 단위 테스트
 *
 * 검증 대상:
 * 1. hashFiles — 캐시 키 생성 로직 (순서·개수 민감도, 단일 파일 하위 호환성)
 * 2. buildGeminiImageParts — Gemini 요청에 이미지가 누락 없이, 순서대로 포함되는지
 */

import { describe, it, expect } from "vitest";
import { hashFile, hashFiles } from "../input-hash";

// ─── hashFiles ───────────────────────────────────────────────────────────────

function makeFile(content: string, name = "img.jpg", type = "image/jpeg"): File {
  return new File([content], name, { type });
}

describe("hashFiles", () => {
  it("단일 파일 → hashFile과 동일 (기존 캐시 호환)", async () => {
    const f = makeFile("hello-recipe");
    expect(await hashFiles([f])).toBe(await hashFile(f));
  });

  it("동일 내용 파일 → 항상 같은 해시", async () => {
    const f1 = makeFile("same-content");
    const f2 = makeFile("same-content");
    expect(await hashFiles([f1])).toBe(await hashFiles([f2]));
  });

  it("복수 파일 → 단일 파일 해시와 다름 (다중 이미지용 별도 캐시)", async () => {
    const f1 = makeFile("first");
    const f2 = makeFile("second");
    const h12 = await hashFiles([f1, f2]);
    const h1 = await hashFile(f1);
    expect(h12).not.toBe(h1);
  });

  it("순서 민감: [f1, f2] ≠ [f2, f1]", async () => {
    const f1 = makeFile("aaa");
    const f2 = makeFile("bbb");
    const h12 = await hashFiles([f1, f2]);
    const h21 = await hashFiles([f2, f1]);
    expect(h12).not.toBe(h21);
  });

  it("files[0] 동일 + files[1] 다름 → 다른 해시 생성", async () => {
    const common = makeFile("first-image");
    const second_a = makeFile("second-image-A");
    const second_b = makeFile("second-image-B");
    const hA = await hashFiles([common, second_a]);
    const hB = await hashFiles([common, second_b]);
    expect(hA).not.toBe(hB);
  });

  it("3장 → 같은 순서는 항상 같은 해시", async () => {
    const f1 = makeFile("a");
    const f2 = makeFile("b");
    const f3 = makeFile("c");
    expect(await hashFiles([f1, f2, f3])).toBe(await hashFiles([f1, f2, f3]));
  });
});

// ─── buildGeminiImageParts ────────────────────────────────────────────────────
// extract/route.ts의 이미지 → inlineData parts 변환 로직을 복제해 검증
// (실제 Gemini API 호출 없이 요청 구조만 검증)

async function buildGeminiImageParts(
  imageFiles: File[],
): Promise<{ inlineData: { mimeType: string; data: string } }[]> {
  return Promise.all(
    imageFiles.map(async (imgFile) => {
      const bytes = await imgFile.arrayBuffer();
      // Node.js Buffer (Vitest 환경)
      const base64 = Buffer.from(bytes).toString("base64");
      return { inlineData: { mimeType: imgFile.type || "image/jpeg", data: base64 } };
    }),
  );
}

describe("buildGeminiImageParts (Gemini 요청 구조 검증)", () => {
  it("1장 → inlineData part 1개", async () => {
    const f = makeFile("imgdata");
    const parts = await buildGeminiImageParts([f]);
    expect(parts).toHaveLength(1);
    expect(parts[0].inlineData.mimeType).toBe("image/jpeg");
  });

  it("2장 → inlineData part 2개, 순서 유지", async () => {
    const f1 = makeFile("first", "a.jpg", "image/jpeg");
    const f2 = makeFile("second", "b.png", "image/png");
    const parts = await buildGeminiImageParts([f1, f2]);
    expect(parts).toHaveLength(2);
    expect(parts[0].inlineData.mimeType).toBe("image/jpeg");
    expect(parts[1].inlineData.mimeType).toBe("image/png");
  });

  it("3장 → inlineData part 3개", async () => {
    const files = [
      makeFile("img1", "a.jpg"),
      makeFile("img2", "b.jpg"),
      makeFile("img3", "c.jpg"),
    ];
    const parts = await buildGeminiImageParts(files);
    expect(parts).toHaveLength(3);
  });

  it("각 part의 base64가 원본 파일 내용을 정확히 인코딩", async () => {
    const content = "test-recipe-image-bytes";
    const f = makeFile(content);
    const parts = await buildGeminiImageParts([f]);
    const decoded = Buffer.from(parts[0].inlineData.data, "base64").toString();
    expect(decoded).toBe(content);
  });

  it("이미지 누락 없음: N장 입력 → N개 part 출력 (인덱스별 대응)", async () => {
    const count = 3;
    const files = Array.from({ length: count }, (_, i) =>
      makeFile(`image-content-${i}`, `${i}.jpg`),
    );
    const parts = await buildGeminiImageParts(files);

    expect(parts).toHaveLength(count);
    for (let i = 0; i < count; i++) {
      const decoded = Buffer.from(parts[i].inlineData.data, "base64").toString();
      expect(decoded).toBe(`image-content-${i}`);
    }
  });

  it("mimeType 미지정 파일 → 기본값 'image/jpeg' 적용", async () => {
    const f = new File(["data"], "img.bin", { type: "" });
    const parts = await buildGeminiImageParts([f]);
    expect(parts[0].inlineData.mimeType).toBe("image/jpeg");
  });
});
