"use client"
import { useEffect, useState } from "react";
import { Send } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import useT from "@/hooks/useT";
import { formatBytes, type MediaKind } from "@/lib/media";
import { FileIcon } from "./FileBubble";

interface Props {
    /** The file the user just picked. The dialog is open while this is set. */
    file: File | null;
    kind: MediaKind | null;
    onCancel: () => void;
    onSend: () => void;
}

/** Shown right after a photo / video is picked: look at it, then send or cancel. */
const MediaPreviewDialog = ({ file, kind, onCancel, onSend }: Props) => {
    const t = useT();
    const [url, setUrl] = useState<string | null>(null);

    // One local URL per picked file, released when the dialog closes (a video can be large).
    useEffect(() => {
        if (!file) return setUrl(null);
        const objectUrl = URL.createObjectURL(file);
        setUrl(objectUrl);
        return () => URL.revokeObjectURL(objectUrl);
    }, [file]);

    return (
        <Dialog open={!!file} onOpenChange={(open) => { if (!open) onCancel(); }}>
            <DialogContent closeLabel={t("chat.close")} className="max-w-lg lg:max-w-4xl">
                <div className="flex min-w-0 flex-col lg:h-[80vh]">
                    <div className="px-5 pb-3 pt-5 pe-14">
                        <DialogTitle>{t("chat.previewTitle")}</DialogTitle>
                        <DialogDescription className="mt-1.5">{t("chat.previewDesc")}</DialogDescription>
                    </div>

                    <div className={`flex max-h-[55vh] min-h-[10rem] items-center lg:min-h-0 lg:max-h-none lg:flex-1 justify-center ${kind === "file" ? "bg-gray-100" : "bg-black"}`}>
                        {kind === "file" && file && <FileIcon name={file.name} className="h-20 w-20 text-sky-600" />}
                        {url && kind === "video" && (
                            <video src={url} controls playsInline preload="metadata" className="max-h-[55vh] w-full lg:max-h-full lg:h-full" />
                        )}
                        {url && kind === "image" && (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={url} alt={file?.name ?? t("chat.imageAlt")} className="max-h-[55vh] w-full object-contain lg:max-h-full lg:h-full" />
                        )}
                    </div>

                    <div className="flex items-center gap-3 px-5 py-4">
                        <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-medium text-gray-900">{file?.name}</p>
                            <p className="text-xs text-gray-500">{file ? formatBytes(file.size) : ""}</p>
                        </div>
                        <Button type="button" variant="outline" onClick={onCancel}>{t("chat.cancel")}</Button>
                        <Button type="button" onClick={onSend} className="bg-sky-600 text-white hover:bg-sky-700">
                            <Send className="me-1.5 h-4 w-4 rtl-flip" />
                            {t("chat.send")}
                        </Button>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
};

export default MediaPreviewDialog;
