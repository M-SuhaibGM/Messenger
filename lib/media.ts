/** Helpers for photos and videos in chat. Media is stored on Cloudinary; a message keeps just its URL in `image`. */

export type MediaKind = 'image' | 'video'

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024
export const MAX_VIDEO_BYTES = 20 * 1024 * 1024

export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
export const VIDEO_TYPES = ['video/mp4', 'video/webm', 'video/quicktime']
export const MEDIA_ACCEPT = [...IMAGE_TYPES, ...VIDEO_TYPES].join(',')

/** Which kind of media a picked file is, or null if it is neither a supported image nor video. */
export const fileKind = (file: File): MediaKind | null =>
    IMAGE_TYPES.includes(file.type) ? 'image' : VIDEO_TYPES.includes(file.type) ? 'video' : null

export const maxBytes = (kind: MediaKind) => (kind === 'video' ? MAX_VIDEO_BYTES : MAX_IMAGE_BYTES)

export const formatBytes = (bytes: number) =>
    bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / (1024 * 1024)).toFixed(1)} MB`

const isCloudinary = (url: string) => url.startsWith('https://res.cloudinary.com/')

/** Videos live under `/video/upload/` on Cloudinary. Everything else (including older messages) is a photo. */
export const urlKind = (url: string): MediaKind => (url.includes('/video/upload/') ? 'video' : 'image')

/** Inserts a delivery transformation right after `/upload/` (no-op for non-Cloudinary URLs, e.g. a local preview). */
const transform = (url: string, t: string) => (isCloudinary(url) ? url.replace('/upload/', `/upload/${t}/`) : url)

/** Small, optimized thumbnail shown in the chat bubble (a still frame for videos). */
export const thumbUrl = (url: string, kind: MediaKind) => {
    if (!isCloudinary(url)) return url
    if (kind === 'video') return transform(url, 'so_0,c_fill,w_512,h_512,q_auto,f_jpg').replace(/\.[a-z0-9]+$/i, '.jpg')
    return transform(url, 'c_limit,w_512,h_512,q_auto,f_auto')
}

/** Large version for the viewer. Videos play the original file (`.mov` is delivered as MP4 so every browser can play it). */
export const viewUrl = (url: string, kind: MediaKind) => {
    if (kind === 'video') return url.replace(/\.mov$/i, '.mp4')
    return transform(url, 'c_limit,w_1600,q_auto,f_auto')
}

/** Cloudinary's `fl_attachment` makes the browser download the file instead of opening it (works cross-origin). */
export const downloadUrl = (url: string) => transform(url, 'fl_attachment')
