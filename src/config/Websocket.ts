import type {WebSocketData} from "../types/WebSocketData";
import type {SuccessResponse} from "../types/SuccessResponse";
import type {ErrorResponse} from "../types/ErrorResponse";
import {ACTION_ON_CHAT, ResponseStatus, WS_EVENTS} from "./WSEventsEnum.ts";

type ServerResponse = SuccessResponse<unknown> | ErrorResponse;

type Pending = {
    event: string;
    data: unknown;
    resolve: (data: any) => void;
    reject: (error: Error) => void;
};

type EventListener = (data: unknown) => void;


class WebSocketService {
    private socket: WebSocket | null = null;
    private pending = new Map<string, Pending>();
    private listeners = new Map<string, Set<EventListener>>();
    private reLoginHandler?: () => Promise<unknown>;
    private reLoggingIn = false;
    private reconnectAttempts = 0;
    private authRetried = false;

    setReLoginHandler(handler: () => Promise<unknown>) {
        this.reLoginHandler = handler;
    }

    connect(): Promise<void> {
        if (this.socket?.readyState === WebSocket.OPEN) return Promise.resolve();

        if (!this.socket || this.socket.readyState > WebSocket.OPEN) {
            const ws = new WebSocket(import.meta.env.VITE_CHAT_WS_URL);
            this.socket = ws;
            let wasOpen = false;

            ws.onopen = () => { wasOpen = true; };
            ws.onmessage = (e) => this.handleMessage(JSON.parse(e.data));
            ws.onerror = (e) => console.log("WS ERROR", e);
            ws.onclose = (e) => {
                if (this.socket === ws) this.socket = null;
                console.log("WS CLOSED", e.code, e.reason, e.wasClean);
                if (!wasOpen || e.code === 1000 || e.code === 1001) return this.rejectAll("Socket closed");
                this.reconnect();
            };
        }

        const socket = this.socket;
        return new Promise((resolve, reject) => {
            socket.addEventListener("open", () => resolve(), { once: true });
            socket.addEventListener("error", () => reject(new Error("Cannot connect")), { once: true });
        });
    }

    disconnect() {
        this.socket?.close(1000, "logout");
    }

    private async reconnect() {
        if (this.reconnectAttempts >= 2) {
            return this.rejectAll("Socket closed");
        }
        this.reconnectAttempts++;

        try {
            await this.connect();
        } catch {
            return this.rejectAll("Socket closed");
        }
        await this.handleAuthError();
    }

    request<TResponse, TRequest = unknown>(event: string, data: TRequest): Promise<TResponse> {
        return new Promise((resolve, reject) => {
            this.pending.set(event, { event, data, resolve, reject });
            try {

                this.send({ action: ACTION_ON_CHAT, data: { event, data } });

            } catch (error) {
                this.pending.delete(event);
                reject(error);
            }
        });
    }

    send<T>(request: WebSocketData<T>) {
        if (!this.isConnected()) throw new Error("WebSocket is not connected");
        this.socket!.send(JSON.stringify(request));
    }

    isConnected() {
        return this.socket?.readyState === WebSocket.OPEN;
    }

    subscribe(event: string, callback: EventListener): () => void {
        if (!this.listeners.has(event)) {
            this.listeners.set(event, new Set());
        }

        this.listeners.get(event)!.add(callback);

        return () => {
            this.listeners.get(event)?.delete(callback);

            if (this.listeners.get(event)?.size === 0) {
                this.listeners.delete(event);
            }
        };
    }

    private handleMessage(response: ServerResponse) {
        console.log("WebSocket received:", response);

        if (response.event === "AUTH") return this.handleAuthError();

        if (response.status === ResponseStatus.SUCCESS) {
            this.reconnectAttempts = 0;
            this.authRetried = false;
        }

        let key = response.event;
        if (!this.pending.has(key) && response.status === ResponseStatus.ERROR) {
            key = this.pending.keys().next().value ?? key;
        }

        const waiting = this.pending.get(key);

        if (waiting) {
            this.pending.delete(key);

            if (response.status === ResponseStatus.SUCCESS) {
                waiting.resolve(response.data);
                if (response.event === WS_EVENTS.SEND_CHAT) {
                    this.notifyListeners(response.event, response.data);
                }
            } else {
                waiting.reject(new Error(response.mes));
            }

            return;
        }

        if (response.status === ResponseStatus.SUCCESS) {
            this.notifyListeners(response.event, response.data);
        }
    }

    private async handleAuthError() {
        if (this.reLoggingIn || this.authRetried || !this.reLoginHandler) {
            this.rejectAll("AUTH");
            return;
        }
        this.authRetried = true;

        const stuck = [...this.pending.values()];
        this.pending.clear();

        this.reLoggingIn = true;
        try {
            await this.reLoginHandler();
        } catch {
            this.reLoggingIn = false;
            stuck.forEach(p => p.reject(new Error("AUTH")));
            return;
        }
        this.reLoggingIn = false;

        stuck.forEach(p => {
            this.request(p.event, p.data).then(p.resolve, p.reject);
        });
    }

    private rejectAll(reason: string) {
        const error = new Error(reason);
        this.pending.forEach((w) => w.reject(error));
        this.pending.clear();
    }

    private notifyListeners(event: string, data: unknown) {
        const callbacks = this.listeners.get(event);

        callbacks?.forEach(callback => {
            callback(data);
        });
    }
}

export const websocketService = new WebSocketService();