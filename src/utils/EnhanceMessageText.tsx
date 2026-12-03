import { useState, type ReactNode } from "react";
import { Badge, Button, OverlayTrigger, Tooltip } from "react-bootstrap";
import { Calendar3, Clipboard, ClipboardCheck, Clock } from "react-bootstrap-icons";


const EMAIL_REGEX = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/;


const TIME_REGEX = /\b\d{1,2}\s*(?:h|giờ)\s*(?:\d{1,2}\s*(?:phút|p)?|rưỡi)?|\b\d{1,2}:\d{2}\b/;


const DATE_REGEX = /(?:ngày\s*)?\d{1,2}\s*tháng\s*\d{1,2}(?:\s*năm\s*\d{4})?|\b\d{1,2}[\/\-.]\d{1,2}(?:[\/\-.]\d{2,4})?\b/;


const COMBINED_REGEX = new RegExp(
    `(?<email>${EMAIL_REGEX.source})|(?<date>${DATE_REGEX.source})|(?<time>${TIME_REGEX.source})`,
    "giu"
);

function EmailChip({ email }: { email: string }) {
    const [copied, setCopied] = useState(false);

    const handleCopy = async () => {
        try {
            await navigator.clipboard.writeText(email);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
        } catch {
            // clipboard bị chặn (không phải HTTPS, v.v.)
        }
    };

    return (
        <OverlayTrigger
            placement="top"
            overlay={<Tooltip>{copied ? "Đã copy!" : "Bấm để copy"}</Tooltip>}
        >
            <Button
                variant={copied ? "success" : "light"}
                size="sm"
                className="py-0 px-2 mx-1 d-inline-flex align-items-center gap-1 fw-semibold border-0 shadow-sm"
                style={copied ? undefined : { color: "#0b5ed7" }}
                onClick={handleCopy}
            >
                {email}
                {copied ? <ClipboardCheck /> : <Clipboard />}
            </Button>
        </OverlayTrigger>
    );
}


export function highlightVietnameseText(input: string): ReactNode[] {
    const nodes: ReactNode[] = [];
    let lastIndex = 0;
    let key = 0;

    for (const match of input.matchAll(COMBINED_REGEX)) {
        const index = match.index ?? 0;
        const raw = match[0];
        const text = raw.trim();
        const trailing = raw.slice(raw.trimEnd().length);
        const groups = match.groups ?? {};

        if (index > lastIndex) nodes.push(input.slice(lastIndex, index));

        if (groups.email) {
            nodes.push(<EmailChip key={key++} email={text} />);
        } else if (groups.date) {
            nodes.push(
                <Badge
                    key={key++}
                    bg="warning"
                    text="dark"
                    className="d-inline-flex align-items-center gap-1 fs-6 fw-semibold"
                >
                    <Calendar3 />
                    {text}
                </Badge>
            );
        } else if (groups.time) {
            nodes.push(
                <Badge
                    key={key++}
                    bg="success"
                    className="d-inline-flex align-items-center gap-1 fs-6 fw-semibold"
                >
                    <Clock />
                    {text}
                </Badge>
            );
        }

        if (trailing) nodes.push(trailing);
        lastIndex = index + raw.length;
    }

    if (lastIndex < input.length) nodes.push(input.slice(lastIndex));
    return nodes;
}


export function HighlightText({ text }: { text: string }) {
    return <div style={{ whiteSpace: "pre-line" }}>{highlightVietnameseText(text)}</div>;
}