"use client"

import { ClipboardEvent } from "react";
import { FieldValues, UseFormRegister } from "react-hook-form";
import toast from "react-hot-toast";
import useT from "@/hooks/useT";
import { MAX_MESSAGE_LENGTH } from "@/lib/chat";

interface Props {
    placeholder?: string;
    id: string;
    type?: string;
    required?: boolean;
    register: UseFormRegister<FieldValues>;
    /** Current text length, for the counter. */
    length: number;
}

const MessageInput = ({ placeholder, id, type, required, register, length }: Props) => {
    const t = useT();

    // The browser does the truncating (maxLength); this only tells the user it happened.
    const onPaste = (e: ClipboardEvent<HTMLInputElement>) => {
        const { value, selectionStart, selectionEnd } = e.currentTarget
        const replaced = (selectionEnd ?? 0) - (selectionStart ?? 0)
        if (value.length - replaced + e.clipboardData.getData('text').length > MAX_MESSAGE_LENGTH) toast.error(t('chat.pasteTruncated'))
    }

    return (
        <div className="relative w-full">
            {length > 4500 && (
                <span className={`absolute end-4 -top-5 text-[11px] ${length >= MAX_MESSAGE_LENGTH ? "text-red-600" : "text-gray-500"}`}>
                    {length.toLocaleString('en')} / {MAX_MESSAGE_LENGTH.toLocaleString('en')}
                </span>
            )}
            <input
                id={id}
                required
                placeholder={placeholder}
                type={type}
                maxLength={MAX_MESSAGE_LENGTH}
                onPaste={onPaste}
                // Off: the browser would otherwise suggest old messages. enterKeyHint puts "Send" on phone keyboards;
                // 16px text stops iOS from zooming the page when the field is focused.
                autoComplete="off"
                enterKeyHint="send"
                {...register(id, { required })}
                className="
                text-black
                font-light
                py-2
                px-4
                bg-neutral-100
                w-full
                rounded-full
                text-base
                sm:text-sm
                focus:outline-none
                "
            />
        </div>
    )
}

export default MessageInput
