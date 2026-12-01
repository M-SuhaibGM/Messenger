"use client"
import { memo, useMemo, useRef, useState } from "react";
import { AlertCircle, Loader2, Pause, Play, X } from "lucide-react";
import useT from "@/hooks/useT";
import type { OutgoingMeta } from "@/hooks/useOutbox";
import { formatDuration } from "@/lib/media";

interface Props {
    url: string;
    /** Length in seconds (a recorded WebM can't report it itself). */
    duration?: number | null;
    /** Present while the message is still being sent (or failed to send). */
    outgoing?: OutgoingMeta;
    onCancel: () => void;
}

const BARS = 34;

/** We don't have the real amplitudes, so draw a stable pseudo-random waveform from the URL. */
const waveform = (seed: string) => {
    let h = 0;
    for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
    return Array.from({ length: BARS }, () => {
        h = (h * 1664525 + 1013904223) >>> 0;
        return 20 + (h % 80);
    });
};

/** A voice message inside a chat bubble: play / pause, progress and length. While it is being sent it plays from the local recording. */
const VoiceBubble = ({ url, duration, outgoing, onCancel }: Props) => {
    const t = useT();
    const audio = useRef<HTMLAudioElement>(null);
    const [playing, setPlaying] = useState(false);
    const [time, setTime] = useState(0);
    const sending = outgoing?.status === "sending";
    const failed = outgoing?.status === "failed";
    const uploading = sending && outgoing.progress < 100;
    const total = duration ?? 0;
    const bars = useMemo(() => waveform(url), [url]);
    const progress = total ? Math.min(1, time / total) : 0;

    const seek = (e: React.MouseEvent<HTMLDivElement>) => {
        const el = audio.current;
        if (!el || !total) return;
        const rect = e.currentTarget.getBoundingClientRect();
        const ratio = (e.clientX - rect.left) / rect.width;
        el.currentTime = Math.max(0, Math.min(1, e.currentTarget.dir === "rtl" ? 1 - ratio : ratio)) * total;
        setTime(el.currentTime);
    };

    const toggle = () => {
        const el = audio.current;
        if (!el) return;
        if (el.paused) void el.play();
        else el.pause();
    };

    return (
        <div className="flex w-60 items-center gap-3 px-1.5 pb-4 pt-1.5 sm:w-72">
            <button
                type="button"
                onClick={toggle}
                aria-label={playing ? t("chat.voicePause") : t("chat.voicePlay")}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-black/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
                {playing ? <Pause className="h-5 w-5" aria-hidden /> : <Play className="h-5 w-5 rtl-flip" aria-hidden />}
            </button>
            <div className="relative min-w-0 flex-1">
                <div onClick={seek} className="relative flex h-7 cursor-pointer items-center gap-[2px]">
                    {bars.map((height, i) => (
                        <span
                            key={i}
                            className={`min-w-0 max-w-[3px] flex-1 rounded-full bg-current ${i / BARS < progress ? "opacity-100" : "opacity-40"}`}
                            style={{ height: `${height}%` }}
                        />
                    ))}
                    <span
                        aria-hidden
                        className="pointer-events-none absolute top-1/2 h-3 w-3 -translate-y-1/2 rounded-full bg-sky-300 shadow"
                        style={{ insetInlineStart: `calc(${progress * 100}% - ${progress * 12}px)` }}
                    />
                </div>
                <span className="absolute start-0 top-full block text-xs tabular-nums opacity-70">
                    {formatDuration(playing || time ? time : total)}
                    {uploading && ` · ${outgoing.progress}%`}
                </span>
            </div>
            {uploading ? (
                <button type="button" onClick={onCancel} aria-label={t("chat.cancelUpload")} title={t("chat.cancelUpload")} className="shrink-0 rounded-full p-1.5 hover:bg-black/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white">
                    <X className="h-5 w-5" />
                </button>
            ) : sending ? (
                <Loader2 className="h-5 w-5 shrink-0 animate-spin" role="status" aria-label={t("chat.sending")} />
            ) : failed ? (
                <AlertCircle className="h-5 w-5 shrink-0 text-red-300" role="alert" />
            ) : null}
            <audio
                ref={audio}
                src={url}
                preload="metadata"
                onPlay={() => setPlaying(true)}
                onPause={() => setPlaying(false)}
                onEnded={() => { setPlaying(false); setTime(0); }}
                onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
            />
        </div>
    );
};

export default memo(VoiceBubble);
