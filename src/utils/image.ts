import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { storage, isFirebaseConfigured } from '../firebase';

export async function compressImageToDataUrl(
  file: File,
  maxWidth = 640,
  maxHeight = 640,
  quality = 0.78
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file'));
      img.onload = () => {
        let { width, height } = img;
        const ratio = Math.min(maxWidth / width, maxHeight / height, 1);
        width = Math.round(width * ratio);
        height = Math.round(height * ratio);

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas context unavailable'));
          return;
        }
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

function dataUrlToBlob(dataUrl: string): Blob {
  const arr = dataUrl.split(',');
  const mimeMatch = arr[0].match(/:(.*?);/);
  const mime = mimeMatch ? mimeMatch[1] : 'image/jpeg';
  const bstr = atob(arr[1]);
  let n = bstr.length;
  const u8arr = new Uint8Array(n);
  while (n--) {
    u8arr[n] = bstr.charCodeAt(n);
  }
  return new Blob([u8arr], { type: mime });
}

/**
 * Compresses image on the client and uploads to Firebase Storage when available.
 * Falls back cleanly to a compact JPEG data URL (under Firestore safe limits)
 * if Storage rules/bucket are unavailable on a fresh Spark setup.
 */
export async function uploadOrEncodeImage(
  file: File,
  folderPath: string,
  options?: { maxWidth?: number; maxHeight?: number; quality?: number; maxDataUrlLength?: number }
): Promise<string> {
  const maxWidth = options?.maxWidth ?? 640;
  const maxHeight = options?.maxHeight ?? 640;
  const quality = options?.quality ?? 0.76;
  const maxLen = options?.maxDataUrlLength ?? 280000;

  let dataUrl = await compressImageToDataUrl(file, maxWidth, maxHeight, quality);

  // Tighten compression if still above Firestore-safe threshold
  if (dataUrl.length > maxLen) {
    dataUrl = await compressImageToDataUrl(file, 480, 480, 0.62);
  }
  if (dataUrl.length > maxLen) {
    dataUrl = await compressImageToDataUrl(file, 360, 360, 0.5);
  }

  if (isFirebaseConfigured && storage) {
    try {
      const safeName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
      const storageRef = ref(storage, `${folderPath}/${safeName}`);
      const blob = dataUrlToBlob(dataUrl);
      // Race with short timeout so unavailable Storage buckets never stall the user form
      const uploadPromise = (async () => {
        await uploadBytes(storageRef, blob, { contentType: 'image/jpeg' });
        return getDownloadURL(storageRef);
      })();
      const timeoutPromise = new Promise<string>((_, reject) =>
        setTimeout(() => reject(new Error('Storage timeout')), 4500)
      );
      return await Promise.race([uploadPromise, timeoutPromise]);
    } catch {
      return dataUrl;
    }
  }

  return dataUrl;
}
