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

/** 텍스트 입력 해시 (앞뒤 공백 정규화 후) */
export async function hashText(text: string): Promise<string> {
  const normalized = text.trim().replace(/\s+/g, " ");
  const encoded = new TextEncoder().encode(normalized);
  return digestHex(encoded.buffer as ArrayBuffer);
}
