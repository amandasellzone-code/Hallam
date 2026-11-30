export const IMAGE_UPLOAD_MAX_BYTES = 10 * 1024 * 1024;

export type FileValidationResult = {
  ok: boolean;
  message?: string;
};

export function validateProfileAvatar(file: File | null): FileValidationResult {
  if (!file) return { ok: false, message: 'Please select an image file.' };

  const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
  if (!allowedTypes.includes(file.type)) {
    return { ok: false, message: 'Profile photo must be JPG, PNG, or WEBP.' };
  }

  if (file.size > IMAGE_UPLOAD_MAX_BYTES) {
    return { ok: false, message: 'Profile photo must be under 10 MB.' };
  }

  return { ok: true };
}

export function compressImageToDataUrl(file: File, maxPx = 1200, quality = 0.72): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('Please select an image file.'));
      return;
    }

    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      const ratio = Math.min(maxPx / img.width, maxPx / img.height, 1);
      const width = Math.max(1, Math.round(img.width * ratio));
      const height = Math.max(1, Math.round(img.height * ratio));
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Image compression is not supported on this device.'));
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      resolve(canvas.toDataURL('image/jpeg', quality));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Unable to load this image.'));
    };
    img.src = url;
  });
}

export function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Unable to preview this image.'));
    reader.readAsDataURL(file);
  });
}
