import {RoomInfoSidebar} from "./RoomInfoSidebar.tsx";
import {RoomHeader} from "./RoomHeader.tsx";
import {useAppDispatch, useAppSelector} from "../../store/Store.ts";
import {USER_KEY} from "../../config/WSEventsEnum.ts";
import {reLoginStorage} from "../../thunks/AuthThunk.ts";
import {useEffect, useMemo, useState} from "react";
import type {ChatMessage} from "../../types/Chat.ts";
import {parseChatDate} from "../../utils/DateUtils.ts";
import MessageList from "../chat/MessageList.tsx";
import MessageInput from "../chat/MessageInput.tsx";
import {RoomManagementService} from "../../wsservices/RoomManagementService.ts";
import type {RoomChatMessage, SendRoomChatResponseData} from "../../types/RoomManagementData.ts";
import {addMessageToCurrentRoom} from "../../store/slice/RoomManagementSlice.ts";
import {getRoomChatMesThunk, sendRoomChatThunk} from "../../thunks/RoomManagementThunk.ts";
import {useParams} from "react-router";
import {Search, X} from "lucide-react";

const normalizeSearchText = (value: string): string =>
    value
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/đ/g, "d")
        .toLocaleLowerCase("vi");

export function RoomConversation() {

    const room = useAppSelector(
        state => state.roomManagement.currentRoom
    );

    const loading = useAppSelector(
        state => state.roomManagement.loading
    );

    const error = useAppSelector(
        state => state.roomManagement.error
    );

    const currentPage = useAppSelector(
        state => state.roomManagement.currentPage
    );

    const hasMoreMessages = useAppSelector(
        state => state.roomManagement.hasMoreMessages
    );

    const loadingMoreMessages = useAppSelector(
        state => state.roomManagement.loadingMoreMessages
    );

    const currentUsername = reLoginStorage.get(USER_KEY) ?? "";

    const { roomName } = useParams<{ roomName: string }>();

    const currentRoomName = roomName ? decodeURIComponent(roomName) : "";

    const [searchQuery, setSearchQuery] = useState("");

    const [isSearchOpen, setIsSearchOpen] = useState(false);

    const displayRoomName = currentRoomName || "Loading";

    const isRoomMatched = Boolean(currentRoomName && room?.name === currentRoomName);

    const membersCount = isRoomMatched ? (room?.userList?.length ?? 0) : 0;


    const messages = useMemo<ChatMessage[]>(() => {

        if (!room?.chatData) return [];

        return room.chatData
            .map((message, index) => ({
                id: message.id ??
                    `${message.name}-${message.createAt}-${index}`,

                sender: message.name,

                content: message.mes,

                createdAt: parseChatDate(message.createAt!).toISOString(),

                isMine: message.name === currentUsername
            }))
            .sort(
                (a, b) =>
                    new Date(a.createdAt).getTime() -
                    new Date(b.createdAt).getTime()
            );

    }, [room?.chatData, currentUsername]);

    const normalizedSearchQuery = normalizeSearchText(searchQuery.trim());
    const matchingMessages = useMemo(() => {
        if (!normalizedSearchQuery) return messages;

        return messages.filter(message =>
            normalizeSearchText(message.content).includes(normalizedSearchQuery) ||
            normalizeSearchText(message.sender).includes(normalizedSearchQuery)
        );
    }, [messages, normalizedSearchQuery]);

    const dispatch = useAppDispatch();

    useEffect(() => {
        setSearchQuery("");
        setIsSearchOpen(false);
    }, [currentRoomName]);

    useEffect(() => {
        if (!roomName) return;

        dispatch(getRoomChatMesThunk({
            name: decodeURIComponent(roomName),
            page: 1
        }));
    }, [dispatch, roomName]);

    useEffect(() => {
        const unsubscribe = RoomManagementService.onRoomMessage(
            (response: SendRoomChatResponseData) => {
                if (response.name === currentUsername) {
                    return;
                }

                const newMessage = {
                    name: response.name,
                    to: response.to,
                    mes: response.mes,
                    type: response.type,
                    createAt: new Date().toISOString(),
                };

                dispatch(addMessageToCurrentRoom(newMessage));
            }
        );

        return unsubscribe;
    }, [currentUsername, dispatch]);

    const handleSendMessage = (content: string): void => {
        if (!room?.name) return;

        const newMessage: RoomChatMessage = {
            id: crypto.randomUUID(),
            name: currentUsername,
            to: room.name,
            mes: content,
            type: 1,
            createAt: new Date().toISOString(),
        };

        dispatch(addMessageToCurrentRoom(newMessage));

        dispatch(sendRoomChatThunk({
            roomName: room.name,
            mes: content
        }));
    }

    const handleLoadMoreMessages = () => {
        if (!isRoomMatched || loadingMoreMessages || !hasMoreMessages) {
            return;
        }

        dispatch(getRoomChatMesThunk({
            name: currentRoomName,
            page: currentPage + 1
        }));
    };

    return (
        <div className="d-flex w-100 vh-100 overflow-hidden bg-light">

            <div className="d-flex flex-column flex-grow-1 h-100 border-end overflow-hidden">

                <div className="flex-shrink-0 bg-white border-bottom">
                    <RoomHeader
                        name={displayRoomName}
                        isRoomChat={true}
                        membersCount={membersCount}
                        onSearchClick={() => setIsSearchOpen(true)}
                    />
                </div>

                {isSearchOpen && (
                    <div className="flex-shrink-0 bg-white px-3 py-2 border-bottom">
                        <div className="d-flex align-items-center gap-2">
                            <Search size={18} className="text-secondary flex-shrink-0" aria-hidden="true"/>
                            <input
                                type="search"
                                className="form-control"
                                value={searchQuery}
                                onChange={event => setSearchQuery(event.target.value)}
                                placeholder="Tìm tin nhắn hoặc tên người gửi..."
                                aria-label="Tìm tin nhắn trong phòng"
                                autoFocus
                            />
                            <button
                                type="button"
                                className="btn btn-sm btn-outline-secondary d-flex align-items-center justify-content-center"
                                onClick={() => {
                                    setSearchQuery("");
                                    setIsSearchOpen(false);
                                }}
                                aria-label="Đóng tìm kiếm"
                                title="Đóng tìm kiếm"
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

                {loading && messages.length === 0 ? (
                    <div className="flex-grow-1 d-flex justify-content-center align-items-center">
                        Đang tải tin nhắn...
                    </div>
                ) : error ? (
                    <div className="flex-grow-1 d-flex justify-content-center align-items-center text-danger">
                        {error}
                    </div>
                ) : normalizedSearchQuery && matchingMessages.length === 0 ? (
                    <div className="flex-grow-1 d-flex justify-content-center align-items-center text-secondary">
                        Không tìm thấy tin nhắn phù hợp trong các tin nhắn đã tải.
                    </div>
                ) : (

                    <MessageList
                        key={currentRoomName}
                        messages={matchingMessages}
                        showSender={true}
                        hasMoreMessages={hasMoreMessages}
                        loadingMoreMessages={loadingMoreMessages}
                        onLoadMore={handleLoadMoreMessages}
                    />
                )}

                <MessageInput onSend={handleSendMessage} />

            </div>

            <RoomInfoSidebar/>
        </div>
    );
}