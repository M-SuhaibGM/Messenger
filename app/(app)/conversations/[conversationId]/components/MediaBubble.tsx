"use client"
import { memo, useState } from "react";
import clsx from "clsx";
import { AlertCircle, Film, ImageOff, Loader2, Play, X } from "lucide-react";
import useT from "@/hooks/useT";
import type { OutgoingMeta } from "@/hooks/useOutbox";
import { thumbUrl, type MediaKind } from "@/lib/media";

interface Props {
    url: string;
    kind: MediaKind;
    /** Present while the message is still being sent (or failed to send). */
    outgoing?: OutgoingMeta;
    onOpen: () => void;
    onCancel: () => void;
}

/** A photo or video inside a chat bubble: a fixed-size thumbnail (no layout jump while it loads) that opens the viewer. */
const MediaBubble = ({ url, kind, outgoing, onOpen, onCancel }: Props) => {
    const t = useT();
    const [broken, setBroken] = useState(false);
    const local = url.startsWith("blob:");
    const sending = outgoing?.status === "sending";
    const failed = outgoing?.status === "failed";
    const uploading = sending && outgoing.progress < 100;

    return (
        <div className={clsx("relative w-52 overflow-hidden rounded-xl bg-black/10 sm:w-64", kind === "video" ? "aspect-video" : "aspect-square")}>
            <button
                type="button"
                onClick={onOpen}
                disabled={sending || failed}
                aria-label={kind === "video" ? t("chat.playVideo") : t("chat.openPhoto")}
                className="absolute inset-0 block h-full w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white disabled:cursor-default"
            >
                {broken ? (
                    <span className="flex h-full w-full flex-col items-center justify-center gap-1 text-xs opacity-70">
                        {kind === "video" ? <Film className="h-6 w-6" aria-hidden /> : <ImageOff className="h-6 w-6" aria-hidden />}
                        {t("chat.mediaLoadFailed")}
                    </span>
                ) : local && kind === "video" ? (
                    // The first frame of the local file stands in for a thumbnail while it uploads.
                    <video src={`${url}#t=0.1`} muted playsInline preload="metadata" className="h-full w-full object-cover" />
                ) : (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                        src={thumbUrl(url, kind)}
                        alt={kind === "video" ? t("chat.videoAlt") : t("chat.imageAlt")}
                        loading="lazy"
                        decoding="async"
                        onError={() => setBroken(true)}
                        className="h-full w-full object-cover"
                    />
                )}

                {kind === "video" && !sending && !failed && (
                    <span className="absolute inset-0 flex items-center justify-center">
                        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-black/55 text-white shadow-md transition group-hover/bubble:bg-black/70">
                            <Play className="h-6 w-6 translate-x-0.5 fill-current rtl-flip" aria-hidden />
                        </span>
                    </span>
                )}
            </button>

            {sending && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/45 text-white" role="status" aria-label={t("chat.sending")}>
                    {uploading ? (
                        <div className="relative flex h-14 w-14 items-center justify-center">
                            <svg viewBox="0 0 36 36" className="absolute inset-0 -rotate-90" aria-hidden>
                                <circle cx="18" cy="18" r="16" fill="none" stroke="currentColor" strokeOpacity="0.3" strokeWidth="3" />
                                <circle
                                    cx="18" cy="18" r="16" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round"
                                    strokeDasharray={100.5} strokeDashoffset={100.5 - (100.5 * outgoing.progress) / 100}
                                    className="transition-[stroke-dashoffset] duration-200"
                                />
                            </svg>
                            <button type="button" onClick={onCancel} aria-label={t("chat.cancelUpload")} title={t("chat.cancelUpload")} className="rounded-full p-1.5 hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white">
                                <X className="h-5 w-5" />
                            </button>
                        </div>
                    ) : (
                        <Loader2 className="h-8 w-8 animate-spin" aria-hidden />
                    )}
                    {uploading && <span className="absolute bottom-2 start-2 rounded-full bg-black/50 px-2 py-0.5 text-[11px] font-medium tabular-nums">{outgoing.progress}%</span>}
                </div>
            )}

            {failed && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/55 text-white" role="alert">
                    <AlertCircle className="h-9 w-9 text-red-300" aria-hidden />
                </div>
            )}
        </div>
    );
};

export default memo(MediaBubble);
