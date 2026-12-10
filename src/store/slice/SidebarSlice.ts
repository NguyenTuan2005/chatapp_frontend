import {createSlice, type PayloadAction} from "@reduxjs/toolkit";
import type {UserSidebar} from "../../types/SiderbarData.ts";
import {checkUserOnlineThunk, getUserListThunk} from "../../thunks/SidebarThunk.ts";

interface SidebarState {
    users: UserSidebar[];
    newMessageUsernames: string[];
    newMessageRoomNames: string[];
    error: string | null;
    loading: boolean;
    isOnline: boolean;
    collapsed: boolean;
}

const initialState: SidebarState = {
    users: [],
    newMessageUsernames: [],
    newMessageRoomNames: [],
    error: null,
    loading: false,
    isOnline: false,
    collapsed: false
}

const sidebarSlice = createSlice({
    name: "sidebar",
    initialState,
    reducers: {
        toggleSidebar: (state) => {
            state.collapsed = !state.collapsed;
        },
        markConversationNew: (state, action: PayloadAction<{ username: string; actionTime: string }>) => {
            const {username, actionTime} = action.payload;
            const conversation = state.users.find(
                user => user.type === 0 && user.name === username
            );

            if (conversation) {
                conversation.actionTime = actionTime;
            } else {
                state.users.push({name: username, type: 0, actionTime});
            }

            if (!state.newMessageUsernames.includes(username)) {
                state.newMessageUsernames.push(username);
            }
        },
        clearConversationNew: (state, action: PayloadAction<string>) => {
            state.newMessageUsernames = state.newMessageUsernames.filter(
                username => username !== action.payload
            );
        },
        markRoomNew: (state, action: PayloadAction<{ roomName: string; actionTime: string }>) => {
            const {roomName, actionTime} = action.payload;
            const room = state.users.find(
                user => user.type === 1 && user.name === roomName
            );

            if (room) {
                room.actionTime = actionTime;
            } else {
                state.users.push({name: roomName, type: 1, actionTime});
            }

            if (!state.newMessageRoomNames.includes(roomName)) {
                state.newMessageRoomNames.push(roomName);
            }
        },
        clearRoomNew: (state, action: PayloadAction<string>) => {
            state.newMessageRoomNames = state.newMessageRoomNames.filter(
                roomName => roomName !== action.payload
            );
        },
        addRoom: (state, action: PayloadAction<Omit<UserSidebar, "type">>) => {
            const exists = state.users.some(
                (user) => user.name === action.payload.name && user.type === 1
            );
            if (exists) return;

            state.users.unshift({...action.payload, type: 1});
        },
        removeRoomByName: (state, action: PayloadAction<string>) => {
            state.users = state.users.filter(
                (user) => !(user.name === action.payload && user.type === 1)
            );
        },
    },
    extraReducers: (builder) => {
        builder
            .addCase(getUserListThunk.pending, (state) => {
                state.loading = true;
                state.error = null;
            })
            .addCase(getUserListThunk.fulfilled, (state, action) => {
                state.loading = false;
                const newMessageUsers = state.users.filter(
                    user => user.type === 0 && state.newMessageUsernames.includes(user.name)
                );
                const newMessageRooms = state.users.filter(
                    user => user.type === 1 && state.newMessageRoomNames.includes(user.name)
                );

                const fetchedUsers = action.payload.map(user => {
                    const recentConversation = user.type === 0
                        ? newMessageUsers.find(recentUser => recentUser.name === user.name)
                        : newMessageRooms.find(recentRoom => recentRoom.name === user.name);

                    return recentConversation ? {...user, actionTime: recentConversation.actionTime} : user;
                });

                const fetchedConversations = new Set(
                    fetchedUsers.map(user => `${user.type}-${user.name}`)
                );

                state.users = [
                    ...fetchedUsers,
                    ...newMessageUsers.filter(user => !fetchedConversations.has(`0-${user.name}`)),
                    ...newMessageRooms.filter(user => !fetchedConversations.has(`1-${user.name}`))
                ];
            })
            .addCase(getUserListThunk.rejected, (state) => {
                state.loading = false;
                state.users = [];
            });
        builder
            .addCase(checkUserOnlineThunk.pending, (state) => {
                state.error = null;
            })
            .addCase(checkUserOnlineThunk.fulfilled, (state, action) => {
                state.isOnline = action.payload.status;
            })
            .addCase(checkUserOnlineThunk.rejected, (state) => {
                state.isOnline = false;
            });
    },
})

export const {toggleSidebar, markConversationNew, clearConversationNew, markRoomNew, clearRoomNew, removeRoomByName, addRoom} = sidebarSlice.actions;
export default sidebarSlice.reducer;