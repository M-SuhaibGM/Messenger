"use client"
import { memo, useRef, useState } from "react";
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

    const toggle = () => {
        const el = audio.current;
        if (!el) return;
        if (el.paused) void el.play();
        else el.pause();
    };

    return (
        <div className="flex w-56 items-center gap-3 p-1.5 sm:w-64">
            <button
                type="button"
                onClick={toggle}
                aria-label={playing ? t("chat.voicePause") : t("chat.voicePlay")}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-black/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
                {playing ? <Pause className="h-5 w-5" aria-hidden /> : <Play className="h-5 w-5 rtl-flip" aria-hidden />}
            </button>
            <div className="min-w-0 flex-1">
                <div className="h-1.5 overflow-hidden rounded-full bg-black/15">
                    <div className="h-full rounded-full bg-current" style={{ width: `${total ? Math.min(100, (time / total) * 100) : 0}%` }} />
                </div>
                <span className="mt-1 block text-xs tabular-nums opacity-70">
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
