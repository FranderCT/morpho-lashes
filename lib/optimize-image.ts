/** Lado más largo de la foto ya optimizada: sobra para el carrusel en pantallas de alta densidad. */
const MAX_SIDE = 1600;
const QUALITY = 0.82;

function toBlob(canvas: HTMLCanvasElement, type: string) {
  return new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, QUALITY));
}

/**
 * Solo navegador: reduce y recomprime una foto antes de subirla, así el original puede pesar
 * lo que sea sin chocar con el límite por petición. Genera WebP, o JPEG si el navegador no
 * sabe crear WebP (Safari). Respeta la orientación EXIF y descarta el resto de metadatos.
 * Lanza si el navegador no puede leer el archivo.
 */
export async function optimizeImage(file: File): Promise<File> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  try {
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Canvas no disponible");
    context.imageSmoothingQuality = "high";
    const draw = () => context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    draw();

    let blob = await toBlob(canvas, "image/webp");
    if (blob?.type !== "image/webp") {
      // JPEG no tiene transparencia: sin fondo blanco saldría negro.
      context.fillStyle = "#fff";
      context.fillRect(0, 0, canvas.width, canvas.height);
      draw();
      blob = await toBlob(canvas, "image/jpeg");
    }
    if (!blob) throw new Error("No se pudo comprimir la imagen");

    const extension = blob.type === "image/webp" ? "webp" : "jpg";
    const baseName = file.name.replace(/\.[^.]+$/, "");
    return new File([blob], `${baseName}.${extension}`, { type: blob.type });
  } finally {
    bitmap.close();
  }
}
