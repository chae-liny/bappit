"use client";

/** 이메일·한국 전화번호 마스킹 */
export function maskPersonalInfo(text: string): string {
  return text
    .replace(/\b[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}\b/g, "[email]")
    .replace(/\b(01[016789])[-.\s]?(\d{3,4})[-.\s]?(\d{4})\b/g, "[phone]");
}

/**
 * UTF-8 바이트 기준 255 이하 청크로 분할.
 * 한글·이모지 경계를 보존하므로 깨짐 없음.
 * 분할 프로퍼티 키: baseKey, baseKey_part_02, baseKey_part_03, ...
 */
export function splitTextForMixpanel(
  maskedText: string,
  baseKey: string
): Record<string, unknown> {
  const encoder = new TextEncoder();
  const bytes = encoder.encode(maskedText);

  if (bytes.length <= 255) {
    return { [baseKey]: maskedText, text_part_count: 1, is_text_split: false };
  }

  const parts: string[] = [];
  let remaining = maskedText;

  while (remaining.length > 0) {
    let chunk = "";
    let byteCount = 0;
    for (const char of remaining) {
      const charBytes = encoder.encode(char).length;
      if (byteCount + charBytes > 255) break;
      chunk += char;
      byteCount += charBytes;
    }
    if (!chunk) break;
    parts.push(chunk);
    remaining = remaining.slice(chunk.length);
  }

  const result: Record<string, unknown> = {};
  parts.forEach((part, i) => {
    const key =
      i === 0 ? baseKey : `${baseKey}_part_${String(i + 1).padStart(2, "0")}`;
    result[key] = part;
  });
  result.text_part_count = parts.length;
  result.is_text_split = parts.length > 1;
  return result;
}

/** 트림 → 마스킹 → 분할. 빈 텍스트는 빈 객체 반환 */
export function prepareTextForMixpanel(
  rawText: string,
  baseKey: string
): Record<string, unknown> {
  const trimmed = rawText.trim();
  if (!trimmed) return {};
  return splitTextForMixpanel(maskPersonalInfo(trimmed), baseKey);
}
