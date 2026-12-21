export interface PendingUpload {
  recipeId: string;
  journeyId: string;
  inputType: "image" | "text" | "sample";
  files?: File[];
  previewUrls?: string[];
  text?: string;
  sampleImagePath?: string; // only for inputType === "sample"
}

let _pending: PendingUpload | null = null;

export function setPendingUpload(data: PendingUpload): void {
  if (_pending?.inputType !== "sample" && _pending?.previewUrls) {
    _pending.previewUrls.forEach((url) => URL.revokeObjectURL(url));
  }
  _pending = data;
}

export function getPendingUpload(): PendingUpload | null {
  return _pending;
}

export function clearPendingUpload(): void {
  if (_pending?.inputType !== "sample" && _pending?.previewUrls) {
    _pending.previewUrls.forEach((url) => URL.revokeObjectURL(url));
  }
  _pending = null;
}
