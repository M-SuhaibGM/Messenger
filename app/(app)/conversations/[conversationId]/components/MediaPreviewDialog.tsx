"use client"
import { useEffect, useMemo, useRef, useState } from "react";
import { Check, Crop, Loader2, RotateCcw, Send, Smile, Trash2, Type, Volume2, VolumeX } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import useT from "@/hooks/useT";
import { formatBytes, type MediaKind } from "@/lib/media";
import { FileIcon } from "./FileBubble";
import EmojiPickerDialog from "./EmojiPickerDialog";
import CropOverlay, { CropRect, fitAspectCrop, FULL_CROP, isCropped } from "./CropOverlay";

interface Props {
    /** The file the user just picked. The dialog is open while this is set. */
    file: File | null;
    kind: MediaKind | null;
    onCancel: () => void;
    onSend: (file: File, transformation?: string) => void;
}

type TextOverlay = {
    id: string;
    type: "text";
    text: string;
    color: string;
    bg: boolean;
    x: number;
    y: number;
    scale: number;
};

type EmojiOverlay = {
    id: string;
    type: "emoji";
    emoji: string;
    x: number;
    y: number;
    scale: number;
};

type OverlayItem = TextOverlay | EmojiOverlay;

const TEXT_COLORS = ["#ffffff", "#000000", "#ef4444", "#f59e0b", "#22c55e", "#0ea5e9", "#8b5cf6", "#ec4899"];
const MAX_EXPORT_EDGE = 1600;
const newId = () => Math.random().toString(36).slice(2, 10);
const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

function drawRoundedRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
    const radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + w, y, x + w, y + h, radius);
    ctx.arcTo(x + w, y + h, x, y + h, radius);
    ctx.arcTo(x, y + h, x, y, radius);
    ctx.arcTo(x, y, x + w, y, radius);
    ctx.closePath();
}

async function renderCroppedPreview(file: File, crop: CropRect): Promise<string> {
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    try {
        const sx = Math.round(crop.x * bitmap.width);
        const sy = Math.round(crop.y * bitmap.height);
        const sw = Math.max(1, Math.round(crop.w * bitmap.width));
        const sh = Math.max(1, Math.round(crop.h * bitmap.height));
        const scale = Math.min(1, 1200 / Math.max(sw, sh));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(sw * scale));
        canvas.height = Math.max(1, Math.round(sh * scale));
        canvas.getContext("2d")!.drawImage(bitmap, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
        const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
        if (!blob) throw new Error("Preview failed");
        return URL.createObjectURL(blob);
    } finally {
        bitmap.close();
    }
}

async function renderEditedImage(file: File, crop: CropRect, overlays: OverlayItem[]): Promise<File> {
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    try {
        const sx = Math.round(crop.x * bitmap.width);
        const sy = Math.round(crop.y * bitmap.height);
        const sw = Math.max(1, Math.round(crop.w * bitmap.width));
        const sh = Math.max(1, Math.round(crop.h * bitmap.height));
        const scale = Math.min(1, MAX_EXPORT_EDGE / Math.max(sw, sh));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(sw * scale));
        canvas.height = Math.max(1, Math.round(sh * scale));
        const ctx = canvas.getContext("2d")!;
        ctx.drawImage(bitmap, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);

        const minSide = Math.min(canvas.width, canvas.height);

        for (const item of overlays) {
            const cx = item.x * canvas.width;
            const cy = item.y * canvas.height;
            const px = Math.max(12, item.scale * minSide);

            if (item.type === "emoji") {
                ctx.save();
                ctx.font = `${px}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;
                ctx.textAlign = "center";
                ctx.textBaseline = "middle";
                ctx.fillText(item.emoji, cx, cy);
                ctx.restore();
                continue;
            }

            const text = item.text.trim();
            if (!text) continue;

            ctx.save();
            ctx.font = `700 ${px}px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            const lines = text.split("\n");
            const lineHeight = px * 1.25;
            const maxLineWidth = Math.max(...lines.map((line) => ctx.measureText(line).width));
            const totalHeight = lines.length * lineHeight;

            if (item.bg) {
                const padX = px * 0.45;
                const padY = px * 0.25;
                ctx.fillStyle = item.color === "#000000" ? "rgba(255,255,255,0.88)" : "rgba(0,0,0,0.68)";
                drawRoundedRect(
                    ctx,
                    cx - maxLineWidth / 2 - padX,
                    cy - totalHeight / 2 - padY,
                    maxLineWidth + padX * 2,
                    totalHeight + padY * 2,
                    px * 0.3,
                );
                ctx.fill();
            } else {
                ctx.shadowColor = item.color === "#000000" ? "rgba(255,255,255,0.7)" : "rgba(0,0,0,0.75)";
                ctx.shadowBlur = Math.max(3, px * 0.14);
            }

            ctx.fillStyle = item.color;
            const startY = cy - ((lines.length - 1) * lineHeight) / 2;
            lines.forEach((line, idx) => {
                ctx.fillText(line, cx, startY + idx * lineHeight);
            });
            ctx.restore();
        }

        const webpBlob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", 0.85));
        const blob = webpBlob && webpBlob.type === "image/webp"
            ? webpBlob
            : await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
        if (!blob) return file;
        const ext = blob.type === "image/webp" ? ".webp" : ".png";
        return new File([blob], file.name.replace(/\.[^.]+$/, "") + ext, { type: blob.type });
    } finally {
        bitmap.close();
    }
}

/** Shown right after a photo / video is picked: crop, annotate (text/emojis), mute video, then send or cancel. */
const MediaPreviewDialog = ({ file, kind, onCancel, onSend }: Props) => {
    const t = useT();
    const [url, setUrl] = useState<string | null>(null);
    const [croppedUrl, setCroppedUrl] = useState<string | null>(null);
    const [mediaSize, setMediaSize] = useState<{ width: number; height: number } | null>(null);

    // Shared crop state (image & video)
    const [cropMode, setCropMode] = useState(false);
    const [crop, setCrop] = useState<CropRect>(FULL_CROP);
    const [appliedCrop, setAppliedCrop] = useState<CropRect>(FULL_CROP);
    const [aspectLock, setAspectLock] = useState<number | null>(null);

    // Image overlays (text & emojis)
    const [overlays, setOverlays] = useState<OverlayItem[]>([]);
    const [selectedId, setSelectedId] = useState<string | null>(null);
    const [emojiOpen, setEmojiOpen] = useState(false);
    const [exporting, setExporting] = useState(false);

    // Video mute state
    const [videoMuted, setVideoMuted] = useState(false);

    const frameRef = useRef<HTMLDivElement>(null);
    const textInputRef = useRef<HTMLInputElement>(null);
    const [frameSize, setFrameSize] = useState({ width: 0, height: 0 });
    const dragOverlayRef = useRef<{
        id: string;
        startX: number;
        startY: number;
        origX: number;
        origY: number;
        rect: DOMRect;
    } | null>(null);

    // Reset all editor state whenever a new file is opened.
    useEffect(() => {
        setCropMode(false);
        setCrop(FULL_CROP);
        setAppliedCrop(FULL_CROP);
        setAspectLock(null);
        setOverlays([]);
        setSelectedId(null);
        setEmojiOpen(false);
        setVideoMuted(false);
        setMediaSize(null);
        setExporting(false);

        if (!file) return setUrl(null);
        const objectUrl = URL.createObjectURL(file);
        setUrl(objectUrl);
        return () => URL.revokeObjectURL(objectUrl);
    }, [file]);

    // Render cropped image preview whenever an image crop is applied and crop mode is closed.
    useEffect(() => {
        if (!file || kind !== "image" || cropMode || !isCropped(appliedCrop)) {
            setCroppedUrl(null);
            return;
        }
        let cancelled = false;
        let created: string | null = null;
        renderCroppedPreview(file, appliedCrop)
            .then((nextUrl) => {
                if (cancelled) {
                    URL.revokeObjectURL(nextUrl);
                    return;
                }
                created = nextUrl;
                setCroppedUrl(nextUrl);
            })
            .catch(() => {
                if (!cancelled) setCroppedUrl(null);
            });
        return () => {
            cancelled = true;
            if (created) URL.revokeObjectURL(created);
        };
    }, [file, kind, cropMode, appliedCrop]);

    // Keep track of the rendered media frame size so overlay font sizes scale proportionally.
    useEffect(() => {
        const el = frameRef.current;
        if (!el) return;
        const update = () => setFrameSize({ width: el.clientWidth, height: el.clientHeight });
        update();
        const ro = new ResizeObserver(update);
        ro.observe(el);
        return () => ro.disconnect();
    }, [url, croppedUrl, cropMode, kind]);

    const selectedOverlay = useMemo(
        () => overlays.find((o) => o.id === selectedId) ?? null,
        [overlays, selectedId],
    );

    const mediaAspect = mediaSize && mediaSize.height > 0 ? mediaSize.width / mediaSize.height : 1;
    const minFrameSide = Math.min(frameSize.width || 300, frameSize.height || 300);

    const openCrop = () => {
        setSelectedId(null);
        if (kind === "image") setCrop(appliedCrop);
        setCropMode(true);
    };

    const doneCrop = () => {
        if (kind === "image") setAppliedCrop(crop);
        setCropMode(false);
    };

    const resetCrop = () => {
        setCrop(FULL_CROP);
        setAspectLock(null);
        if (kind === "image") setAppliedCrop(FULL_CROP);
    };

    const selectAspect = (ratio: number | null) => {
        setAspectLock(ratio);
        setCrop(ratio ? fitAspectCrop(mediaAspect, ratio) : FULL_CROP);
    };

    const addText = () => {
        if (cropMode) doneCrop();
        const item: TextOverlay = {
            id: newId(),
            type: "text",
            text: "",
            color: "#ffffff",
            bg: true,
            x: 0.5,
            y: 0.5,
            scale: 0.08,
        };
        setOverlays((prev) => [...prev, item]);
        setSelectedId(item.id);
        setTimeout(() => textInputRef.current?.focus(), 0);
    };

    const addEmoji = (emoji: string) => {
        if (cropMode) doneCrop();
        const item: EmojiOverlay = {
            id: newId(),
            type: "emoji",
            emoji,
            x: 0.5,
            y: 0.5,
            scale: 0.14,
        };
        setOverlays((prev) => [...prev, item]);
        setSelectedId(item.id);
        setEmojiOpen(false);
    };

    const updateOverlay = (id: string, patch: Partial<OverlayItem>) => {
        setOverlays((prev) => prev.map((item) => (item.id === id ? ({ ...item, ...patch } as OverlayItem) : item)));
    };

    const removeOverlay = (id: string) => {
        setOverlays((prev) => prev.filter((item) => item.id !== id));
        if (selectedId === id) setSelectedId(null);
    };

    const startOverlayDrag = (item: OverlayItem) => (e: React.PointerEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setSelectedId(item.id);
        const rect = frameRef.current?.getBoundingClientRect();
        if (!rect || rect.width === 0 || rect.height === 0) return;
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
        dragOverlayRef.current = {
            id: item.id,
            startX: e.clientX,
            startY: e.clientY,
            origX: item.x,
            origY: item.y,
            rect,
        };
    };

    const moveOverlayDrag = (e: React.PointerEvent) => {
        const drag = dragOverlayRef.current;
        if (!drag) return;
        const dx = (e.clientX - drag.startX) / drag.rect.width;
        const dy = (e.clientY - drag.startY) / drag.rect.height;
        updateOverlay(drag.id, {
            x: clamp(drag.origX + dx, 0.05, 0.95),
            y: clamp(drag.origY + dy, 0.05, 0.95),
        });
    };

    const endOverlayDrag = () => {
        dragOverlayRef.current = null;
    };

    const handleSend = async () => {
        if (!file || !kind || exporting) return;

        if (kind === "image") {
            const effectiveCrop = cropMode ? crop : appliedCrop;
            const validOverlays = overlays.filter((o) => o.type === "emoji" || o.text.trim().length > 0);
            if (!isCropped(effectiveCrop) && validOverlays.length === 0) {
                onSend(file);
                return;
            }
            setExporting(true);
            try {
                const edited = await renderEditedImage(file, effectiveCrop, validOverlays);
                onSend(edited);
            } finally {
                setExporting(false);
            }
            return;
        }

        if (kind === "video") {
            const parts: string[] = [];
            if (isCropped(crop) && mediaSize) {
                const px = Math.max(0, Math.round(crop.x * mediaSize.width));
                const py = Math.max(0, Math.round(crop.y * mediaSize.height));
                const pw = Math.max(2, Math.min(mediaSize.width - px, Math.round(crop.w * mediaSize.width)));
                const ph = Math.max(2, Math.min(mediaSize.height - py, Math.round(crop.h * mediaSize.height)));
                parts.push(`c_crop,g_north_west,x_${px},y_${py},w_${pw},h_${ph}`);
            }
            if (videoMuted) parts.push("ac_none");
            onSend(file, parts.length > 0 ? parts.join(",") : undefined);
            return;
        }

        onSend(file);
    };

    const displayImageSrc = croppedUrl ?? url;
    const aspectOptions: { label: string; ratio: number | null }[] = [
        { label: t("media.aspectFree"), ratio: null },
        { label: t("media.aspectSquare"), ratio: 1 },
        { label: t("media.aspectFourThree"), ratio: 4 / 3 },
        { label: t("media.aspectSixteenNine"), ratio: 16 / 9 },
    ];

    return (
        <Dialog open={!!file} onOpenChange={(open) => { if (!open) onCancel(); }}>
            <DialogContent closeLabel={t("chat.close")} className="max-w-lg lg:max-w-4xl">
                <div className="flex min-w-0 flex-col lg:h-[85vh]">
                    <div className="flex flex-wrap items-center justify-between gap-2 px-5 pb-3 pt-5 pe-14">
                        <div>
                            <DialogTitle>{t("chat.previewTitle")}</DialogTitle>
                            <DialogDescription className="mt-1">{t("chat.previewDesc")}</DialogDescription>
                        </div>

                        {(kind === "image" || kind === "video") && (
                            <div className="flex flex-wrap items-center gap-1.5">
                                <Button
                                    type="button"
                                    size="sm"
                                    variant={cropMode ? "default" : "outline"}
                                    onClick={() => (cropMode ? doneCrop() : openCrop())}
                                >
                                    {cropMode ? <Check className="me-1.5 h-4 w-4" /> : <Crop className="me-1.5 h-4 w-4" />}
                                    {cropMode ? t("media.done") : t("media.crop")}
                                </Button>

                                {kind === "image" && (
                                    <>
                                        <Button type="button" size="sm" variant="outline" onClick={addText}>
                                            <Type className="me-1.5 h-4 w-4" />
                                            {t("media.addText")}
                                        </Button>
                                        <Button type="button" size="sm" variant="outline" onClick={() => setEmojiOpen(true)}>
                                            <Smile className="me-1.5 h-4 w-4" />
                                            {t("media.addEmoji")}
                                        </Button>
                                    </>
                                )}

                                {kind === "video" && (
                                    <Button
                                        type="button"
                                        size="sm"
                                        variant={videoMuted ? "destructive" : "outline"}
                                        onClick={() => setVideoMuted((m) => !m)}
                                        aria-pressed={videoMuted}
                                    >
                                        {videoMuted ? <VolumeX className="me-1.5 h-4 w-4" /> : <Volume2 className="me-1.5 h-4 w-4" />}
                                        {videoMuted ? t("media.muted") : t("media.mute")}
                                    </Button>
                                )}
                            </div>
                        )}
                    </div>

                    {/* Crop sub-toolbar */}
                    {cropMode && (kind === "image" || kind === "video") && (
                        <div className="flex flex-wrap items-center justify-between gap-2 border-t bg-gray-50 px-5 py-2">
                            <div className="flex flex-wrap items-center gap-1">
                                {aspectOptions.map((opt) => (
                                    <button
                                        key={opt.label}
                                        type="button"
                                        onClick={() => selectAspect(opt.ratio)}
                                        className={`rounded-md px-2.5 py-1 text-xs font-medium transition ${
                                            aspectLock === opt.ratio
                                                ? "bg-sky-600 text-white"
                                                : "bg-white text-gray-700 ring-1 ring-gray-200 hover:bg-gray-100"
                                        }`}
                                    >
                                        {opt.label}
                                    </button>
                                ))}
                            </div>
                            <Button type="button" size="sm" variant="ghost" onClick={resetCrop} className="h-7 px-2 text-xs">
                                <RotateCcw className="me-1 h-3.5 w-3.5" />
                                {t("media.reset")}
                            </Button>
                        </div>
                    )}

                    {/* Selected text / emoji sub-toolbar */}
                    {!cropMode && selectedOverlay && kind === "image" && (
                        <div className="flex flex-wrap items-center gap-2 border-t bg-gray-50 px-5 py-2">
                            {selectedOverlay.type === "text" && (
                                <>
                                    <input
                                        ref={textInputRef}
                                        type="text"
                                        value={selectedOverlay.text}
                                        onChange={(e) => updateOverlay(selectedOverlay.id, { text: e.target.value })}
                                        placeholder={t("media.textPlaceholder")}
                                        aria-label={t("media.addText")}
                                        className="h-8 min-w-[140px] flex-1 rounded-md border border-gray-300 bg-white px-2.5 text-sm text-gray-900 outline-none focus:border-sky-500"
                                    />
                                    <div className="flex items-center gap-1" role="group" aria-label={t("media.textColor")}>
                                        {TEXT_COLORS.map((color) => (
                                            <button
                                                key={color}
                                                type="button"
                                                onClick={() => updateOverlay(selectedOverlay.id, { color })}
                                                style={{ backgroundColor: color }}
                                                aria-label={color}
                                                className={`h-5 w-5 rounded-full border transition ${
                                                    selectedOverlay.color === color ? "scale-110 ring-2 ring-sky-500 ring-offset-1" : "border-gray-300"
                                                }`}
                                            />
                                        ))}
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => updateOverlay(selectedOverlay.id, { bg: !selectedOverlay.bg })}
                                        className={`rounded-md px-2 py-1 text-xs font-medium ring-1 transition ${
                                            selectedOverlay.bg
                                                ? "bg-gray-900 text-white ring-gray-900"
                                                : "bg-white text-gray-700 ring-gray-300"
                                        }`}
                                    >
                                        {t("media.textBg")}
                                    </button>
                                </>
                            )}

                            <label className="flex items-center gap-1.5 text-xs text-gray-600">
                                <span>{t("media.size")}</span>
                                <input
                                    type="range"
                                    min={selectedOverlay.type === "emoji" ? 0.06 : 0.04}
                                    max={selectedOverlay.type === "emoji" ? 0.25 : 0.16}
                                    step={0.005}
                                    value={selectedOverlay.scale}
                                    onChange={(e) => updateOverlay(selectedOverlay.id, { scale: Number(e.target.value) })}
                                    className="w-20 accent-sky-600"
                                />
                            </label>

                            <Button
                                type="button"
                                size="sm"
                                variant="ghost"
                                onClick={() => removeOverlay(selectedOverlay.id)}
                                aria-label={t("media.deleteItem")}
                                className="h-7 px-2 text-red-600 hover:bg-red-50 hover:text-red-700"
                            >
                                <Trash2 className="h-4 w-4" />
                            </Button>
                        </div>
                    )}

                    {/* Media preview stage */}
                    <div
                        onClick={() => { if (!cropMode) setSelectedId(null); }}
                        className={`flex max-h-[55vh] min-h-[12rem] items-center justify-center overflow-hidden lg:min-h-0 lg:max-h-none lg:flex-1 ${
                            kind === "file" ? "bg-gray-100" : "bg-black"
                        }`}
                    >
                        {kind === "file" && file && <FileIcon name={file.name} className="h-20 w-20 text-sky-600" />}

                        {url && kind === "video" && (
                            <div ref={frameRef} dir="ltr" className="relative inline-block max-w-full">
                                <video
                                    src={url}
                                    controls={!cropMode}
                                    muted={videoMuted}
                                    playsInline
                                    preload="metadata"
                                    onLoadedMetadata={(e) => {
                                        const v = e.currentTarget;
                                        if (v.videoWidth && v.videoHeight) {
                                            setMediaSize({ width: v.videoWidth, height: v.videoHeight });
                                        }
                                    }}
                                    className="block max-h-[50vh] w-auto max-w-full lg:max-h-[58vh]"
                                />
                                {(cropMode || isCropped(crop)) && (
                                    <CropOverlay
                                        crop={crop}
                                        onChange={setCrop}
                                        mediaAspect={mediaAspect}
                                        aspectLock={aspectLock}
                                        interactive={cropMode}
                                    />
                                )}
                            </div>
                        )}

                        {displayImageSrc && kind === "image" && (
                            <div ref={frameRef} dir="ltr" className="relative inline-block max-w-full select-none">
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                    src={displayImageSrc}
                                    alt={file?.name ?? t("chat.imageAlt")}
                                    draggable={false}
                                    onLoad={(e) => {
                                        if (!cropMode && isCropped(appliedCrop)) return;
                                        const img = e.currentTarget;
                                        if (img.naturalWidth && img.naturalHeight) {
                                            setMediaSize({ width: img.naturalWidth, height: img.naturalHeight });
                                        }
                                    }}
                                    className="block max-h-[50vh] w-auto max-w-full lg:max-h-[58vh]"
                                />

                                {cropMode ? (
                                    <CropOverlay
                                        crop={crop}
                                        onChange={setCrop}
                                        mediaAspect={mediaAspect}
                                        aspectLock={aspectLock}
                                        interactive
                                    />
                                ) : (
                                    overlays.map((item) => {
                                        const px = Math.max(12, item.scale * minFrameSide);
                                        const isSelected = selectedId === item.id;
                                        return (
                                            <div
                                                key={item.id}
                                                onPointerDown={startOverlayDrag(item)}
                                                onPointerMove={moveOverlayDrag}
                                                onPointerUp={endOverlayDrag}
                                                onPointerCancel={endOverlayDrag}
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    setSelectedId(item.id);
                                                    if (item.type === "text") setTimeout(() => textInputRef.current?.focus(), 0);
                                                }}
                                                style={{
                                                    left: `${item.x * 100}%`,
                                                    top: `${item.y * 100}%`,
                                                    transform: "translate(-50%, -50%)",
                                                    fontSize: `${px}px`,
                                                    lineHeight: item.type === "emoji" ? 1 : 1.25,
                                                }}
                                                className={`absolute cursor-move touch-none select-none rounded-lg ${
                                                    isSelected ? "ring-2 ring-sky-400 ring-offset-2 ring-offset-black/40" : ""
                                                }`}
                                            >
                                                {item.type === "emoji" ? (
                                                    <span>{item.emoji}</span>
                                                ) : (
                                                    <span
                                                        style={{
                                                            color: item.color,
                                                            backgroundColor: item.bg
                                                                ? item.color === "#000000"
                                                                    ? "rgba(255,255,255,0.88)"
                                                                    : "rgba(0,0,0,0.68)"
                                                                : "transparent",
                                                            textShadow: item.bg
                                                                ? undefined
                                                                : item.color === "#000000"
                                                                  ? "0 1px 4px rgba(255,255,255,0.75)"
                                                                  : "0 1px 4px rgba(0,0,0,0.8)",
                                                        }}
                                                        className="block whitespace-pre rounded-md px-2 py-0.5 text-center font-bold"
                                                    >
                                                        {item.text || t("media.textPlaceholder")}
                                                    </span>
                                                )}
                                            </div>
                                        );
                                    })
                                )}
                            </div>
                        )}
                    </div>

                    <div className="flex items-center gap-3 px-5 py-4">
                        <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-medium text-gray-900">{file?.name}</p>
                            <p className="text-xs text-gray-500">{file ? formatBytes(file.size) : ""}</p>
                        </div>
                        <Button type="button" variant="outline" onClick={onCancel} disabled={exporting}>
                            {t("chat.cancel")}
                        </Button>
                        <Button
                            type="button"
                            onClick={handleSend}
                            disabled={exporting}
                            className="bg-sky-600 text-white hover:bg-sky-700"
                        >
                            {exporting ? (
                                <>
                                    <Loader2 className="me-1.5 h-4 w-4 animate-spin" />
                                    {t("media.processing")}
                                </>
                            ) : (
                                <>
                                    <Send className="me-1.5 h-4 w-4 rtl-flip" />
                                    {t("chat.send")}
                                </>
                            )}
                        </Button>
                    </div>
                </div>

                <EmojiPickerDialog open={emojiOpen} onOpenChange={setEmojiOpen} onPick={addEmoji} />
            </DialogContent>
        </Dialog>
    );
};

export default MediaPreviewDialog;
