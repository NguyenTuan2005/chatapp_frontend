import {Outlet, useMatch} from "react-router";
import {useEffect} from "react";
import Sidebar from "../components/common/Sidebar.tsx";
import {useAppDispatch} from "../store/Store.ts";
import {reLoginStorage} from "../thunks/AuthThunk.ts";
import {USER_KEY} from "../config/WSEventsEnum.ts";
import {ChatService} from "../wsservices/ChatService.ts";
import {RoomManagementService} from "../wsservices/RoomManagementService.ts";
import {clearConversationNew, clearRoomNew, markConversationNew, markRoomNew} from "../store/slice/SidebarSlice.ts";

function MainLayout() {
    const dispatch = useAppDispatch();
    const currentUsername = reLoginStorage.get(USER_KEY);
    const activePeopleChat = useMatch("/chat/people/:username");
    const activeRecipient = activePeopleChat?.params.username;
    const activeRoomChat = useMatch("/chat/room/:roomName");
    const activeRoomName = activeRoomChat?.params.roomName ? decodeURIComponent(activeRoomChat.params.roomName) : undefined;

    useEffect(() => {
        if (activeRecipient) {
            dispatch(clearConversationNew(activeRecipient));
        }
    }, [activeRecipient, dispatch]);

    useEffect(() => {
        if (activeRoomName) {
            dispatch(clearRoomNew(activeRoomName));
        }
    }, [activeRoomName, dispatch]);

    useEffect(() => {
        if (!currentUsername) return;

        return ChatService.subscribeToIncomingMessages(message => {
            if (message.to !== currentUsername || message.name === activeRecipient) {
                return;
            }

            dispatch(markConversationNew({
                username: message.name,
                actionTime: new Date().toISOString()
            }));
        });
    }, [activeRecipient, currentUsername, dispatch]);

    useEffect(() => {
        if (!currentUsername) return;

        return RoomManagementService.onRoomMessage(message => {
            if (message.type !== 1 || message.name === currentUsername || message.to === activeRoomName) {
                return;
            }

            dispatch(markRoomNew({
                roomName: message.to,
                actionTime: new Date().toISOString()
            }));
        });
    }, [activeRoomName, currentUsername, dispatch]);

    return (
        <div className="d-flex flex-row vh-100 overflow-hidden">
            <Sidebar/>

            <main className="flex-grow-1 bg-light">
                <Outlet/>
            </main>
        </div>
    )
}

export default MainLayout;