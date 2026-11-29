"use client"
import { useRef, useState } from "react";
import { FieldValues, SubmitHandler, useForm } from 'react-hook-form'
import { HiPhoto } from "react-icons/hi2";
import { HiPaperAirplane } from "react-icons/hi";
import { Loader2 } from "lucide-react";
import toast from "react-hot-toast";
import useConversation from "@/hooks/useConversation"
import useOutbox from "@/hooks/useOutbox";
import { useAuth } from "@/context/AuthContext";
import useT from "@/hooks/useT";
import { getErrorMessage, uploadApi } from "@/lib/api";
import { sendMessage } from "@/lib/socket";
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
    const fileRef = useRef<HTMLInputElement>(null)
    const [uploading, setUploading] = useState(false)

    const {
        register,
        handleSubmit,
        setValue,
    } = useForm<FieldValues>({
        defaultValues: {
            message: ""
        }
    })

    const onSubmit: SubmitHandler<FieldValues> = (data) => {
        const body = (data.message ?? '').trim()
        if (!body || !user) return
        setValue('message', '', { shouldValidate: true })

        // Show the message right away; swap in the real one when the server acknowledges it.
        const tempId = `temp-${Date.now()}-${Math.random().toString(36).slice(2)}`
        addPending(conversationId, {
            id: tempId,
            body,
            image: null,
            createdAt: new Date().toISOString(),
            seenIds: [],
            seen: [],
            conversationId,
            senderId: user.id,
            sender: user,
        } satisfies FullMessageType)

        sendMessage({ conversationId, body })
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

        setUploading(true)
        try {
            const url = await uploadApi.image(file)
            const message = await sendMessage({ conversationId, image: url })
            resolve(conversationId, 'none', message)
        } catch (error) {
            toast.error(getErrorMessage(error, t('chat.imageFailed')))
        } finally {
            setUploading(false)
        }
    }

    return (
        <div
            className="py-4 px-4 bg-white border-t flex items-center gap-2 lg:gap-4 w-full"
        >
            <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="hidden" onChange={onPickImage} />
            <button type="button" onClick={() => fileRef.current?.click()} disabled={uploading} aria-label={t("chat.sendImage")} className="disabled:opacity-50">
                {uploading
                    ? <Loader2 size={30} className="text-sky-700 animate-spin" />
                    : <HiPhoto size={30} className="text-sky-700 cursor-pointer hover:text-sky-600 transition" />}
            </button>
            <form onSubmit={handleSubmit(onSubmit)} className="flex items-center gap-2 lg:gap-4 w-full">
                <MessageInput
                    id='message'
                    register={register}
                    required
                    placeholder={t("chat.writeMessage")}
                />
                <button className="rounded-full p-2 bg-sky-500 cursor-pointer hover:bg-sky-600 transition" type="submit">
                    <HiPaperAirplane size={18}   className="text-white rotate-90 rtl:-rotate-90" />
                </button>
            </form>
        </div>
    )
}

export default Form
