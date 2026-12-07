import {useEffect, useRef, useState} from "react";
import EmojiPicker, {EmojiStyle} from "emoji-picker-react";

export function EmojiPickerButton({onSelect}: { onSelect: (emoji: string) => void }) {
    const [open, setOpen] = useState(false);
    const ref = useRef<HTMLDivElement>(null);


    useEffect(() => {
        const handleClickOutside = (e: MouseEvent) => {
            if (!ref.current?.contains(e.target as Node)) setOpen(false);
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    return (
        <div ref={ref} className="position-relative">
            <button
                type="button"
                className="btn btn-link chat-toolbar-btn"
                title="Emoji"
                onClick={() => setOpen((v) => !v)}
            >
                <i className="bi bi-emoji-smile"></i>
            </button>

            {open && (
                <div className="position-absolute bottom-100 start-0 mb-2" style={{zIndex: 20}}>
                    <EmojiPicker
                        emojiStyle={EmojiStyle.NATIVE}
                        width={320}
                        height={400}
                        onEmojiClick={(data) => onSelect(data.emoji)}
                    />
                </div>
            )}
        </div>
    );
}