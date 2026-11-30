const MAX_EDGE = 1600
const SKIP_BELOW_BYTES = 300 * 1024

/**
 * Shrinks a photo before upload: long edge <= 1600 px, WebP at quality 0.8, EXIF rotation applied.
 * Returns the original file for GIFs, small files, or when anything goes wrong (e.g. a format the browser can't decode).
 */
export async function compressImage(file: File): Promise<File> {
    if (file.type === 'image/gif' || file.size < SKIP_BELOW_BYTES) return file
    try {
        const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
        const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height))
        const canvas = document.createElement('canvas')
        canvas.width = Math.round(bitmap.width * scale)
        canvas.height = Math.round(bitmap.height * scale)
        canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
        bitmap.close()
        const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/webp', 0.8))
        // Some browsers silently return PNG when they can't encode WebP.
        if (!blob || blob.type !== 'image/webp' || blob.size >= file.size) return file
        return new File([blob], file.name.replace(/\.[^.]+$/, '') + '.webp', { type: 'image/webp' })
    } catch {
        return file
    }
}
