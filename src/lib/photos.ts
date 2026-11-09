/**
 * معالجة صور العداد: اختيار الصورة من الكاميرا أو الملفات ثم ضغطها
 * قبل حفظها مع المشوار — عشان المساحة تفضل صغيرة والرقم يفضل واضح.
 * كل ده بيحصل محليًا على الجهاز — مفيش أي صورة بتترفع لأي سيرفر.
 */

/** أقصى بعد للصورة (الطول أو العرض) بالبكسل */
const MAX_DIM = 1280;
/** جودة ضغط JPEG */
const QUALITY = 0.75;
/** لو الصورة لسه كبيرة بعد الضغط بنجّم الجودة أكتر */
const FALLBACK_QUALITY = 0.5;
/** حد أقصى لحجم الـ data URL المخزنة (تقريبًا 3.5 ميجا نص) */
const MAX_DATA_URL_LENGTH = 3_500_000;

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("read-failed"));
    reader.readAsDataURL(file);
  });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("decode-failed"));
    img.src = src;
  });
}

/**
 * ضغط صورة العداد: تصغير لأقصى 1280px وتحويلها JPEG.
 * بترجع data URL جاهزة للتخزين مع السجل.
 */
export async function compressImage(file: File): Promise<string> {
  if (!file.type.startsWith("image/")) throw new Error("not-image");
  const original = await readAsDataUrl(file);
  let img: HTMLImageElement;
  try {
    img = await loadImage(original);
  } catch {
    // لو المتصفح مش قادر يفك الصورة (نوع غريب) نرجّع الأصلية لو في الحد المسموح
    if (original.length <= MAX_DATA_URL_LENGTH) return original;
    throw new Error("decode-failed");
  }
  const scale = Math.min(1, MAX_DIM / Math.max(img.width, img.height));
  const w = Math.max(1, Math.round(img.width * scale));
  const h = Math.max(1, Math.round(img.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    if (original.length <= MAX_DATA_URL_LENGTH) return original;
    throw new Error("canvas-failed");
  }
  ctx.drawImage(img, 0, 0, w, h);
  const out = canvas.toDataURL("image/jpeg", QUALITY);
  if (out.length > MAX_DATA_URL_LENGTH) {
    return canvas.toDataURL("image/jpeg", FALLBACK_QUALITY);
  }
  return out;
}
