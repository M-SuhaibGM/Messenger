"use client"
import { useEffect, useMemo, useRef, useState } from "react";
import clsx from "clsx";
import Link from "next/link";
import toast from "react-hot-toast";
import { AlertCircle, Ban, Check, ChevronDown, Clock, Copy, Pencil, Plus, Reply, RotateCw, SmilePlus, Trash2 } from "lucide-react";
import Avataar from "@/components/ui/Avataar";
import { ChatBubble } from "@/components/ui/chat-bubble";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { FullMessageType, User } from "@/types/index"
import { formatDate } from "@/lib/dates";
import { isTemp, REACTION_EMOJIS, snippet } from "@/lib/chat";
import { deleteMessage, reactToMessage } from "@/lib/socket";
import { discardOutgoing, retryOutgoing } from "@/lib/outgoing";
import { urlKind } from "@/lib/media";
import useOutbox from "@/hooks/useOutbox";
import MediaBubble from "./MediaBubble";
import FileBubble from "./FileBubble";
import VoiceBubble from "./VoiceBubble";
import MediaViewer from "./MediaViewer";
import useT from "@/hooks/useT";
import useComposer from "@/hooks/useComposer";
import { useAuth } from "@/context/AuthContext";

interface Props {
    isLast?: boolean;
    data: FullMessageType;
    /** Members of the chat, to turn ids into names. */
    users: User[];
    /** Briefly highlighted after the user jumped here from a reply. */
    flash?: boolean;
    /** Scroll to (and highlight) another message of this chat. */
    onJump: (messageId: string) => void;
    /** Open the chat's shared emoji picker for this message. `onPick` runs with the chosen emoji. */
    onOpenPicker: (selected: string | undefined, onPick: (emoji: string) => void) => void;
}

/** Start downloading the picker's code before the user needs it. */
const preloadPicker = () => void import("./EmojiPickerDialog");

const LONG_PRESS_MS = 450
const SWIPE_TRIGGER = 56
const SWIPE_MAX = 72

const hoverButton =
    "flex h-7 w-7 items-center justify-center rounded-full text-gray-500 transition hover:bg-gray-100 hover:text-gray-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600"

const MessageBox = ({ isLast, data, users, flash, onJump, onOpenPicker }: Props) => {
    const { user } = useAuth();
    const t = useT();
    const setTarget = useComposer((s) => s.setTarget);

    const [menuOpen, setMenuOpen] = useState(false);
    const [emojiOpen, setEmojiOpen] = useState(false);
    const [confirmDelete, setConfirmDelete] = useState(false);
    const [viewerOpen, setViewerOpen] = useState(false);
    const [dx, setDx] = useState(0);
    const touch = useRef<{ x: number; y: number; timer?: ReturnType<typeof setTimeout>; swiping: boolean } | null>(null);
    const dxRef = useRef(0);

    const isOwn = data?.senderId === user?.id;
    // Set only while this message is still being sent (or failed to send); progress updates re-render just this bubble.
    const outgoing = useOutbox((s) => s.meta[data.id]);
    const failed = outgoing?.status === 'failed';
    const mediaKind = data.image ? (outgoing && outgoing.kind !== 'text' ? outgoing.kind : urlKind(data.image)) : null;
    const deleted = !!data.deletedAt;
    const canAct = !isTemp(data) && !deleted;
    const canEdit = canAct && isOwn && !!data.body;
    const seenList = users.filter((u) => u.id !== data.senderId && data.seenIds?.includes(u.id)).map((u) => u.name).join(', ');

    // Reactions show up instantly: my own click is applied here first, then replaced by the server's copy.
    // `null` inside means "I removed my reaction".
    const [pendingReaction, setPendingReaction] = useState<{ emoji: string | null } | null>(null);
    const inflight = useRef(0);
    const clearTimer = useRef<ReturnType<typeof setTimeout>>();
    const reactions = useMemo(() => {
        const list = data.reactions ?? [];
        if (!pendingReaction || !user) return list;
        const others = list.filter((r) => r.userId !== user.id);
        return pendingReaction.emoji ? [...others, { userId: user.id, emoji: pendingReaction.emoji }] : others;
    }, [data.reactions, pendingReaction, user]);
    // The server's copy arrived: it is authoritative again (unless another click is still on its way).
    useEffect(() => {
        if (inflight.current === 0) setPendingReaction(null);
    }, [data.reactions]);
    useEffect(() => () => clearTimeout(clearTimer.current), []);

    const myReaction = reactions.find((r) => r.userId === user?.id)?.emoji;
    const grouped = useMemo(() => {
        const counts = new Map<string, number>();
        reactions.forEach((r) => counts.set(r.emoji, (counts.get(r.emoji) ?? 0) + 1));
        return Array.from(counts.entries());
    }, [reactions]);

    const reply = () => setTarget(data.conversationId, { mode: 'reply', message: data });
    const edit = () => setTarget(data.conversationId, { mode: 'edit', message: data });
    const react = (emoji: string) => {
        setMenuOpen(false);
        setEmojiOpen(false);
        if (isTemp(data)) return;
        // Same emoji again removes it (the server does the same).
        setPendingReaction({ emoji: myReaction === emoji ? null : emoji });
        inflight.current += 1;
        clearTimeout(clearTimer.current);
        reactToMessage(data.id, emoji)
            .then(() => {
                inflight.current -= 1;
                // Normally the server's update has already arrived; this is only a safety net.
                if (inflight.current === 0) clearTimer.current = setTimeout(() => setPendingReaction(null), 1500);
            })
            .catch((error: Error) => {
                inflight.current -= 1;
                if (inflight.current === 0) setPendingReaction(null); // roll back
                toast.error(error.message || t('chat.reactionFailed'));
            });
    };
    // Close the menu first, then open the full picker (opening a dialog while a menu closes can leave the page unclickable).
    const openPicker = () => {
        setMenuOpen(false);
        setEmojiOpen(false);
        setTimeout(() => onOpenPicker(myReaction, react), 0);
    };
    const copy = () => {
        if (!data.body) return;
        navigator.clipboard?.writeText(data.body).then(() => toast.success(t('chat.copied')), () => toast.error(t('chat.actionFailed')));
    };
    const remove = () => {
        setConfirmDelete(false);
        deleteMessage(data.id).catch((error: Error) => toast.error(error.message || t('chat.actionFailed')));
    };

    // ---- touch: long-press opens the menu, swipe towards the end of the line replies (like WhatsApp) ----
    const direction = () => (document.documentElement.dir === 'rtl' ? -1 : 1);
    const moveTo = (value: number) => {
        dxRef.current = value;
        setDx(value);
    };
    const onTouchStart = (e: React.TouchEvent) => {
        if (!canAct) return;
        const p = e.touches[0];
        const timer = setTimeout(() => {
            touch.current = null;
            navigator.vibrate?.(10);
            setMenuOpen(true);
        }, LONG_PRESS_MS);
        touch.current = { x: p.clientX, y: p.clientY, timer, swiping: false };
    };
    const onTouchMove = (e: React.TouchEvent) => {
        const s = touch.current;
        if (!s) return;
        const p = e.touches[0];
        const mx = p.clientX - s.x;
        const my = p.clientY - s.y;
        if (!s.swiping) {
            if (Math.abs(mx) < 8 && Math.abs(my) < 8) return; // still a press
            clearTimeout(s.timer);
            if (Math.abs(my) >= Math.abs(mx)) { touch.current = null; return; } // the user is scrolling
            s.swiping = true;
        }
        moveTo(Math.max(0, Math.min(SWIPE_MAX, mx * direction())));
    };
    const onTouchEnd = () => {
        const s = touch.current;
        if (s) clearTimeout(s.timer);
        if (s?.swiping && dxRef.current >= SWIPE_TRIGGER) reply();
        touch.current = null;
        moveTo(0);
    };

    const emojiRow = (
        <div className="flex items-center gap-0.5">
            {REACTION_EMOJIS.map((emoji) => (
                <button
                    key={emoji}
                    type="button"
                    onClick={() => react(emoji)}
                    aria-label={emoji}
                    aria-pressed={myReaction === emoji}
                    className={clsx(
                        "flex h-9 w-9 items-center justify-center rounded-full text-xl transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        myReaction === emoji && "bg-sky-100",
                    )}
                >
                    {emoji}
                </button>
            ))}
            <button
                type="button"
                onClick={openPicker}
                onPointerEnter={preloadPicker}
                onPointerDown={preloadPicker}
                aria-label={t('chat.moreReactions')}
                title={t('chat.moreReactions')}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-gray-100 text-gray-600 transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
                <Plus className="h-5 w-5" />
            </button>
        </div>
    );

    // Reply arrow + emoji picker beside the bubble. Shown on hover (mouse); phones use long-press / swipe instead.
    const sideActions = canAct && (
        <div className={clsx("flex shrink-0 items-center gap-0.5 self-center opacity-0 transition focus-within:opacity-100 group-hover/msg:opacity-100 [@media(hover:none)]:hidden", (emojiOpen || menuOpen) && "opacity-100")}>
            <button type="button" onClick={reply} aria-label={t('chat.reply')} title={t('chat.reply')} className={hoverButton}>
                <Reply className="h-4 w-4 rtl-flip" />
            </button>
            <Popover open={emojiOpen} onOpenChange={setEmojiOpen}>
                <PopoverTrigger asChild>
                    <button type="button" aria-label={t('chat.addReaction')} title={t('chat.react')} onPointerEnter={preloadPicker} onPointerDown={preloadPicker} className={hoverButton}>
                        <SmilePlus className="h-4 w-4" />
                    </button>
                </PopoverTrigger>
                <PopoverContent align={isOwn ? 'end' : 'start'}>{emojiRow}</PopoverContent>
            </Popover>
        </div>
    );

    return (
        <div id={`msg-${data.id}`} className={clsx("group/msg relative overflow-hidden", flash && "animate-msg-flash")}>
            {/* Revealed while swiping a message sideways. */}
            <div
                aria-hidden
                className="pointer-events-none absolute start-4 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-gray-200 text-gray-600"
                style={{ opacity: Math.min(1, dx / SWIPE_TRIGGER) }}
            >
                <Reply className="h-4 w-4 rtl-flip" />
            </div>

            <div
                className={clsx("flex gap-3 p-4", isOwn && "justify-end", isTemp(data) && !failed && mediaKind === null && "opacity-60", !dx && "transition-transform")}
                style={dx ? { transform: `translateX(${dx * direction()}px)` } : undefined}
            >
                <Link href={isOwn ? "/profile" : `/users/${data.senderId}`} aria-label={t('chat.openProfile')} className={clsx(isOwn && "order-2")}>
                    <Avataar user={data.sender} />
                </Link>
                <div className={clsx("flex min-w-0 max-w-[80%] flex-col gap-1.5 sm:max-w-[70%]", isOwn && "items-end")}>
                    <div className="flex items-center gap-1">
                        <div className="text-sm text-gray-500">
                            {data.sender?.name}
                        </div>
                        <div className="text-xs text-gray-400">
                            {formatDate(data.createdAt, 'p')}
                        </div>
                        {isOwn && !deleted && (
                            failed ? <AlertCircle className="h-3.5 w-3.5 text-red-500" aria-label={t('chat.notSent')} />
                            : isTemp(data) ? <Clock className="h-3.5 w-3.5 text-gray-400" aria-label={t('chat.sending')} />
                            : <Check className="h-3.5 w-3.5 text-gray-400" aria-label={t('chat.sent')} />
                        )}
                    </div>

                    <div className={clsx("flex max-w-full items-start gap-1", isOwn && "justify-end", grouped.length > 0 && "mb-3")}>
                        {isOwn && sideActions}
                        <div
                            className="relative min-w-0 touch-pan-y [-webkit-touch-callout:none]"
                            onTouchStart={onTouchStart}
                            onTouchMove={onTouchMove}
                            onTouchEnd={onTouchEnd}
                            onTouchCancel={onTouchEnd}
                            onContextMenu={(e) => {
                                if (!canAct) return;
                                e.preventDefault(); // right-click on a computer / long-press on Android
                                setMenuOpen(true);
                            }}
                        >
                            <DropdownMenu open={menuOpen} onOpenChange={setMenuOpen}>
                                <ChatBubble
                                    variant={isOwn ? 'sent' : 'received'}
                                    media={!!data.image && !deleted && mediaKind !== 'file' && mediaKind !== 'audio'}
                                    className={clsx("group/bubble", deleted && "opacity-70")}
                                >
                                    {data.replyTo && (
                                        <button
                                            type="button"
                                            onClick={() => onJump(data.replyTo!.id)}
                                            className={clsx(
                                                "mb-1 block w-full min-w-[8rem] rounded-lg border-s-4 px-2 py-1 text-start text-xs",
                                                isOwn ? "border-white/70 bg-black/15" : "border-sky-600 bg-black/5",
                                            )}
                                        >
                                            <span className={clsx("block truncate font-semibold", isOwn ? "text-white" : "text-sky-700")}>
                                                {data.replyTo.senderId === user?.id ? t('chat.you') : (users.find((u) => u.id === data.replyTo?.senderId)?.name ?? '')}
                                            </span>
                                            <span className="line-clamp-2 break-words opacity-80">{snippet(data.replyTo, t)}</span>
                                        </button>
                                    )}

                                    {deleted ? (
                                        <span className="flex items-center gap-1.5 italic">
                                            <Ban className="h-3.5 w-3.5 shrink-0" aria-hidden />
                                            {t('chat.deleted')}
                                        </span>
                                    ) : data.image && mediaKind === 'file' ? (
                                        <FileBubble
                                            url={data.image}
                                            name={data.fileName ?? t('chat.document')}
                                            size={data.fileSize}
                                            outgoing={outgoing}
                                            onCancel={() => discardOutgoing(data.conversationId, data.id)}
                                        />
                                    ) : data.image && mediaKind === 'audio' ? (
                                        <VoiceBubble
                                            url={data.image}
                                            duration={data.duration}
                                            outgoing={outgoing}
                                            onCancel={() => discardOutgoing(data.conversationId, data.id)}
                                        />
                                    ) : data.image && mediaKind ? (
                                        <MediaBubble
                                            url={data.image}
                                            kind={mediaKind}
                                            outgoing={outgoing}
                                            onOpen={() => setViewerOpen(true)}
                                            onCancel={() => discardOutgoing(data.conversationId, data.id)}
                                        />
                                    ) : (
                                        <span className="whitespace-pre-wrap break-words">
                                            {data.body}
                                            {data.editedAt && <span className="ms-2 select-none text-[10px] opacity-70">{t('chat.edited')}</span>}
                                        </span>
                                    )}

                                    {canAct && (
                                        <DropdownMenuTrigger asChild>
                                            <button
                                                type="button"
                                                aria-label={t('chat.messageOptions')}
                                                className={clsx(
                                                    "absolute end-1 top-1 flex h-6 w-6 items-center justify-center rounded-full opacity-0 shadow-sm transition focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring group-hover/bubble:opacity-100 data-[state=open]:opacity-100",
                                                    isOwn ? "bg-sky-700 text-white" : "bg-gray-200 text-gray-700",
                                                )}
                                            >
                                                <ChevronDown className="h-4 w-4" />
                                            </button>
                                        </DropdownMenuTrigger>
                                    )}
                                </ChatBubble>

                                <DropdownMenuContent align={isOwn ? 'end' : 'start'} className="w-auto min-w-56">
                                    <div className="px-1 pb-1 pt-0.5">{emojiRow}</div>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem onSelect={reply}><Reply className="rtl-flip" />{t('chat.reply')}</DropdownMenuItem>
                                    {data.body && <DropdownMenuItem onSelect={copy}><Copy />{t('chat.copy')}</DropdownMenuItem>}
                                    {canEdit && <DropdownMenuItem onSelect={edit}><Pencil />{t('chat.edit')}</DropdownMenuItem>}
                                    {canAct && isOwn && (
                                        <DropdownMenuItem onSelect={() => setTimeout(() => setConfirmDelete(true), 0)} className="text-red-600 focus:text-red-600">
                                            <Trash2 />{t('chat.delete')}
                                        </DropdownMenuItem>
                                    )}
                                </DropdownMenuContent>
                            </DropdownMenu>

                            {grouped.length > 0 && (
                                <div className={clsx("absolute -bottom-3 z-10 flex gap-1", isOwn ? "end-2" : "start-2")}>
                                    {grouped.map(([emoji, count]) => (
                                        <button
                                            key={emoji}
                                            type="button"
                                            onClick={() => react(emoji)}
                                            disabled={isTemp(data)}
                                            aria-pressed={myReaction === emoji}
                                            aria-label={`${emoji} ${count}`}
                                            className={clsx(
                                                "flex animate-in zoom-in-50 items-center gap-1 rounded-full px-1.5 py-0.5 text-sm leading-none shadow-md duration-150",
                                                myReaction === emoji ? "bg-sky-100" : "bg-white",
                                            )}
                                        >
                                            <span>{emoji}</span>
                                            {count > 1 && <span className="text-xs text-gray-600">{count}</span>}
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>
                        {!isOwn && sideActions}
                    </div>

                    {failed && (
                        <div className="flex items-center gap-3 text-xs" role="alert">
                            <span className="font-medium text-red-600">{t('chat.notSent')}</span>
                            {!outgoing?.noRetry && (
                                <button type="button" onClick={() => retryOutgoing(data.conversationId, data.id)} className="inline-flex items-center gap-1 font-medium text-sky-700 hover:underline">
                                    <RotateCw className="h-3 w-3" aria-hidden />{t('chat.retry')}
                                </button>
                            )}
                            <button type="button" onClick={() => discardOutgoing(data.conversationId, data.id)} className="inline-flex items-center gap-1 text-gray-500 hover:underline">
                                <Trash2 className="h-3 w-3" aria-hidden />{t('chat.discard')}
                            </button>
                        </div>
                    )}

                    {isLast && isOwn && seenList.length > 0 && (
                        <div className="text-xs font-light text-gray-500">
                            {t("chat.seenBy", { names: seenList })}
                        </div>
                    )}
                </div>
            </div>

            {data.image && mediaKind && mediaKind !== 'file' && mediaKind !== 'audio' && viewerOpen && (
                <MediaViewer url={data.image} kind={mediaKind} open={viewerOpen} onClose={() => setViewerOpen(false)} />
            )}

            <AlertDialog open={confirmDelete} onOpenChange={setConfirmDelete}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>{t('chat.deleteMessageTitle')}</AlertDialogTitle>
                        <AlertDialogDescription>{t('chat.deleteMessageDesc')}</AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>{t('chat.cancel')}</AlertDialogCancel>
                        <AlertDialogAction onClick={remove} className="bg-red-500 text-white hover:bg-red-600">{t('chat.delete')}</AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    )
}

export default MessageBox
