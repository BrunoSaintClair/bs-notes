const MAX_SIDE = 1600;
const QUALITY = 0.82;

/** Reduz fotos e capturas antes do envio. Formatos animados ou vetoriais seguem intactos. */
export async function compressImage(file: File): Promise<File> {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) return file;

  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();

    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", QUALITY));
    if (!blob || blob.size >= file.size) return file;
    // Navegadores sem suporte a WebP devolvem PNG: o tipo real vem do blob
    return new File([blob], file.name, { type: blob.type });
  } catch {
    return file;
  }
}
