"use client"
import { useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import toast from "react-hot-toast";
import { ChevronDown } from "lucide-react";
import useConversation from "@/hooks/useConversation";
import useT from "@/hooks/useT";
import useOutbox from "@/hooks/useOutbox";
import useJump from "@/hooks/useJump";
import { useAuth } from "@/context/AuthContext";
import { conversationsApi, getErrorMessage } from "@/lib/api";
import { getSocket, markSeen } from "@/lib/socket";
import { Conversation, FullMessageType, User } from "@/types/index"
import MessageBox from "./MessageBox";

const EmojiPickerDialog = dynamic(() => import("./EmojiPickerDialog"), { ssr: false });

const EMPTY: FullMessageType[] = [];

/** Merge two message lists by id (b wins), oldest first. */
const mergeById = (a: FullMessageType[], b: FullMessageType[]) => {
  const map = new Map(a.map((m) => [m.id, m]));
  b.forEach((m) => map.set(m.id, m));
  return Array.from(map.values()).sort((x, y) => +new Date(x.createdAt) - +new Date(y.createdAt));
};

interface Props {
  conversation: Conversation & {
    users: User[];
  };
  initialMessages: FullMessageType[];
  initialHasMore: boolean;
}
const Body = ({ conversation, initialMessages, initialHasMore }: Props) => {
  const t = useT();
  const [messages, setmessages] = useState(initialMessages);
  const [hasMore, setHasMore] = useState(initialHasMore);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [flashId, setFlashId] = useState<string | null>(null);
  // One emoji picker for the whole chat. It is downloaded and mounted on first use, then kept so it can animate closed.
  const [picker, setPicker] = useState<{ selected?: string; onPick: (emoji: string) => void } | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const openPicker = (selected: string | undefined, onPick: (emoji: string) => void) => {
    setPicker({ selected, onPick });
    setPickerOpen(true);
  };
  const bottomRef = useRef<HTMLDivElement>(null);
  const skipScrollRef = useRef(false);
  const { conversationId } = useConversation();
  const { user } = useAuth();
  const myIdRef = useRef<string | undefined>(undefined);
  myIdRef.current = user?.id;

  // Optimistic (still sending) and server-acknowledged messages from the form.
  const pending = useOutbox((s) => s.pending[conversationId]) ?? EMPTY;
  const confirmed = useOutbox((s) => s.confirmed[conversationId]) ?? EMPTY;
  const allMessages = useMemo(() => {
    const ids = new Set(messages.map((m) => m.id));
    // Sorted so an acknowledged message whose echo was missed can't show up below newer ones.
    const sent = [...messages, ...confirmed.filter((m) => !ids.has(m.id))].sort((x, y) => +new Date(x.createdAt) - +new Date(y.createdAt));
    return [...sent, ...pending];
  }, [messages, confirmed, pending]);

  const atBottomRef = useRef(true);
  const [atBottom, setAtBottom] = useState(true);
  const scheduleSeenRef = useRef<() => void>();

  const onScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const el = e.currentTarget;
    const near = el.scrollHeight - el.scrollTop - el.clientHeight < 120;
    if (near && !atBottomRef.current) scheduleSeenRef.current?.(); // back at the latest messages: they are seen now
    atBottomRef.current = near;
    setAtBottom(near);
  };

  useEffect(() => {
    if (skipScrollRef.current) {
      skipScrollRef.current = false; // we just prepended older messages: stay where we are
      return;
    }
    // Only follow new messages when already at the bottom or when I sent it.
    const last = allMessages[allMessages.length - 1];
    if (atBottomRef.current || last?.senderId === myIdRef.current) bottomRef.current?.scrollIntoView();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allMessages.length])

  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;

    // Debounced (400 ms trailing) and only while the tab is visible.
    let timer: ReturnType<typeof setTimeout> | undefined;
    const sendSeen = () => {
      clearTimeout(timer);
      if (document.visibilityState === "visible" && atBottomRef.current) markSeen(conversationId);
    };
    const scheduleSeen = () => {
      clearTimeout(timer);
      timer = setTimeout(sendSeen, 400);
    };
    scheduleSeenRef.current = scheduleSeen;
    const visibilityHandler = () => {
      if (document.visibilityState === "visible") sendSeen();
    };

    scheduleSeen();

    const messageHandler = (message: FullMessageType) => {
      if (message.conversationId !== conversationId) return;
      if (message.senderId === myIdRef.current) {
        // Our own message echoed back: drop its optimistic copy, nothing to mark as seen.
        useOutbox.getState().dropMatching(conversationId, message);
      } else {
        scheduleSeen();
      }
      setmessages((current) => (current.some((m) => m.id === message.id) ? current : [...current, message]));
    }

    const updatemessageHandler = (message: FullMessageType) => {
      if (message.conversationId !== conversationId) return;
      setmessages((current) => current.map((m) => {
        if (m.id === message.id) return message;
        // Replies quote the original: keep their preview in sync when it is edited or deleted.
        if (m.replyToId === message.id && m.replyTo) {
          return { ...m, replyTo: { ...m.replyTo, body: message.body, image: message.image, deletedAt: message.deletedAt } };
        }
        return m;
      }))
    }

    // Someone saw a message: just add them to its seenIds.
    const seenHandler = ({ conversationId: id, messageId, userId }: { conversationId: string; messageId: string; userId: string }) => {
      if (id !== conversationId) return;
      setmessages((current) => current.map((m) => (m.id === messageId && !m.seenIds.includes(userId) ? { ...m, seenIds: [...m.seenIds, userId] } : m)))
    }

    // Chat cleared by a member: empty the list (and the optimistic copies kept in the outbox).
    const clearHandler = ({ id }: { id: string }) => {
      if (id !== conversationId) return;
      setmessages([]);
      setHasMore(false);
      useOutbox.setState((s) => ({ confirmed: { ...s.confirmed, [id]: [] } }));
    }

    // After a dropped connection we may have missed events: reload the latest page and merge.
    const reconnectHandler = () => {
      conversationsApi.messages(conversationId)
        .then(({ messages: latest }) => setmessages((current) => mergeById(current, latest)))
        .catch(() => { });
      scheduleSeen();
    }

    socket.on('message:new', messageHandler)
    socket.on('message:update', updatemessageHandler)
    socket.on('message:seen', seenHandler)
    socket.on('conversation:clear', clearHandler)
    socket.io.on('reconnect', reconnectHandler)
    document.addEventListener('visibilitychange', visibilityHandler)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', visibilityHandler)
      socket.off('message:new', messageHandler)
      socket.off('message:update', updatemessageHandler)
      socket.off('message:seen', seenHandler)
      socket.off('conversation:clear', clearHandler)
      socket.io.off('reconnect', reconnectHandler)
    }
  }, [conversationId])

  const loadOlder = async () => {
    const oldest = messages[0];
    if (!oldest || loadingOlder) return;
    setLoadingOlder(true);
    try {
      const res = await conversationsApi.messages(conversationId, { before: oldest.createdAt });
      if (res.messages.length) skipScrollRef.current = true;
      setmessages((current) => mergeById(res.messages, current));
      setHasMore(res.hasMore);
    } catch (error) {
      toast.error(getErrorMessage(error, t("chat.loadOlderFailed")));
    } finally {
      setLoadingOlder(false);
    }
  }

  /** Scroll to a message and highlight it. Older pages are loaded first if it is not on screen yet. */
  const jumpTo = async (id: string) => {
    const show = () => {
      const el = document.getElementById(`msg-${id}`);
      if (!el) return false;
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setFlashId(id);
      setTimeout(() => setFlashId((current) => (current === id ? null : current)), 1800);
      return true;
    };
    if (show()) return;

    try {
      let oldest = messages[0]?.createdAt;
      let more = hasMore;
      let found = false;
      for (let i = 0; i < 10 && more && oldest && !found; i++) {
        const res = await conversationsApi.messages(conversationId, { before: oldest });
        if (!res.messages.length) break;
        skipScrollRef.current = true;
        setmessages((current) => mergeById(res.messages, current));
        setHasMore(res.hasMore);
        found = res.messages.some((m) => m.id === id);
        more = res.hasMore;
        oldest = res.messages[0].createdAt;
      }
      // Let React draw the older messages before looking for the element.
      await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
      if (!show()) toast.error(t('chat.originalGone'));
    } catch (error) {
      toast.error(getErrorMessage(error, t('chat.loadOlderFailed')));
    }
  }

  // A search result was picked in the group drawer.
  const jumpTarget = useJump((s) => s.target);
  useEffect(() => {
    if (!jumpTarget) return;
    useJump.getState().jumpTo(null);
    jumpTo(jumpTarget);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [jumpTarget]);

  return (
    <div className="relative flex-1 min-h-0">
    <div aria-hidden className="chat-doodle pointer-events-none absolute inset-0" />
    <div className="relative h-full overflow-y-auto" onScroll={onScroll}>
      {hasMore && (
        <div className="flex justify-center pt-4">
          <button
            onClick={loadOlder}
            disabled={loadingOlder}
            className="text-xs text-sky-600 hover:text-sky-700 bg-sky-50 rounded-full px-3 py-1 disabled:opacity-50"
          >
            {loadingOlder ? t("common.loading") : t("chat.loadOlder")}
          </button>
        </div>
      )}
      {!hasMore && conversation.isGroup && (
        <div className="pt-2">
          <div className="text-xs font-light my-2 text-neutral-500 flex justify-center items-center">
            <p className="bg-gray-100 rounded-md py-2 px-2">
              {t('chat.createdGroup', { name: conversation.Creater === user?.name ? t('chat.youSubject') : (conversation.Creater ?? '') })}
            </p>
          </div>
          {conversation.users.map((member) => (
            conversation.Creater !== member.name && (
              <div key={member.id} className="text-xs font-light my-2 text-neutral-500 flex justify-center items-center">
                <p className="bg-gray-100 rounded-md py-2 px-2">
                  {t('chat.addedMember', { creator: conversation.Creater ?? '', name: member.name == user?.name ? t('chat.youObject') : (member.name ?? '') })}
                </p>
              </div>
            )
          ))}
        </div>
      )}
      {allMessages.map((message, i) => (
        <MessageBox isLast={i === allMessages.length - 1} key={message.id} data={message} users={conversation.users} flash={flashId === message.id} onJump={jumpTo} onOpenPicker={openPicker} />
      ))}
      <div ref={bottomRef} className="p-4" />
    </div>
    {picker && (
      <EmojiPickerDialog
        open={pickerOpen}
        onOpenChange={setPickerOpen}
        selected={picker.selected}
        onPick={(emoji) => { setPickerOpen(false); picker.onPick(emoji); }}
      />
    )}
    {!atBottom && (
      <button
        onClick={() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' })}
        aria-label={t("chat.scrollToLatest")}
        className="absolute bottom-4 right-4 flex h-10 w-10 items-center justify-center rounded-full bg-white text-gray-700 shadow-lg ring-1 ring-black/10 hover:bg-gray-100 dark:bg-neutral-800 dark:text-gray-100 dark:ring-white/10 dark:hover:bg-neutral-700"
      >
        <ChevronDown className="h-5 w-5" />
      </button>
    )}
    </div>
  )
}

export default Body
