import { useEffect, useState } from "react";
import { Card, Image, Placeholder, Ratio } from "react-bootstrap";
import {MessageRow} from "./MessageRow.tsx";
import type {ChatMessage} from "../../types/Chat.ts";

export interface LinkPreviewMessageProps {
    url: string;
    time?: string;
    className?: string;
    message : ChatMessage;
}

interface LinkMeta {
    title?: string;
    imageUrl?: string;
    domain: string;
}

const getDomain = (url: string) => {
    try {
        return new URL(url).hostname;
    } catch {
        return url;
    }
};


const CACHE_PREFIX = "linkMeta:";
const CACHE_TTL = 7 * 24 * 3600 * 1000;
const inflight = new Map<string, Promise<LinkMeta>>();
let blockedUntil = 0;

function readCache(url: string): LinkMeta | null {
    try {
        const raw = localStorage.getItem(CACHE_PREFIX + url);
        if (!raw) return null;
        const { at, meta } = JSON.parse(raw);
        return Date.now() - at < CACHE_TTL ? (meta as LinkMeta) : null;
    } catch {
        return null;
    }
}

function writeCache(url: string, meta: LinkMeta) {
    try {
        localStorage.setItem(CACHE_PREFIX + url, JSON.stringify({ at: Date.now(), meta }));
    } catch {

    }
}


function githubMeta(url: string): LinkMeta | null {
    const m = url.match(/^https?:\/\/github\.com\/([^/?#]+)\/([^/?#]+)/i);
    if (!m) return null;
    const [, owner, repo] = m;
    return {
        title: `${owner}/${repo}`,
        imageUrl: `https://opengraph.githubassets.com/1/${owner}/${repo}`,
        domain: "github.com",
    };
}

function loadMeta(url: string): Promise<LinkMeta> {
    const fallback: LinkMeta = { domain: getDomain(url) };
    if (Date.now() < blockedUntil) return Promise.resolve(fallback);

    const running = inflight.get(url);
    if (running) return running;

    const p = fetch(`https://api.microlink.io?url=${encodeURIComponent(url)}`)
        .then(async (res): Promise<LinkMeta> => {
            if (res.status === 429) {
                const wait = Number(res.headers.get("retry-after")) || 600;
                blockedUntil = Date.now() + wait * 1000;
                return fallback; // không lưu cache để lần sau còn thử lại
            }
            if (!res.ok) return fallback;
            const json = await res.json();
            const d = json.data ?? {};
            const meta: LinkMeta = {
                title: d.title,
                imageUrl: d.image?.url,
                domain: d.url ? getDomain(d.url) : getDomain(url),
            };
            if (meta.title || meta.imageUrl) writeCache(url, meta);
            return meta;
        })
        .catch(() => fallback)
        .finally(() => inflight.delete(url));

    inflight.set(url, p);
    return p;
}


const KNOWN_SITES: Record<string, LinkMeta> = {
    "nalochat.vercel.app": {
        title: "Nalo",
        imageUrl: "https://nalochat.vercel.app/og-image.png",
        domain: "nalochat.vercel.app",
    },
};
const knownMeta = (url: string): LinkMeta | null => KNOWN_SITES[getDomain(url)] ?? null;


const instantMeta = (url: string) => knownMeta(url) ?? githubMeta(url) ?? readCache(url);


export function LinkPreviewMessage ({ url, className = "", message }: LinkPreviewMessageProps ){
    const [meta, setMeta] = useState<LinkMeta | null>(() => instantMeta(url));
    const [loading, setLoading] = useState(() => instantMeta(url) === null);

    useEffect(() => {
        const instant = instantMeta(url);
        if (instant) {
            setMeta(instant);
            setLoading(false);
            return;
        }

        let cancelled = false;
        setLoading(true);
        setMeta(null);

        loadMeta(url).then((m) => {
            if (cancelled) return;
            setMeta(m);
            setLoading(false);
        });

        return () => { cancelled = true; };
    }, [url]);

    const title = meta?.title;


    return (
        <MessageRow isMine={message.isMine} createdAt={message.createdAt} >
            <Card
                className={`bg-primary-subtle border-0 shadow-sm rounded-3 ${className ?? ""}`}
                style={{ width: 564, maxWidth: "100%" }}
            >
                <Card.Body className="d-flex flex-column gap-3">
                    <p className="mb-0 fs-5 text-break">
                        {title && <>{title} </>}
                        <a
                            href={url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-primary text-decoration-none"
                        >
                            {url}
                        </a>
                    </p>

                    {loading ? (
                        <Placeholder as="div" animation="glow" className="d-flex flex-column gap-2">
                            <Placeholder xs={12} className="rounded-4" style={{ aspectRatio: "16 / 9" }} />
                            <Placeholder xs={6} />
                            <Placeholder xs={3} />
                        </Placeholder>
                    ) : (
                        meta && (
                            <a
                                href={url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="d-flex flex-column gap-2 text-decoration-none text-body"
                            >
                                {meta.imageUrl && (
                                    <Ratio aspectRatio="16x9">
                                        <Image
                                            src={meta.imageUrl}
                                            alt={title ?? meta.domain}
                                            loading="lazy"
                                            className="object-fit-cover rounded-4"
                                        />
                                    </Ratio>
                                )}
                                {title && <span className="fs-5 fw-semibold">{title}</span>}
                                <span className="fs-6 text-primary">{meta.domain}</span>
                            </a>
                        )
                    )}
                </Card.Body>
            </Card>
        </MessageRow>
    );
};