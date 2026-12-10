import {createSlice, type PayloadAction} from "@reduxjs/toolkit";
import type {UserSidebar} from "../../types/SiderbarData.ts";
import {checkUserOnlineThunk, getUserListThunk} from "../../thunks/SidebarThunk.ts";

interface SidebarState {
    users: UserSidebar[];
    newMessageUsernames: string[];
    error: string | null;
    loading: boolean;
    isOnline: boolean;
    collapsed: boolean;
}

const initialState: SidebarState = {
    users: [],
    newMessageUsernames: [],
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
        }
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

                const fetchedUsers = action.payload.map(user => {
                    const recentConversation = newMessageUsers.find(
                        recentUser => recentUser.name === user.name
                    );

                    return recentConversation ? {...user, actionTime: recentConversation.actionTime} : user;
                });

                const fetchedUsernames = new Set(
                    fetchedUsers.filter(user => user.type === 0).map(user => user.name)
                );

                state.users = [
                    ...fetchedUsers,
                    ...newMessageUsers.filter(user => !fetchedUsernames.has(user.name))
                ];
            })
            .addCase(getUserListThunk.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload ?? "get user list failed";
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

export const {toggleSidebar, markConversationNew, clearConversationNew} = sidebarSlice.actions;
export default sidebarSlice.reducer;