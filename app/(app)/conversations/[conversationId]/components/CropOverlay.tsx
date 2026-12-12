"use client"
import { useRef } from "react";

export interface CropRect {
    /** Normalized [0..1] top-left X, top-left Y, width, height relative to the media frame. */
    x: number;
    y: number;
    w: number;
    h: number;
}

export const FULL_CROP: CropRect = { x: 0, y: 0, w: 1, h: 1 };

export const isCropped = (c: CropRect) =>
    c.x > 0.005 || c.y > 0.005 || c.w < 0.995 || c.h < 0.995;

type Handle = "move" | "nw" | "ne" | "sw" | "se" | "n" | "s" | "e" | "w";

const MIN_SIZE = 0.08;
const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

interface Props {
    crop: CropRect;
    onChange: (next: CropRect) => void;
    /** Natural width / height of the underlying image or video, used to keep pixel aspect ratios accurate. */
    mediaAspect: number;
    /** Desired output pixel aspect ratio (width / height), or null for freeform. */
    aspectLock: number | null;
    /** When false, renders a passive preview mask without blocking pointer events (e.g. video controls). */
    interactive?: boolean;
}

/**
 * Computes a crop rectangle centred inside the frame matching `targetPixelAspect`.
 */
export function fitAspectCrop(mediaAspect: number, targetPixelAspect: number): CropRect {
    if (!mediaAspect || !targetPixelAspect) return FULL_CROP;
    // Normalized ratio: (w * mediaAspect) / h = targetPixelAspect  =>  w / h = targetPixelAspect / mediaAspect
    const normRatio = targetPixelAspect / mediaAspect;
    if (normRatio >= 1) {
        const w = 1;
        const h = clamp(1 / normRatio, MIN_SIZE, 1);
        return { x: 0, y: (1 - h) / 2, w, h };
    }
    const h = 1;
    const w = clamp(normRatio, MIN_SIZE, 1);
    return { x: (1 - w) / 2, y: 0, w, h };
}

/** Draggable crop box with 8 resize handles and rule-of-thirds guides. */
const CropOverlay = ({ crop, onChange, mediaAspect, aspectLock, interactive = true }: Props) => {
    const boxRef = useRef<HTMLDivElement>(null);
    const dragRef = useRef<{
        handle: Handle;
        startX: number;
        startY: number;
        startCrop: CropRect;
        rect: DOMRect;
    } | null>(null);

    const startDrag = (handle: Handle) => (e: React.PointerEvent) => {
        if (!interactive) return;
        e.preventDefault();
        e.stopPropagation();
        const rect = boxRef.current?.getBoundingClientRect();
        if (!rect || rect.width === 0 || rect.height === 0) return;
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
        dragRef.current = { handle, startX: e.clientX, startY: e.clientY, startCrop: crop, rect };
    };

    const onMove = (e: React.PointerEvent) => {
        const drag = dragRef.current;
        if (!drag) return;
        const dx = (e.clientX - drag.startX) / drag.rect.width;
        const dy = (e.clientY - drag.startY) / drag.rect.height;
        const s = drag.startCrop;

        if (drag.handle === "move") {
            onChange({
                ...s,
                x: clamp(s.x + dx, 0, 1 - s.w),
                y: clamp(s.y + dy, 0, 1 - s.h),
            });
            return;
        }

        let left = s.x;
        let top = s.y;
        let right = s.x + s.w;
        let bottom = s.y + s.h;

        if (drag.handle.includes("w")) left = clamp(s.x + dx, 0, right - MIN_SIZE);
        if (drag.handle.includes("e")) right = clamp(s.x + s.w + dx, left + MIN_SIZE, 1);
        if (drag.handle.includes("n")) top = clamp(s.y + dy, 0, bottom - MIN_SIZE);
        if (drag.handle.includes("s")) bottom = clamp(s.y + s.h + dy, top + MIN_SIZE, 1);

        let w = right - left;
        let h = bottom - top;

        if (aspectLock && mediaAspect > 0) {
            const normRatio = aspectLock / mediaAspect;
            const adjustWidth = drag.handle === "n" || drag.handle === "s";
            if (adjustWidth) {
                w = h * normRatio;
                if (left + w > 1) {
                    w = 1 - left;
                    h = w / normRatio;
                }
            } else {
                h = w / normRatio;
                if (drag.handle.includes("n")) {
                    top = bottom - h;
                    if (top < 0) {
                        top = 0;
                        h = bottom;
                        w = h * normRatio;
                        if (drag.handle.includes("w")) left = right - w;
                    }
                } else if (top + h > 1) {
                    h = 1 - top;
                    w = h * normRatio;
                    if (drag.handle.includes("w")) left = right - w;
                }
            }
            if (w < MIN_SIZE || h < MIN_SIZE) return;
        }

        onChange({ x: left, y: top, w, h });
    };

    const endDrag = () => {
        dragRef.current = null;
    };

    const handles: { key: Handle; className: string }[] = [
        { key: "nw", className: "-top-1.5 -start-1.5 cursor-nwse-resize" },
        { key: "ne", className: "-top-1.5 -end-1.5 cursor-nesw-resize" },
        { key: "sw", className: "-bottom-1.5 -start-1.5 cursor-nesw-resize" },
        { key: "se", className: "-bottom-1.5 -end-1.5 cursor-nwse-resize" },
        { key: "n", className: "-top-1.5 start-1/2 -translate-x-1/2 cursor-ns-resize" },
        { key: "s", className: "-bottom-1.5 start-1/2 -translate-x-1/2 cursor-ns-resize" },
        { key: "w", className: "top-1/2 -start-1.5 -translate-y-1/2 cursor-ew-resize" },
        { key: "e", className: "top-1/2 -end-1.5 -translate-y-1/2 cursor-ew-resize" },
    ];

    return (
        <div
            ref={boxRef}
            className={`absolute inset-0 overflow-hidden ${interactive ? "touch-none" : "pointer-events-none"}`}
        >
            <div
                onPointerDown={startDrag("move")}
                onPointerMove={onMove}
                onPointerUp={endDrag}
                onPointerCancel={endDrag}
                style={{
                    left: `${crop.x * 100}%`,
                    top: `${crop.y * 100}%`,
                    width: `${crop.w * 100}%`,
                    height: `${crop.h * 100}%`,
                    boxShadow: "0 0 0 9999px rgba(0, 0, 0, 0.58)",
                }}
                className={`absolute border-2 border-white ${interactive ? "cursor-move" : ""}`}
            >
                {/* Rule-of-thirds guide lines */}
                {interactive && (
                    <>
                        <span className="pointer-events-none absolute inset-y-0 left-1/3 w-px bg-white/35" />
                        <span className="pointer-events-none absolute inset-y-0 left-2/3 w-px bg-white/35" />
                        <span className="pointer-events-none absolute inset-x-0 top-1/3 h-px bg-white/35" />
                        <span className="pointer-events-none absolute inset-x-0 top-2/3 h-px bg-white/35" />
                        {handles.map(({ key, className }) => (
                            <span
                                key={key}
                                onPointerDown={startDrag(key)}
                                onPointerMove={onMove}
                                onPointerUp={endDrag}
                                onPointerCancel={endDrag}
                                className={`absolute h-3.5 w-3.5 rounded-full border border-black/40 bg-white shadow ${className}`}
                            />
                        ))}
                    </>
                )}
            </div>
        </div>
    );
};

export default CropOverlay;
