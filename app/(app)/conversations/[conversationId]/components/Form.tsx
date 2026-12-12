"use client"
import { useEffect, useRef, useState } from "react";
import { FieldValues, SubmitHandler, useForm } from 'react-hook-form'
import { HiPaperAirplane } from "react-icons/hi";
import { Check, FileText, Image as ImageIcon, Loader2, Mic, Paperclip, Pencil, Reply, Trash2, X } from "lucide-react";
import toast from "react-hot-toast";
import useConversation from "@/hooks/useConversation"
import useOutbox from "@/hooks/useOutbox";
import useComposer from "@/hooks/useComposer";
import { useAuth } from "@/context/AuthContext";
import useT from "@/hooks/useT";
import { snippet, toPreview } from "@/lib/chat";
import { editMessage } from "@/lib/socket";
import { cancelUpload, sendMedia, sendText, sendVoice, startUpload } from "@/lib/outgoing";
import { uploadApi } from "@/lib/api";
import { DOC_ACCEPT, fileKind, formatDuration, MEDIA_ACCEPT, maxBytes } from "@/lib/media";
import useVoiceRecorder from "@/hooks/useVoiceRecorder";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import MessageInput from "./MessageInput";
import MediaPreviewDialog from "./MediaPreviewDialog";

const Form = () => {
    const t = useT();
    const { conversationId } = useConversation();
    const { user } = useAuth();
    // One photo / video is sent at a time: the attach button waits while one is on its way (voice messages don't wait).
    const uploading = useOutbox((s) => Object.values(s.meta).some((m) => m && m.kind !== 'text' && m.kind !== 'audio' && m.status === 'sending'))
    const target = useComposer((s) => s.targets[conversationId])
    const setTarget = useComposer((s) => s.setTarget)
    const mediaRef = useRef<HTMLInputElement>(null)
    const docRef = useRef<HTMLInputElement>(null)
    const [picked, setPicked] = useState<File | null>(null)
    const pickedKind = picked ? fileKind(picked) : null

    const {
        register,
        handleSubmit,
        setValue,
        setFocus,
        watch,
    } = useForm<FieldValues>({
        defaultValues: {
            message: ""
        }
    })

    const targetId = target?.message.id
    const targetMode = target?.mode
    // Starting a reply / edit puts the cursor in the box (editing also loads the old text).
    useEffect(() => {
        if (!targetId || !targetMode) return
        if (targetMode === 'edit') setValue('message', useComposer.getState().targets[conversationId]?.message.body ?? '')
        setFocus('message')
    }, [targetId, targetMode, conversationId, setValue, setFocus])

    const cancelTarget = () => {
        if (targetMode === 'edit') setValue('message', '')
        setTarget(conversationId, undefined)
    }

    const onSubmit: SubmitHandler<FieldValues> = (data) => {
        const body = (data.message ?? '').trim()
        if (!body || !user) return

        if (target?.mode === 'edit') {
            const { message } = target
            setValue('message', '')
            setTarget(conversationId, undefined)
            if (body !== message.body) {
                editMessage(message.id, body).catch((error: Error) => toast.error(error.message || t('chat.actionFailed')))
            }
            return
        }

        const reply = target?.mode === 'reply' ? target.message : undefined
        setValue('message', '', { shouldValidate: true })
        setTarget(conversationId, undefined)

        // Shows the message right away (as "sending"); it turns into the real one when the server confirms it.
        sendText(conversationId, user, body, reply)
    }

    const onPickFile = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        e.target.value = '' // allow picking the same file again
        if (!file) return
        if (uploading) return void toast.error(t('chat.uploadBusy'))
        const kind = fileKind(file)
        if (!kind) return void toast.error(t('chat.chooseMedia'))
        if (file.size > maxBytes(kind)) return void toast.error(t(kind === 'video' ? 'chat.videoTooLarge' : kind === 'file' ? 'chat.fileTooLarge' : 'chat.photoTooLarge'))
        startUpload(file) // compress + upload while the user looks at the preview; Send then goes out at once
        setPicked(file)
    }

    const confirmSend = (fileToSend: File, transformation?: string) => {
        if (!picked || !pickedKind || !user) return
        if (fileToSend !== picked || transformation) cancelUpload(picked)
        const reply = target?.mode === 'reply' ? target.message : undefined
        sendMedia(conversationId, user, fileToSend, pickedKind, reply, transformation)
        if (reply) setTarget(conversationId, undefined)
        setPicked(null)
    }

    const cancelPicked = () => {
        if (picked) cancelUpload(picked)
        setPicked(null)
    }

    // Stopping a recording sends it straight away: the bubble appears at once and the upload starts.
    const voice = useVoiceRecorder((file, seconds) => {
        if (!user) return
        const reply = target?.mode === 'reply' ? target.message : undefined
        sendVoice(conversationId, user, file, seconds, reply)
        if (reply) setTarget(conversationId, undefined)
    })
    const recording = voice.seconds !== null

    const isEdit = target?.mode === 'edit'

    return (
        <div className="w-full border-t bg-white">
            {target && (
                <div className="flex items-center gap-3 px-4 pt-3">
                    <div className="flex min-w-0 flex-1 items-center gap-2 rounded-lg border-s-4 border-sky-600 bg-gray-100 px-3 py-2">
                        {isEdit ? <Pencil className="h-4 w-4 shrink-0 text-sky-600" aria-hidden /> : <Reply className="h-4 w-4 shrink-0 text-sky-600 rtl-flip" aria-hidden />}
                        <div className="min-w-0 flex-1 text-xs">
                            <p className="truncate font-semibold text-sky-700">
                                {isEdit
                                    ? t('chat.editingMessage')
                                    : t('chat.replyingTo', { name: target.message.senderId === user?.id ? t('chat.you') : (target.message.sender?.name ?? '') })}
                            </p>
                            <p className="truncate text-gray-600">{snippet(target.message, t)}</p>
                        </div>
                    </div>
                    <button type="button" onClick={cancelTarget} aria-label={t('chat.cancel')} title={`${t('chat.cancel')} (Esc)`} className="rounded-full p-1.5 text-gray-500 transition hover:bg-gray-100">
                        <X className="h-5 w-5" />
                    </button>
                </div>
            )}
            <div className="flex w-full items-center gap-2 px-4 py-4 lg:gap-4">
                <input ref={mediaRef} type="file" accept={MEDIA_ACCEPT} className="hidden" onChange={onPickFile} />
                <input ref={docRef} type="file" accept={DOC_ACCEPT} className="hidden" onChange={onPickFile} />
                {!isEdit && !recording && (
                    <DropdownMenu onOpenChange={(open) => { if (open) { uploadApi.prefetchSign('image'); uploadApi.prefetchSign('video') } }}>
                        <DropdownMenuTrigger asChild>
                            <button type="button" disabled={uploading} aria-label={t("chat.attach")} title={uploading ? t("chat.uploadBusy") : t("chat.attach")} className="disabled:opacity-50">
                                {uploading
                                    ? <Loader2 size={30} className="text-sky-600 animate-spin" />
                                    : <Paperclip size={28} className="text-sky-600 cursor-pointer hover:text-sky-700 transition" />}
                            </button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="start" side="top" className="w-auto min-w-48">
                            <DropdownMenuItem onSelect={() => mediaRef.current?.click()}><ImageIcon />{t("chat.attachMedia")}</DropdownMenuItem>
                            <DropdownMenuItem onSelect={() => docRef.current?.click()}><FileText />{t("chat.attachDocument")}</DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                )}
                {recording && (
                    <div className="flex w-full items-center gap-3">
                        <button type="button" onClick={() => voice.stop(false)} aria-label={t('chat.voiceDiscard')} title={t('chat.voiceDiscard')} className="rounded-full p-2 text-gray-500 transition hover:bg-gray-100">
                            <Trash2 size={22} />
                        </button>
                        <span className="flex flex-1 items-center gap-2 tabular-nums text-gray-700" role="timer">
                            <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-red-500" aria-hidden />
                            {formatDuration(voice.seconds ?? 0)}
                        </span>
                        <button type="button" onClick={() => voice.stop(true)} aria-label={t('chat.voiceSend')} title={t('chat.voiceSend')} className="rounded-full p-2 bg-sky-600 cursor-pointer hover:bg-sky-700 transition">
                            <HiPaperAirplane size={18} className="text-white rotate-90 rtl:-rotate-90" />
                        </button>
                    </div>
                )}
                {/* Hidden (not removed) while recording, so a half-written message is still there afterwards. */}
                <form
                    onSubmit={handleSubmit(onSubmit)}
                    onKeyDown={(e) => { if (e.key === 'Escape' && target) cancelTarget() }}
                    className={recording ? "hidden" : "flex items-center gap-2 lg:gap-4 w-full"}
                >
                    <MessageInput
                        id='message'
                        register={register}
                        required
                        length={(watch('message') ?? '').length}
                        placeholder={t("chat.writeMessage")}
                    />
                    {(watch('message') ?? '').length === 0 && !isEdit ? (
                        // Nothing typed: the send button becomes a microphone (the keys keep the two buttons apart, so a tap can't submit the form).
                        <button key="mic" type="button" onClick={voice.start} aria-label={t('chat.voiceRecord')} title={t('chat.voiceRecord')} className="rounded-full p-2 bg-sky-600 cursor-pointer hover:bg-sky-700 transition">
                            <Mic size={18} className="text-white" />
                        </button>
                    ) : (
                        <button
                            key="send"
                            className="rounded-full p-2 bg-sky-600 cursor-pointer hover:bg-sky-700 transition"
                            type="submit"
                            aria-label={isEdit ? t('chat.saveEdit') : undefined}
                        >
                            {isEdit
                                ? <Check size={18} className="text-white" />
                                : <HiPaperAirplane size={18} className="text-white rotate-90 rtl:-rotate-90" />}
                        </button>
                    )}
                </form>
            </div>
            <MediaPreviewDialog file={picked} kind={pickedKind} onCancel={cancelPicked} onSend={confirmSend} />
        </div>
    )
}

export default Form
