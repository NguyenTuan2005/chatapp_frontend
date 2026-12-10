import { useState } from "react";
import { useEditorState, type Editor } from "@tiptap/react";

interface Props {
    editor: Editor;
    expanded: boolean;
    onToggleExpand: () => void;
}

const COLORS = ["#081c36", "#db342e", "#f27806", "#f7b503", "#15a85f"];
const SIZES = ["13px", "18px", "24px"];

interface ButtonProps {
    icon: string;
    title: string;
    active?: boolean;
    onClick: () => void;
}

const ToolButton = ({ icon, title, active, onClick }: ButtonProps) => (
    <button
        type="button"
        className={`btn btn-link chat-toolbar-btn ${active ? "is-active" : ""}`}
        title={title}
        onMouseDown={(e) => e.preventDefault()} // không làm mất vùng bôi đen
        onClick={onClick}
    >
        <i className={`bi ${icon}`}></i>
    </button>
);

const FormatToolbar = ({ editor, expanded, onToggleExpand }: Props) => {
    const [showColors, setShowColors] = useState(false);

    const state = useEditorState({
        editor,
        selector: ({ editor }) => ({
            bold: editor.isActive("bold"),
            italic: editor.isActive("italic"),
            underline: editor.isActive("underline"),
            strike: editor.isActive("strike"),
            bulletList: editor.isActive("bulletList"),
            orderedList: editor.isActive("orderedList"),
            fontSize: editor.getAttributes("textStyle").fontSize as string | undefined,
        }),
    });

    const chain = () => editor.chain().focus();

    // Xoay vòng: mặc định -> 13 -> 18 -> 24 -> mặc định
    const changeSize = () => {
        const next = SIZES[SIZES.indexOf(state.fontSize ?? "") + 1];
        if (next) chain().setFontSize(next).run();
        else chain().unsetFontSize().run();
    };

    return (
        <div className="chat-format-toolbar d-flex flex-wrap align-items-center gap-1 px-3 pb-2">
            <ToolButton icon="bi-type-bold" title="In đậm" active={state.bold}
                        onClick={() => chain().toggleBold().run()} />
            <ToolButton icon="bi-type-italic" title="In nghiêng" active={state.italic}
                        onClick={() => chain().toggleItalic().run()} />
            <ToolButton icon="bi-type-underline" title="Gạch chân" active={state.underline}
                        onClick={() => chain().toggleUnderline().run()} />
            <ToolButton icon="bi-type-strikethrough" title="Gạch ngang" active={state.strike}
                        onClick={() => chain().toggleStrike().run()} />
            <ToolButton icon="bi-type" title="Cỡ chữ" active={!!state.fontSize}
                        onClick={changeSize} />

            <div className="position-relative">
                <ToolButton icon="bi-palette" title="Màu chữ"
                            onClick={() => setShowColors((v) => !v)} />
                {showColors && (
                    <div className="chat-color-menu">
                        {COLORS.map((color) => (
                            <button
                                key={color}
                                type="button"
                                className="chat-color-dot"
                                style={{ background: color }}
                                title={color}
                                onMouseDown={(e) => e.preventDefault()}
                                onClick={() => {
                                    chain().setColor(color).run();
                                    setShowColors(false);
                                }}
                            />
                        ))}
                    </div>
                )}
            </div>

            <ToolButton icon="bi-eraser" title="Xóa định dạng"
                        onClick={() => chain().unsetAllMarks().clearNodes().run()} />
            <ToolButton icon="bi-list-ul" title="Danh sách chấm" active={state.bulletList}
                        onClick={() => chain().toggleBulletList().run()} />
            <ToolButton icon="bi-list-ol" title="Danh sách số" active={state.orderedList}
                        onClick={() => chain().toggleOrderedList().run()} />
            <ToolButton icon="bi-text-indent-left" title="Thụt vào (trong danh sách)"
                        onClick={() => chain().sinkListItem("listItem").run()} />
            <ToolButton icon="bi-text-indent-right" title="Thụt ra (trong danh sách)"
                        onClick={() => chain().liftListItem("listItem").run()} />
            <ToolButton icon="bi-arrow-counterclockwise" title="Hoàn tác"
                        onClick={() => chain().undo().run()} />
            <ToolButton icon="bi-arrow-clockwise" title="Làm lại"
                        onClick={() => chain().redo().run()} />
            <ToolButton icon={expanded ? "bi-arrows-angle-contract" : "bi-arrows-angle-expand"}
                        title="Phóng to / thu nhỏ" onClick={onToggleExpand} />
        </div>
    );
};

export default FormatToolbar;