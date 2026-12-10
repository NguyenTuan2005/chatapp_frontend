import {useEffect, useState} from "react";
import {Alert, ListGroup, Badge, Placeholder, Button, Modal, OverlayTrigger, Tooltip} from "react-bootstrap";
import {
    ExclamationCircleFill,
    PeopleFill,
    PersonCircle,
    ChatDots,
    CircleFill,
    BoxArrowRight,
    ChevronDoubleLeft,
    ChevronDoubleRight,
} from "react-bootstrap-icons";
import { useAppDispatch, useAppSelector } from "../../store/Store.ts";
import {checkUserOnlineThunk, getUserListThunk} from "../../thunks/SidebarThunk.ts";
import {clearConversationNew, clearRoomNew, toggleSidebar} from "../../store/slice/SidebarSlice.ts";
import type {UserSidebar} from "../../types/SiderbarData.ts";
import {AvatarChatImage} from "./AvatarChatImage.tsx";
import CreateRoom from "../room/CreateRoom.tsx";
import JoinRoom from "../room/JoinRoom.tsx";
import {checkUserExistThunk, logoutThunk, reLoginStorage} from "../../thunks/AuthThunk.ts";
import {USER_KEY} from "../../config/WSEventsEnum.ts";
import {useNavigate} from "react-router";
import SearchUser from "./SearchUser.tsx";
import "../../styles/sidebar.css";

const EXPANDED_WIDTH = 300;
const COLLAPSED_WIDTH = 72;

const formatTime = (value: string) => {
    const d = new Date(value.replace(" ", "T"));
    return d.toDateString() === new Date().toDateString()
        ? d.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })
        : d.toLocaleDateString("vi-VN");
};

const SkeletonItem = ({ collapsed }: { collapsed: boolean }) => (
    <ListGroup.Item
        className={`d-flex align-items-center py-3 ${collapsed ? "justify-content-center px-0" : ""}`}
    >
        <Placeholder animation="glow" className={collapsed ? "" : "me-3"}>
            <Placeholder className="rounded-circle d-block" style={{ width: 44, height: 44 }} />
        </Placeholder>
        {!collapsed && (
            <Placeholder animation="glow" className="flex-grow-1">
                <Placeholder xs={7} className="d-block mb-2" />
                <Placeholder xs={3} />
            </Placeholder>
        )}
    </ListGroup.Item>
);

function Sidebar() {
    const dispatch = useAppDispatch();
    const users = useAppSelector((state) => state.sidebar.users);
    const error = useAppSelector((state) => state.sidebar.error);
    const loading = useAppSelector((state) => state.sidebar.loading);
    const isOnline = useAppSelector((state) => state.sidebar.isOnline);
    const collapsed = useAppSelector((state) => state.sidebar.collapsed);
    const newMessageUsernames = useAppSelector((state) => state.sidebar.newMessageUsernames);
    const newMessageRoomNames = useAppSelector((state) => state.sidebar.newMessageRoomNames);
    const currentUser = reLoginStorage.get(USER_KEY);

    const navigate = useNavigate();

    useEffect(() => {
        dispatch(getUserListThunk());
    }, [dispatch]);

    useEffect(() => {
        if (!currentUser) return;

        let timer: ReturnType<typeof setTimeout>;
        let stopped = false;

        const poll = async () => {
            await dispatch(checkUserOnlineThunk(currentUser)).catch(() => {});
            if (!stopped) timer = setTimeout(poll, 20000);
        };

        poll();

        return () => {
            stopped = true;
            clearTimeout(timer);
        };
    }, [dispatch, currentUser]);

    const [searchedUser, setSearchedUser] = useState<string | null>(null);
    const [showLogoutModal, setShowLogoutModal] = useState(false);
    const [loggingOut, setLoggingOut] = useState(false);

    const checkUserExist = async (username: string) => {
        try {
            const exists = await dispatch(checkUserExistThunk(username)).unwrap();
            if (exists) {
                setSearchedUser(username);
                navigate(`/chat/people/${username}`);
            }
            return Boolean(exists);
        } catch {
            return false;
        }
    };

    const handleConfirmLogout = async () => {
        setLoggingOut(true);
        try {
            await dispatch(logoutThunk()).unwrap();
        } catch {
        } finally {
            setLoggingOut(false);
            setShowLogoutModal(false);
        }
    };

    if (error) {
        return (
            <Alert variant="danger" className="m-2 py-2 d-flex align-items-center">
                <ExclamationCircleFill className="me-2 flex-shrink-0" />
                {error}
            </Alert>
        );
    }

    const sorted = [...users].sort((a, b) => b.actionTime.localeCompare(a.actionTime));

    const items: UserSidebar[] =
        searchedUser && !sorted.some((u) => u.type === 0 && u.name === searchedUser)
            ? [{ name: searchedUser, type: 0, actionTime: new Date().toISOString() } as UserSidebar, ...sorted]
            : sorted;

    const openChat = (userSidebar: UserSidebar) => {
        const conversationName = encodeURIComponent(userSidebar.name);

        switch (userSidebar.type) {
            case 1 : {
                dispatch(clearRoomNew(userSidebar.name));
                navigate(`/chat/room/${conversationName}`)
                break;
            }
            case 0 : {
                dispatch(clearConversationNew(userSidebar.name));
                navigate(`/chat/people/${conversationName}`)
                break;
            }
            default:
                break;
        }
    };

    const width = collapsed ? COLLAPSED_WIDTH : EXPANDED_WIDTH;
    const statusText = isOnline ? "Trực tuyến" : "Mất kết nối";

    // @ts-ignore
    return (
        <aside
            className="d-flex flex-column border-end bg-body vh-100 overflow-hidden"
            style={{ width, minWidth: width, transition: "width 0.2s ease, min-width 0.2s ease" }}
        >
            <header
                className={`d-flex align-items-center py-3 border-bottom flex-shrink-0 ${
                    collapsed ? "justify-content-center px-2" : "px-3"
                }`}
            >
                {!collapsed && (
                    <>
                        <ChatDots size={22} className="text-primary me-2" />
                        <h5 className="mb-0 fw-semibold text-truncate">Cuộc trò chuyện</h5>
                    </>
                )}
                <Button
                    variant="light"
                    size="sm"
                    className={`d-inline-flex align-items-center ${collapsed ? "" : "ms-auto"}`}
                    onClick={() => dispatch(toggleSidebar())}
                    aria-label={collapsed ? "Mở rộng thanh bên" : "Thu gọn thanh bên"}
                    aria-expanded={!collapsed}
                >
                    {collapsed ? <ChevronDoubleRight /> : <ChevronDoubleLeft />}
                </Button>
            </header>

            {!collapsed && (
                <div
                    className="d-flex p-2 justify-content-center align-items-center border-bottom"
                    style={{
                        gap: "1px",
                    }}
                >
                    <SearchUser onSearch={checkUserExist} />
                    <div className="hstack h-100 gap-1 align-items-start mt-2">
                        <CreateRoom />
                        <JoinRoom />
                    </div>
                </div>
            )}

            <div
                className="flex-grow-1 overflow-auto hide-scrollbar"
                style={{ minHeight: 0 }}
            >
                {loading ? (
                    <ListGroup variant="flush">
                        {Array.from({ length: 6 }, (_, i) => (
                            <SkeletonItem key={i} collapsed={collapsed} />
                        ))}
                    </ListGroup>
                ) : items.length === 0 ? (
                    !collapsed && (
                        <p className="text-muted text-center small mt-4 px-3">
                            Chưa có cuộc trò chuyện nào hết, hãy tạo phòng hoặc tạo cuộc trò chuyện
                        </p>
                    )
                ) : (
                    <ListGroup variant="flush">
                        {items.map((item) => {
                            const isRoom = item.type === 1;
                            const Icon = isRoom ? PeopleFill : PersonCircle;
                            const itemKey = `${item.type}-${item.name}`;

                            const hasNewMessage = isRoom ? newMessageRoomNames.includes(item.name) : newMessageUsernames.includes(item.name);

                            const avatar = (
                                <div
                                    className={`rounded-circle d-flex align-items-center justify-content-center flex-shrink-0 ${
                                        collapsed ? "" : "me-3"
                                    } ${
                                        isRoom
                                            ? "bg-primary-subtle text-primary"
                                            : "bg-success-subtle text-success"
                                    }`}
                                    style={{ width: 44, height: 44 }}
                                >
                                    <AvatarChatImage name={item.name}>
                                        <Icon size={22} />
                                    </AvatarChatImage>
                                </div>
                            );

                            if (collapsed) {
                                return (
                                    <OverlayTrigger
                                        key={itemKey}
                                        placement="right"
                                        overlay={<Tooltip id={`tooltip-${itemKey}`}>{item.name}</Tooltip>}
                                    >
                                        <ListGroup.Item
                                            action
                                            className="d-flex align-items-center justify-content-center py-3 px-0"
                                            onClick={() => openChat(item)}
                                        >
                                            {avatar}
                                        </ListGroup.Item>
                                    </OverlayTrigger>
                                );
                            }

                            return (
                                <ListGroup.Item
                                    key={itemKey}
                                    action
                                    className="d-flex align-items-center py-3"
                                    onClick={() => openChat(item)}
                                >
                                    {avatar}

                                    <div className="flex-grow-1 overflow-hidden">
                                        <div className="d-flex justify-content-between align-items-baseline">
                                        <span className="fw-semibold text-truncate">
                                            {item.name}
                                        </span>
                                            <small className="text-muted ms-2 flex-shrink-0">
                                                {formatTime(item.actionTime)}
                                            </small>
                                        </div>
                                        {(isRoom || hasNewMessage) && (
                                            <div className="d-flex align-items-center justify-content-between mt-1">
                                                {isRoom ? (
                                                    <Badge bg="primary" pill className="fw-normal">
                                                        Phòng
                                                    </Badge>
                                                ) : <span />}

                                                {hasNewMessage && (
                                                    <Badge bg="danger" pill className="fw-normal ms-auto">
                                                        Mới
                                                    </Badge>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                </ListGroup.Item>
                            );
                        })}
                    </ListGroup>
                )}
            </div>

            {collapsed ? (
                <div className="flex-shrink-0 border-top px-2 py-2 d-flex flex-column align-items-center gap-2">
                    <OverlayTrigger
                        placement="right"
                        overlay={<Tooltip id="tooltip-status">{statusText}</Tooltip>}
                    >
                        <span className={`d-inline-flex ${isOnline ? "text-success" : "text-secondary"}`}>
                            <CircleFill size={12} />
                        </span>
                    </OverlayTrigger>

                    <OverlayTrigger
                        placement="right"
                        overlay={<Tooltip id="tooltip-logout">Đăng xuất</Tooltip>}
                    >
                        <Button
                            variant="outline-danger"
                            size="sm"
                            className="d-inline-flex align-items-center"
                            onClick={() => setShowLogoutModal(true)}
                            aria-label="Đăng xuất"
                        >
                            <BoxArrowRight />
                        </Button>
                    </OverlayTrigger>
                </div>
            ) : (
                <div className="flex-shrink-0 border-top px-3 py-2 d-flex align-items-center justify-content-between">
                    <Badge
                        pill
                        bg={isOnline ? "success" : "secondary"}
                        className="d-inline-flex align-items-center fw-normal px-2 py-2"
                    >
                        <CircleFill size={8} className="me-1" />
                        {statusText}
                    </Badge>

                    <Button
                        variant="outline-secondary"
                        size="sm"
                        className="d-inline-flex align-items-center"
                        onClick={() => setShowLogoutModal(true)}
                    >
                        <BoxArrowRight className="me-1" />
                        Đăng xuất
                    </Button>
                </div>
            )}

            <Modal
                show={showLogoutModal}
                onHide={() => !loggingOut && setShowLogoutModal(false)}
                centered
                backdrop="static"
            >
                <Modal.Header closeButton={!loggingOut}>
                    <Modal.Title className="fs-5">Xác nhận đăng xuất</Modal.Title>
                </Modal.Header>
                <Modal.Body>Bạn có chắc chắn muốn đăng xuất không?</Modal.Body>
                <Modal.Footer>
                    <Button
                        variant="outline-secondary"
                        onClick={() => setShowLogoutModal(false)}
                        disabled={loggingOut}
                    >
                        Hủy
                    </Button>
                    <Button
                        variant="danger"
                        onClick={handleConfirmLogout}
                        disabled={loggingOut}
                    >
                        {loggingOut ? "Đang đăng xuất..." : "Đăng xuất"}
                    </Button>
                </Modal.Footer>
            </Modal>
        </aside>
    );
}

export default Sidebar;