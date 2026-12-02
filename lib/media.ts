/** Helpers for photos and videos in chat. Media is stored on Cloudinary; a message keeps just its URL in `image`. */

export type MediaKind = 'image' | 'video' | 'file' | 'audio'

// Cloudinary free plan limits: images 10 MB, videos 100 MB, other files 10 MB.
export const MAX_IMAGE_BYTES = 10 * 1024 * 1024
export const MAX_VIDEO_BYTES = 100 * 1024 * 1024
export const MAX_FILE_BYTES = 10 * 1024 * 1024
/** Voice messages (Opus, ~3 KB/s) are far below this even at the 5 minute limit. */
export const MAX_VOICE_SECONDS = 5 * 60

export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
export const VIDEO_TYPES = ['video/mp4', 'video/webm', 'video/quicktime']
export const MEDIA_ACCEPT = [...IMAGE_TYPES, ...VIDEO_TYPES].join(',')
/** Documents are recognised by extension (browsers report an empty or odd type for some, like .rar). */
export const DOC_EXTENSIONS = ['.pdf', '.doc', '.docx', '.xls', '.xlsx', '.ppt', '.pptx', '.txt', '.csv', '.zip', '.rar']
export const DOC_ACCEPT = DOC_EXTENSIONS.join(',')

/** Which kind a picked file is (photo, video or document), or null if it is not supported. */
export const fileKind = (file: File): MediaKind | null =>
    IMAGE_TYPES.includes(file.type) ? 'image'
        : VIDEO_TYPES.includes(file.type) ? 'video'
            : DOC_EXTENSIONS.some((ext) => file.name.toLowerCase().endsWith(ext)) ? 'file'
                : null

export const maxBytes = (kind: MediaKind) => (kind === 'video' ? MAX_VIDEO_BYTES : kind === 'file' ? MAX_FILE_BYTES : MAX_IMAGE_BYTES)

export const formatBytes = (bytes: number) =>
    bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / (1024 * 1024)).toFixed(1)} MB`

/** 75 seconds -> "1:15" */
export const formatDuration = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`

const isCloudinary =(url: string) => url.startsWith('https://res.cloudinary.com/')

/**
 * Videos live under `/video/upload/` and documents under `/raw/upload/` on Cloudinary. Voice messages are uploaded as
 * "video" too, but into the `messenger/voice` folder. Everything else (including older messages) is a photo.
 */
export const urlKind = (url: string): MediaKind =>
    url.includes('/video/upload/') ? (url.includes('/messenger/voice/') ? 'audio' : 'video') : url.includes('/raw/upload/') ? 'file' : 'image'

/** Inserts a delivery transformation right after `/upload/` (no-op for non-Cloudinary URLs, e.g. a local preview). */
const transform = (url: string, t: string) => (isCloudinary(url) ? url.replace('/upload/', `/upload/${t}/`) : url)

/**
 * Small, optimized thumbnail shown in the chat bubble (a still frame for videos).
 * The transformations must match `EAGER` in backend/src/lib/cloudinary.ts exactly so the thumbnail is pre-built at upload.
 * Photos use a fixed `f_webp` (not `f_auto`, which is a different file per browser and can't be pre-built).
 */
export const thumbUrl = (url: string, kind: MediaKind) => {
    if (!isCloudinary(url)) return url
    if (kind === 'video') return transform(url, 'so_0,c_fill,w_512,h_512,q_auto,f_jpg').replace(/\.[a-z0-9]+$/i, '.jpg')
    return transform(url, 'c_limit,w_512,h_512,q_auto,f_webp')
}

/** Small face-cropped avatar at `px` CSS pixels (requested at 2x for sharp retina screens). Non-Cloudinary URLs (e.g. Google) are unchanged. */
export const avatarUrl = (url: string, px: number) => transform(url, `c_fill,g_face,w_${px * 2},h_${px * 2},q_auto,f_auto`)

/** Large version for the viewer. Videos play the original file (`.mov` is delivered as MP4 so every browser can play it). */
export const viewUrl = (url: string, kind: MediaKind) => {
    if (kind === 'video') return url.replace(/\.mov$/i, '.mp4')
    return transform(url, 'c_limit,w_1600,q_auto,f_auto')
}

/** Cloudinary's `fl_attachment` makes the browser download the file instead of opening it (works cross-origin). */
export const downloadUrl = (url: string) => transform(url, 'fl_attachment')
