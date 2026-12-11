/**
 * Center-crops and compresses an image or video frame into a 160x160 JPEG
 * avatar data URL suitable for WebSocket sync and localStorage caching.
 */
export function compressAvatarSource(
  source: HTMLVideoElement | HTMLImageElement,
  naturalWidth: number,
  naturalHeight: number,
): string {
  const size = 160;
  const srcW = Math.max(1, naturalWidth);
  const srcH = Math.max(1, naturalHeight);
  const cropSize = Math.min(srcW, srcH);
  const sx = Math.floor((srcW - cropSize) / 2);
  const sy = Math.floor((srcH - cropSize) / 2);

  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas unavailable');
  }
  ctx.drawImage(source, sx, sy, cropSize, cropSize, 0, 0, size, size);
  return canvas.toDataURL('image/jpeg', 0.8);
}

/**
 * Reads an image File and returns a compressed 160x160 square JPEG data URL.
 */
export function readAvatarFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        try {
          resolve(compressAvatarSource(img, img.naturalWidth, img.naturalHeight));
        } catch (err) {
          reject(err);
        }
      };
      img.onerror = () => reject(new Error('Invalid image file'));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
}
