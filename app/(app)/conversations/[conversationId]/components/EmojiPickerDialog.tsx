"use client"
import { useDeferredValue, useMemo, useState } from "react";
import clsx from "clsx";
import { Search } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { EMOJI_DATA } from "@/lib/emojiData";
import useT from "@/hooks/useT";

interface Props {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    /** The emoji I have already reacted with (highlighted). */
    selected?: string;
    onPick: (emoji: string) => void;
}

/** Every emoji in a scrollable grid, with a search box (matches the emoji's name). */
const EmojiPickerDialog = ({ open, onOpenChange, selected, onPick }: Props) => {
    const t = useT();
    const [query, setQuery] = useState("");
    const deferred = useDeferredValue(query.trim().toLowerCase());

    const results = useMemo(() => {
        if (!deferred) return EMOJI_DATA;
        const words = deferred.split(/\s+/);
        return EMOJI_DATA.filter(([, emoji, name]) => emoji === deferred || words.every((w) => name.includes(w)));
    }, [deferred]);

    return (
        <Dialog open={open} onOpenChange={(next) => { if (!next) setQuery(""); onOpenChange(next); }}>
            <DialogContent closeLabel={t('chat.cancel')} className="gap-0 p-0">
                <div className="border-b p-3 pe-14">
                    <DialogTitle className="sr-only">{t('chat.addReaction')}</DialogTitle>
                    <DialogDescription className="sr-only">{t('chat.searchEmoji')}</DialogDescription>
                    <div className="relative">
                        <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" aria-hidden />
                        <input
                            type="search"
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            placeholder={t('chat.searchEmoji')}
                            aria-label={t('chat.searchEmoji')}
                            className="h-9 w-full rounded-full bg-gray-100 ps-9 pe-3 text-sm text-gray-900 outline-none placeholder:text-gray-400 focus-visible:ring-2 focus-visible:ring-ring"
                        />
                    </div>
                </div>

                <div className="h-72 overflow-y-auto p-2">
                    {results.length === 0 ? (
                        <p className="py-10 text-center text-sm text-gray-500">{t('chat.noEmoji')}</p>
                    ) : (
                        <div className="grid grid-cols-8 gap-0.5">
                            {results.map(([, emoji, name]) => (
                                <button
                                    key={emoji}
                                    type="button"
                                    title={name}
                                    aria-label={name}
                                    aria-pressed={selected === emoji}
                                    onClick={() => onPick(emoji)}
                                    className={clsx(
                                        "flex aspect-square items-center justify-center rounded-lg text-xl transition hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                                        selected === emoji && "bg-sky-100",
                                    )}
                                >
                                    {emoji}
                                </button>
                            ))}
                        </div>
                    )}
                </div>
            </DialogContent>
        </Dialog>
    );
};

export default EmojiPickerDialog
