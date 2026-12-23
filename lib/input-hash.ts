// 입력 데이터의 SHA-256 해시 — 동일 입력 식별 및 캐시 키 생성에 사용

async function digestHex(buffer: ArrayBuffer): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", buffer);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/** 이미지 File의 원본 바이트 해시 (압축 전 원본 기준) */
export async function hashFile(file: File): Promise<string> {
  return digestHex(await file.arrayBuffer());
}

/**
 * 여러 이미지 파일의 순서 포함 조합 해시.
 * 단일 파일: hashFile(files[0])와 동일 (기존 캐시 호환).
 * 복수 파일: 각 파일 해시를 순서대로 연결한 문자열의 해시.
 * - files[0]이 같아도 나머지가 다르면 다른 해시 생성
 * - 순서가 다르면(f1,f2 ≠ f2,f1) 다른 해시 생성
 */
export async function hashFiles(files: File[]): Promise<string> {
  if (files.length === 1) return hashFile(files[0]);
  const hashes = await Promise.all(files.map(hashFile));
  const combined = new TextEncoder().encode(hashes.join("|"));
  return digestHex(combined.buffer as ArrayBuffer);
}

/** 텍스트 입력 해시 (앞뒤 공백 정규화 후) */
export async function hashText(text: string): Promise<string> {
  const normalized = text.trim().replace(/\s+/g, " ");
  const encoded = new TextEncoder().encode(normalized);
  return digestHex(encoded.buffer as ArrayBuffer);
}
