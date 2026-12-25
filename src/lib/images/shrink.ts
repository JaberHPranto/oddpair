/**
 * Shrinks a photo in the browser before upload: longest side at most `max`
 * pixels, re-encoded as JPEG. Re-encoding through a canvas also drops EXIF
 * data, including GPS location.
 */
export async function shrinkImage(
  file: Blob,
  max = 1600,
  quality = 0.85
): Promise<Blob> {
  const bitmap = await createImageBitmap(file, {
    imageOrientation: "from-image",
  });
  const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
  const width = Math.round(bitmap.width * scale);
  const height = Math.round(bitmap.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) {
    throw new Error("Canvas not available");
  }
  context.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  return await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Couldn't encode"))),
      "image/jpeg",
      quality
    );
  });
}
