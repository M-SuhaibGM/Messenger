"use client"
import { useEffect, useRef, useState } from "react";
import { FieldValues, SubmitHandler, useForm } from 'react-hook-form'
import { HiPhoto } from "react-icons/hi2";
import { HiPaperAirplane } from "react-icons/hi";
import { Check, Loader2, Pencil, Reply, X } from "lucide-react";
import toast from "react-hot-toast";
import useConversation from "@/hooks/useConversation"
import useOutbox from "@/hooks/useOutbox";
import useComposer from "@/hooks/useComposer";
import { useAuth } from "@/context/AuthContext";
import useT from "@/hooks/useT";
import { getErrorMessage, uploadApi } from "@/lib/api";
import { snippet, toPreview } from "@/lib/chat";
import { editMessage, sendMessage } from "@/lib/socket";
import { FullMessageType } from "@/types/index";
import MessageInput from "./MessageInput";

const MAX_IMAGE_BYTES = 5 * 1024 * 1024

const Form = () => {
    const t = useT();
    const { conversationId } = useConversation();
    const { user } = useAuth();
    const addPending = useOutbox((s) => s.addPending)
    const resolve = useOutbox((s) => s.resolve)
    const fail = useOutbox((s) => s.fail)
    const target = useComposer((s) => s.targets[conversationId])
    const setTarget = useComposer((s) => s.setTarget)
    const fileRef = useRef<HTMLInputElement>(null)
    const [uploading, setUploading] = useState(false)

    const {
        register,
        handleSubmit,
        setValue,
        setFocus,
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

        // Show the message right away; swap in the real one when the server acknowledges it.
        const tempId = `temp-${Date.now()}-${Math.random().toString(36).slice(2)}`
        addPending(conversationId, {
            id: tempId,
            body,
            image: null,
            createdAt: new Date().toISOString(),
            editedAt: null,
            deletedAt: null,
            reactions: [],
            replyToId: reply?.id ?? null,
            replyTo: reply ? toPreview(reply) : null,
            seenIds: [],
            seen: [],
            conversationId,
            senderId: user.id,
            sender: user,
        } satisfies FullMessageType)

        sendMessage({ conversationId, body, replyToId: reply?.id })
            .then((message) => resolve(conversationId, tempId, message))
            .catch((error: Error) => {
                fail(conversationId, tempId)
                toast.error(error.message || t('chat.messageFailed'))
            })
    }

    const onPickImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        e.target.value = '' // allow picking the same file again
        if (!file) return
        if (!file.type.startsWith('image/')) return void toast.error(t('common.chooseImage'))
        if (file.size > MAX_IMAGE_BYTES) return void toast.error(t('common.imageTooLarge'))

        const reply = target?.mode === 'reply' ? target.message : undefined
        setUploading(true)
        try {
            const url = await uploadApi.image(file)
            const message = await sendMessage({ conversationId, image: url, replyToId: reply?.id })
            resolve(conversationId, 'none', message)
            if (reply) setTarget(conversationId, undefined)
        } catch (error) {
            toast.error(getErrorMessage(error, t('chat.imageFailed')))
        } finally {
            setUploading(false)
        }
    }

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
                <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="hidden" onChange={onPickImage} />
                {!isEdit && (
                    <button type="button" onClick={() => fileRef.current?.click()} disabled={uploading} aria-label={t("chat.sendImage")} className="disabled:opacity-50">
                        {uploading
                            ? <Loader2 size={30} className="text-sky-600 animate-spin" />
                            : <HiPhoto size={30} className="text-sky-600 cursor-pointer hover:text-sky-700 transition" />}
                    </button>
                )}
                <form
                    onSubmit={handleSubmit(onSubmit)}
                    onKeyDown={(e) => { if (e.key === 'Escape' && target) cancelTarget() }}
                    className="flex items-center gap-2 lg:gap-4 w-full"
                >
                    <MessageInput
                        id='message'
                        register={register}
                        required
                        placeholder={t("chat.writeMessage")}
                    />
                    <button
                        className="rounded-full p-2 bg-sky-600 cursor-pointer hover:bg-sky-700 transition"
                        type="submit"
                        aria-label={isEdit ? t('chat.saveEdit') : undefined}
                    >
                        {isEdit
                            ? <Check size={18} className="text-white" />
                            : <HiPaperAirplane size={18} className="text-white rotate-90 rtl:-rotate-90" />}
                    </button>
                </form>
            </div>
        </div>
    )
}

export default Form
