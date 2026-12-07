import { useEffect, useRef, useState } from "react";
import { useEditor, EditorContent, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { TextStyle, Color, FontSize } from "@tiptap/extension-text-style";
import { Placeholder } from "@tiptap/extensions";
import { GifPickerButton } from "../custom_message/GifPickerButton.tsx";

import "../../styles/MessageInput.css";
import FormatToolbar from "../../utils/FormatToolbar.tsx";

export type MessageFormat = "text" | "html";

export interface MessageInputProps {
    onSend: (content: string, format?: MessageFormat) => void;
}

// Có định dạng thì mới gửi HTML, không thì gửi text thường
const hasFormatting = (editor: Editor) => {
    let formatted = false;
    editor.state.doc.descendants((node) => {
        if (node.marks.length > 0 || ["bulletList", "orderedList"].includes(node.type.name)) {
            formatted = true;
        }
    });
    return formatted;
};

const MessageInput = ({ onSend }: MessageInputProps) => {
    const [showFormat, setShowFormat] = useState(false);
    const [expanded, setExpanded] = useState(false);
    const sendRef = useRef<() => void>(() => {});

    const editor = useEditor({
        extensions: [
            StarterKit.configure({
                heading: false,
                blockquote: false,
                code: false,
                codeBlock: false,
                horizontalRule: false,
                link: false,
            }),
            TextStyle,
            Color,
            FontSize,
            Placeholder.configure({
                placeholder: "Nhập tin nhắn... (Ctrl + Shift + X để định dạng)",
            }),
        ],
        editorProps: {
            handleKeyDown: (view, event) => {
                if ((event.ctrlKey || event.metaKey) && event.shiftKey && event.key.toLowerCase() === "x") {
                    event.preventDefault();
                    setShowFormat((v) => !v);
                    return true;
                }

                if (event.key !== "Enter" || event.shiftKey || event.isComposing) return false;

                // Đang trong danh sách: Enter xuống dòng mới, Ctrl + Enter để gửi
                const { $from } = view.state.selection;
                const inList = Array.from({ length: $from.depth + 1 }, (_, d) => $from.node(d))
                    .some((node) => node.type.name === "listItem");
                if (inList && !event.ctrlKey && !event.metaKey) return false;

                event.preventDefault();
                sendRef.current();
                return true;
            },
        },
    });

    const handleSend = () => {
        if (!editor) return;

        const text = editor.getText({ blockSeparator: "\n" }).trim();
        if (!text) return;

        try {
            if (hasFormatting(editor)) {
                onSend(editor.getHTML(), "html");
            } else {
                onSend(text, "text");
            }
            editor.commands.clearContent();
        } catch (error) {
            console.error("Cannot send message:", error);
        }
    };

    // Giữ cho phím Enter luôn gọi handleSend mới nhất
    useEffect(() => {
        sendRef.current = handleSend;
    });

    return (
        <footer className="chat-input-area">
            <div className="chat-input-toolbar d-flex align-items-center gap-3 px-3 pt-2 pb-1">
                <button type="button" className="btn btn-link chat-toolbar-btn" title="Emoji">
                    <i className="bi bi-emoji-smile"></i>
                </button>

                <button type="button" className="btn btn-link chat-toolbar-btn" title="Hình ảnh">
                    <i className="bi bi-image"></i>
                </button>

                <button type="button" className="btn btn-link chat-toolbar-btn" title="Đính kèm">
                    <i className="bi bi-paperclip"></i>
                </button>

                <GifPickerButton onSelect={onSend} />

                <button
                    type="button"
                    className={`btn btn-link chat-toolbar-btn ${showFormat ? "is-active" : ""}`}
                    title="Định dạng tin nhắn (Ctrl + Shift + X)"
                    onClick={() => {
                        setShowFormat((v) => !v);
                        editor?.commands.focus();
                    }}
                >
                    <i className="bi bi-fonts"></i>
                </button>
            </div>

            <div className="chat-input-main d-flex align-items-end gap-2 px-3 pb-2">
                <EditorContent
                    editor={editor}
                    className={`form-control chat-editor ${expanded ? "is-expanded" : ""}`}
                />

                <button
                    type="button"
                    className="btn btn-primary chat-send-button"
                    onClick={handleSend}
                    title="Gửi tin nhắn"
                >
                    <i className="bi bi-send-fill"></i>
                </button>
            </div>

            {showFormat && editor && (
                <FormatToolbar
                    editor={editor}
                    expanded={expanded}
                    onToggleExpand={() => setExpanded((v) => !v)}
                />
            )}
        </footer>
    );
};

export default MessageInput;