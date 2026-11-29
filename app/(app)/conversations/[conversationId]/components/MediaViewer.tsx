"use client"
import { useState } from "react";
import { Download, ImageOff } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import useT from "@/hooks/useT";
import { downloadUrl, viewUrl, type MediaKind } from "@/lib/media";

interface Props {
    url: string;
    kind: MediaKind;
    open: boolean;
    onClose: () => void;
}

/** Full-size photo or playable video in a popup, with a download button. */
const MediaViewer = ({ url, kind, open, onClose }: Props) => {
    const t = useT();
    const [failed, setFailed] = useState(false);

    return (
        <Dialog open={open} onOpenChange={(next) => { if (!next) { setFailed(false); onClose(); } }}>
            <DialogContent closeLabel={t("chat.close")} className="max-w-3xl gap-0 border-0 bg-black text-white">
                <DialogTitle className="sr-only">{kind === "video" ? t("chat.videoAlt") : t("chat.imageAlt")}</DialogTitle>
                <DialogDescription className="sr-only">{t("chat.download")}</DialogDescription>

                <div className="flex max-h-[75vh] min-h-[12rem] items-center justify-center">
                    {failed ? (
                        <div className="flex flex-col items-center gap-2 p-10 text-sm text-gray-300">
                            <ImageOff className="h-8 w-8" aria-hidden />
                            {t("chat.mediaLoadFailed")}
                        </div>
                    ) : kind === "video" ? (
                        <video
                            src={viewUrl(url, kind)}
                            controls
                            autoPlay
                            playsInline
                            preload="auto"
                            onError={() => setFailed(true)}
                            className="max-h-[75vh] w-full"
                        />
                    ) : (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                            src={viewUrl(url, kind)}
                            alt={t("chat.imageAlt")}
                            decoding="async"
                            onError={() => setFailed(true)}
                            className="max-h-[75vh] w-full object-contain"
                        />
                    )}
                </div>

                <div className="flex justify-end px-4 py-3">
                    <a
                        href={downloadUrl(url)}
                        download
                        className="inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-2 text-sm font-medium text-white transition hover:bg-white/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                    >
                        <Download className="h-4 w-4" aria-hidden />
                        {t("chat.download")}
                    </a>
                </div>
            </DialogContent>
        </Dialog>
    );
};

export default MediaViewer;
