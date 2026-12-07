import {createSlice, type PayloadAction} from "@reduxjs/toolkit";
import type {UserSidebar} from "../../types/SiderbarData.ts";
import {checkUserOnlineThunk, getUserListThunk} from "../../thunks/SidebarThunk.ts";

interface SidebarState {
    users: UserSidebar[];
    error: string | null;
    loading: boolean;
    isOnline: boolean;
    collapsed: boolean;
}

const initialState: SidebarState = {
    users: [],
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
                state.users = action.payload;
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

export const {toggleSidebar, removeRoomByName, addRoom} = sidebarSlice.actions;
export default sidebarSlice.reducer;