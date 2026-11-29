"use client"

import { FieldValues, UseFormRegister } from "react-hook-form";

interface Props {
    placeholder?: string;
    id: string;
    type?: string;
    required?: boolean;
    register: UseFormRegister<FieldValues>;
}

const MessageInput = ({ placeholder, id, type, required, register }: Props) => {
    return (
        <div className="relative w-full">
            <input
                id={id}
                required
                placeholder={placeholder}
                type={type}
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
