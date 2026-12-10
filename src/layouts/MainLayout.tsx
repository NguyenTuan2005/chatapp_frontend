import {Outlet, useMatch} from "react-router";
import {useEffect} from "react";
import Sidebar from "../components/common/Sidebar.tsx";
import {useAppDispatch} from "../store/Store.ts";
import {reLoginStorage} from "../thunks/AuthThunk.ts";
import {USER_KEY} from "../config/WSEventsEnum.ts";
import {ChatService} from "../wsservices/ChatService.ts";
import {clearConversationNew, markConversationNew} from "../store/slice/SidebarSlice.ts";

function MainLayout() {
    const dispatch = useAppDispatch();
    const currentUsername = reLoginStorage.get(USER_KEY);
    const activePeopleChat = useMatch("/chat/people/:username");
    const activeRecipient = activePeopleChat?.params.username;

    useEffect(() => {
        if (activeRecipient) {
            dispatch(clearConversationNew(activeRecipient));
        }
    }, [activeRecipient, dispatch]);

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