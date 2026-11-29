import Avataar from "@/components/ui/Avataar";
import { FullMessageType } from "@/types/index"
import clsx from "clsx";
import { formatDate } from "@/lib/dates";
import useT from "@/hooks/useT";
import { useAuth } from "@/context/AuthContext";
import Image from "next/image";

interface Props {
    isLast?: boolean;
    data: FullMessageType;
}

const MessageBox = ({ isLast, data }: Props) => {
    const { user } = useAuth();
    const t = useT();
    const isOwn = data?.senderId === user?.id;
    const seenList = (data?.seen || []).filter((u) => u.id !== data?.senderId).map((u) => u.name).join(', ');
    const container = clsx(
        "flex gap-3 p-4",
        isOwn && "justify-end",
        data.id.startsWith("temp-") && "opacity-60",
    );

    const avatar = clsx(
        isOwn && "order-2",
    )

    const body = clsx(
        "flex flex-col gap-2",
        isOwn && "items-end",
    )
    const message = clsx(
        "text-sm w-fit overflow-hidden",
        isOwn ? "bg-sky-500 text-white" : "bg-gray-100",
        data.image ? "rounded-md p-0" : "rounded-full py-2 px-3",
    );
    return (
<>

        <div className={container}>
            <div className={avatar}>
                <Avataar user={data.sender} />
            </div>
            <div className={body}>
                <div className="flex items-center gap-1">
                    <div className="text-sm text-gray-500">
                        {data.sender?.name}
                    </div>
                    <div className="text-xs text-gray-400">
                        {formatDate(data.createdAt, 'p')}
                    </div>
                </div>
                <div className={message}>
                    {data.image ? (
                        <Image
                            alt={t('chat.imageAlt')}
                            height={200}
                            width={200}
                            src={data.image}
                            className="object-cover cursor-pointer hover:scale-110 transition translate"
                        />
                    ) : (
                        <div> {data.body}</div>
                    )}
                </div>
                {isLast&& isOwn && seenList.length>0&&(<div className="text-xs font-light text-gray-500">
                    {t("chat.seenBy", { names: seenList })}
                    </div>)}
            </div>
        </div>
        </>
    )
}

export default MessageBox