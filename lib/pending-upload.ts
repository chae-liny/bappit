export interface PendingUpload {
  recipeId: string;
  inputType: "image" | "text";
  files?: File[];
  previewUrls?: string[];
  text?: string;
}

let _pending: PendingUpload | null = null;

export function setPendingUpload(data: PendingUpload): void {
  if (_pending?.previewUrls) {
    _pending.previewUrls.forEach((url) => URL.revokeObjectURL(url));
  }
  _pending = data;
}

export function getPendingUpload(): PendingUpload | null {
  return _pending;
}

export function clearPendingUpload(): void {
  if (_pending?.previewUrls) {
    _pending.previewUrls.forEach((url) => URL.revokeObjectURL(url));
  }
  _pending = null;
}
