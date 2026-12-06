
import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { ChatMessage } from "../../types/Chat";
import {checkChatUserOnline, getPeopleMessagesThunk} from "../../thunks/ChatThunk";

interface ChatState {
    messages: ChatMessage[];
    loading: boolean;
    error: string | null;
    isOnline: boolean;
    currentPage: number;
    hasMoreMessages: boolean;
    loadingMoreMessages: boolean;
    activeRecipientUsername: string | null;
}

const initialState: ChatState = {
    messages: [],
    loading: false,
    error: null,
    isOnline: false,
    currentPage: 1,
    hasMoreMessages: true,
    loadingMoreMessages: false,
    activeRecipientUsername: null
};

const chatSlice = createSlice({
    name: "chat",
    initialState,

    reducers: {
        addMessage(state, action: PayloadAction<ChatMessage>) {
            state.messages.push(action.payload);
        },

        setMessages(state, action: PayloadAction<ChatMessage[]>) {
            state.messages = action.payload;
        },

        clearMessages(state) {
            state.messages = [];
            state.loading = false;
            state.error = null;
            state.currentPage = 1;
            state.hasMoreMessages = true;
            state.loadingMoreMessages = false;
            state.activeRecipientUsername = null;
        }
    },

    extraReducers: builder => {
        builder
            .addCase(getPeopleMessagesThunk.pending, (state, action) => {
                const {page, recipientUsername} = action.meta.arg;
                state.error = null;

                if (page === 1) {
                    state.loading = true;
                    state.messages = [];
                    state.currentPage = 1;
                    state.hasMoreMessages = true;
                    state.loadingMoreMessages = false;
                    state.activeRecipientUsername = recipientUsername;
                } else {
                    state.loadingMoreMessages = true;
                }
            })

            .addCase(getPeopleMessagesThunk.fulfilled, (state, action) => {
                const {page, recipientUsername} = action.meta.arg;

                if (recipientUsername !== state.activeRecipientUsername) return;

                state.loading = false;
                state.loadingMoreMessages = false;

                if (page === 1) {
                    state.messages = action.payload;
                } else {
                    const existingIds = new Set(state.messages.map(message => message.id));

                    const olderMessages = action.payload.filter(
                        message => !existingIds.has(message.id)
                    );
                    state.messages = [...olderMessages, ...state.messages];
                }

                state.currentPage = page;
                state.hasMoreMessages = action.payload.length === 50;
            })

            .addCase(getPeopleMessagesThunk.rejected, (state, action) => {
                const {recipientUsername} = action.meta.arg;

                if (recipientUsername !== state.activeRecipientUsername) return;

                state.loading = false;
                state.loadingMoreMessages = false;
                state.error =
                    action.payload ?? "Cannot load chat messages";
            });
        builder
            .addCase(checkChatUserOnline.pending, state => {
                state.error = null;
            })
            .addCase(checkChatUserOnline.fulfilled, (state, action) => {
                state.isOnline = action.payload.status;
            })
            .addCase(checkChatUserOnline.rejected, (state) => {
                state.isOnline = false;
            });
    }
});

export const {
    addMessage,
    setMessages,
    clearMessages
} = chatSlice.actions;

export default chatSlice.reducer;
