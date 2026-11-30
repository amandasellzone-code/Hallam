import { Capacitor } from '@capacitor/core';
import { Camera, CameraResultType, CameraSource, type Photo } from '@capacitor/camera';

type CaptureOptions = {
  source?: CameraSource;
  quality?: number;
  width?: number;
  height?: number;
};

export const isNativeCameraAvailable = () => Capacitor.isNativePlatform();

export async function captureImageDataUrl(options: CaptureOptions = {}): Promise<string | null> {
  const photo: Photo = await Camera.getPhoto({
    quality: options.quality ?? 72,
    width: options.width ?? 1200,
    height: options.height ?? 1200,
    allowEditing: false,
    resultType: CameraResultType.DataUrl,
    source: options.source ?? CameraSource.Prompt,
    saveToGallery: false,
    correctOrientation: true,
  });

  return photo.dataUrl || null;
}

export async function captureImageFile(options: CaptureOptions = {}): Promise<File | null> {
  const dataUrl = await captureImageDataUrl(options);
  if (!dataUrl) return null;

  const response = await fetch(dataUrl);
  const blob = await response.blob();
  return new File([blob], `marketflow-photo-${Date.now()}.jpg`, { type: blob.type || 'image/jpeg' });
}

export { CameraSource };
