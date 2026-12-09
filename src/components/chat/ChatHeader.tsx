import {useAppDispatch, useAppSelector} from "../../store/Store.ts";
import {useEffect} from "react";
import {checkChatUserOnline} from "../../thunks/ChatThunk.ts";
import {Search} from "lucide-react";

interface ChatHeaderProps {
    username: string;
    onSearchClick: () => void;
}

const ChatHeader = ({username, onSearchClick}:ChatHeaderProps) => {

    const dispatch = useAppDispatch();
    const isOnline = useAppSelector((state) => state.chat.isOnline);
    const firstCharUsername = username?.trim()?.charAt(0).toUpperCase() || "?";

    useEffect(() => {
        if (!username) return;

        let timer: ReturnType<typeof setTimeout>;
        let stopped = false;

        const poll = async () => {
            await dispatch(checkChatUserOnline(username)).catch(() => {});
            if (!stopped) timer = setTimeout(poll, 30000);
        };

        poll();

        return () => {
            stopped = true;
            clearTimeout(timer);
        };
    }, [dispatch, username]);

    return (
        <header className="chat-header d-flex align-items-center justify-content-between px-4">

            <div className="d-flex align-items-center gap-3">
                <div className="chat-user-avatar">
                    {firstCharUsername}
                    <span className={`chat-online-indicator ${isOnline ? "bg-success" : "bg-secondary"}`}></span>
                </div>

                <div>
                    <h6 className="mb-1 fw-semibold">
                        {username}
                    </h6>

                    <small className="text-muted">
                        {isOnline ? "Đang hoạt động" : "Không hoạt động"}
                    </small>
                </div>
            </div>

            <div className="d-flex align-items-center gap-2">

                <button className="btn btn-link chat-action-btn" title="Tìm kiếm"
                    type="button"
                    aria-label="Tìm tin nhắn trong cuộc trò chuyện"
                    onClick={onSearchClick}
                >
                    <Search size={18}/>
                </button>

                <button className="btn btn-link chat-action-btn" title="Tùy chọn">
                    <i className="bi bi-three-dots"></i>
                </button>

            </div>
        </header>
    );
};

export default ChatHeader;
