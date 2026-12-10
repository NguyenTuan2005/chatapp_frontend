import ChatHeader from "./ChatHeader";
import MessageList from "./MessageList.tsx";
import MessageInput from "./MessageInput.tsx";
import type {ChatMessage} from "../../types/Chat.ts";
import {ChatService} from "../../wsservices/ChatService.ts";
import {USER_KEY} from "../../config/WSEventsEnum.ts";
import {reLoginStorage} from "../../thunks/AuthThunk.ts";
import {useParams} from "react-router";
import {useAppDispatch, useAppSelector} from "../../store/Store.ts";
import {addMessage, clearMessages} from "../../store/slice/ChatSlice.ts";
import {useEffect, useMemo, useState} from "react";
import {getPeopleMessagesThunk} from "../../thunks/ChatThunk.ts";
import {Search, X} from "lucide-react";

const normalizeSearchText = (value: string): string =>
    value.normalize("NFD")
         .replace(/[\u0300-\u036f]/g, "")
         .replace(/đ/g, "d")
         .toLocaleLowerCase("vi");

const ChatConversation = () => {

    const { username: recipientUsername } = useParams();

    const currentUsername = reLoginStorage.get(USER_KEY);
    const [searchQuery, setSearchQuery] = useState("");
    const [isSearchOpen, setIsSearchOpen] = useState(false);

    const dispatch = useAppDispatch();

    const {
        messages,
        loading,
        error,
        currentPage,
        hasMoreMessages,
        loadingMoreMessages
    } = useAppSelector(
        state => state.chat
    );

    const normalizedSearchQuery = normalizeSearchText(searchQuery.trim());

    const matchingMessages = useMemo(() => {
        if (!normalizedSearchQuery) return messages;

        return messages.filter(message =>
            normalizeSearchText(message.content).includes(normalizedSearchQuery) ||
            normalizeSearchText(message.sender).includes(normalizedSearchQuery)
        );
    }, [messages, normalizedSearchQuery]);

    useEffect(() => {
        setSearchQuery("");
        setIsSearchOpen(false);
    }, [recipientUsername]);

    useEffect(() => {
        if (!recipientUsername || !currentUsername) {
            console.error("Missing username");
            return;
        }

        dispatch(getPeopleMessagesThunk({
            recipientUsername,
            currentUsername,
            page: 1
        }));

        return () => {
            dispatch(clearMessages());
        };
    }, [recipientUsername, currentUsername, dispatch]);



    useEffect(() => {
        if (!recipientUsername || !currentUsername) return;

        const unsubscribe = ChatService.subscribeToIncomingMessages(
            message => {
                console.log("[Chat] Incoming message:", message);

                if (
                    message.to !== currentUsername ||
                    message.name !== recipientUsername
                ) {
                    return;
                }

                const newMessage: ChatMessage = {
                    id: crypto.randomUUID(),
                    sender: message.name,
                    content: message.mes,
                    createdAt: new Date().toISOString(),
                    isMine: false
                };

                dispatch(addMessage(newMessage));
            }
        );

        return unsubscribe;
    }, [recipientUsername, currentUsername, dispatch]);

    const handleSendMessage = (content: string): void => {
        if (!recipientUsername || !currentUsername) {
            console.error("Missing username");
            return;
        }

        try {
            ChatService.sendPeopleMessage(
                recipientUsername,
                content
            );

            const newMessage: ChatMessage = {
                id: crypto.randomUUID(),
                sender: currentUsername,
                content,
                createdAt: new Date().toISOString(),
                isMine: true
            };

            dispatch(addMessage(newMessage));

        } catch (error) {
            console.error("Send message failed:", error);
            throw error;
        }
    };

    const handleLoadMoreMessages = () => {
        if (!recipientUsername || !currentUsername || loadingMoreMessages || !hasMoreMessages) {
            return;
        }

        dispatch(getPeopleMessagesThunk({
            recipientUsername,
            currentUsername,
            page: currentPage + 1
        }));
    };

    return (
        <section className="chat-conversation d-flex flex-column">

            <ChatHeader
                username={recipientUsername ?? ""}
                onSearchClick={() => setIsSearchOpen(true)}
            />

            {isSearchOpen && (
                <div className="flex-shrink-0 bg-white px-3 py-2 border-bottom">
                    <div className="d-flex align-items-center gap-2">
                        <Search size={18} className="text-secondary flex-shrink-0" aria-hidden="true"/>
                        <input type="search" className="form-control"
                            value={searchQuery}
                            placeholder="Tìm tin nhắn hoặc tên người gửi..."
                            aria-label="Tìm tin nhắn trong cuộc trò chuyện"
                            autoFocus
                            onChange={event => setSearchQuery(event.target.value)}
                        />
                        <button type="button" className="btn btn-sm btn-outline-secondary d-flex align-items-center justify-content-center"
                            aria-label="Đóng tìm kiếm"
                            title="Đóng tìm kiếm"
                            onClick={() => {
                                setSearchQuery("");
                                setIsSearchOpen(false);
                            }}
                        >
                            <X size={18}/>
                        </button>
                    </div>
                    {normalizedSearchQuery && (
                        <small className="d-block text-secondary mt-1" aria-live="polite">
                            {matchingMessages.length} kết quả trong {messages.length} tin nhắn đã tải
                        </small>
                    )}
                </div>
            )}

            {loading && (
                <div className="text-center p-3">
                    Đang tải tin nhắn...
                </div>
            )}

            {error && (
                <div className="text-danger text-center p-3">
                    {error}
                </div>
            )}

            {normalizedSearchQuery && matchingMessages.length === 0 ? (
                <div className="flex-grow-1 d-flex justify-content-center align-items-center text-secondary">
                    Không tìm thấy tin nhắn phù hợp trong các tin nhắn đã tải.
                </div>
            ) : (
                <MessageList
                    messages={matchingMessages}
                    hasMoreMessages={hasMoreMessages && !normalizedSearchQuery}
                    loadingMoreMessages={loadingMoreMessages}
                    onLoadMore={handleLoadMoreMessages}
                />
            )}

            <MessageInput onSend={handleSendMessage} />

        </section>
    );
};

export default ChatConversation;
