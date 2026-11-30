"use client"
import { memo } from "react";
import { AlertCircle, Download, FileArchive, FileSpreadsheet, FileText, Loader2, X } from "lucide-react";
import useT from "@/hooks/useT";
import type { OutgoingMeta } from "@/hooks/useOutbox";
import { formatBytes } from "@/lib/media";

/** An icon that matches the file type (archive, spreadsheet, or a plain document). */
export const FileIcon = ({ name, className }: { name: string; className?: string }) => {
    const ext = name.toLowerCase().split(".").pop();
    const Icon = ext === "zip" || ext === "rar" ? FileArchive : ext === "xls" || ext === "xlsx" || ext === "csv" ? FileSpreadsheet : FileText;
    return <Icon className={className} aria-hidden />;
};

interface Props {
    url: string;
    name: string;
    size?: number | null;
    /** Present while the message is still being sent (or failed to send). */
    outgoing?: OutgoingMeta;
    onCancel: () => void;
}

/** Saves the file under its original name (the stored name is random); falls back to opening it in a new tab. */
const download = async (url: string, name: string) => {
    try {
        const res = await fetch(url);
        if (!res.ok) throw new Error("download failed");
        const link = document.createElement("a");
        link.href = URL.createObjectURL(await res.blob());
        link.download = name;
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    } catch {
        window.open(url, "_blank", "noopener");
    }
};

/** A document (PDF, ZIP, ...) inside a chat bubble: icon, name, size, and a button that downloads it. */
const FileBubble = ({ url, name, size, outgoing, onCancel }: Props) => {
    const t = useT();
    const sending = outgoing?.status === "sending";
    const failed = outgoing?.status === "failed";
    const uploading = sending && outgoing.progress < 100;

    return (
        <div className="flex w-56 items-center gap-3 p-1.5 sm:w-64">
            <button
                type="button"
                onClick={() => download(url, name)}
                disabled={sending || failed}
                aria-label={t("chat.openFile")}
                title={t("chat.openFile")}
                className="flex min-w-0 flex-1 items-center gap-3 rounded-lg text-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white disabled:cursor-default"
            >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-black/10">
                    <FileIcon name={name} className="h-6 w-6" />
                </span>
                <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{name}</span>
                    <span className="block text-xs tabular-nums opacity-70">
                        {size != null && formatBytes(size)}
                        {uploading && ` · ${outgoing.progress}%`}
                    </span>
                </span>
            </button>
            {uploading ? (
                <button type="button" onClick={onCancel} aria-label={t("chat.cancelUpload")} title={t("chat.cancelUpload")} className="shrink-0 rounded-full p-1.5 hover:bg-black/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white">
                    <X className="h-5 w-5" />
                </button>
            ) : sending ? (
                <Loader2 className="h-5 w-5 shrink-0 animate-spin" role="status" aria-label={t("chat.sending")} />
            ) : failed ? (
                <AlertCircle className="h-5 w-5 shrink-0 text-red-300" role="alert" />
            ) : (
                <Download className="h-5 w-5 shrink-0 opacity-70" aria-hidden />
            )}
        </div>
    );
};

export default memo(FileBubble);
