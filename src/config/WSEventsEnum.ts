
// @ts-ignore
export enum WS_EVENTS {
    REGISTER = 'REGISTER',
    LOGIN = 'LOGIN',
    RE_LOGIN = 'RE_LOGIN',
    LOGOUT = 'LOGOUT',

    GET_USER_LIST = 'GET_USER_LIST',
    CHECK_USER_ONLINE = 'CHECK_USER_ONLINE',
    CHECK_USER_EXIST = 'CHECK_USER_EXIST',

    CREATE_ROOM = 'CREATE_ROOM',
    JOIN_ROOM = 'JOIN_ROOM',
    OUT_ROOM = 'OUT_ROOM',
    GET_ROOM_CHAT_MES = 'GET_ROOM_CHAT_MES',

    GET_PEOPLE_CHAT_MES = 'GET_PEOPLE_CHAT_MES',

    SEND_CHAT = 'SEND_CHAT',
}
// @ts-ignore
export enum ResponseStatus {
    SUCCESS = 'success',
    ERROR = 'error',
}

export const ACTION_ON_CHAT = "onchat";

export const KEY = "RE_LOGIN_CODE";
export const USER_KEY = "USER";

// @ts-ignore
export const WS_DESTINATIONS = {
    CREATE_ROOM: "/app/chat.createRoom",
    ROOM_RESPONSE: "/topic/messages",
}

// @ts-ignore
export enum ChatMessageType {
    PREVIEW_LINK = "PREVIEW_LINK",
    JOIN_ROOM_LINK = "JOIN_ROOM_LINK",
    TEXT = "TEXT",
    ICON = "ICON",
    IMAGE = "IMAGE",
    HTML = "HTML",
    GIF = "GIF",
    REPLY_MESSAGE= "REPLY_MESSAGE",
    BANK_CARD = "BANK_CARD"
}

// @ts-ignore
export enum ErrorMessage {
    USER_EXITS = "Người dùng đã tồn tại",
    LOGIN_ERROR = "Sai thông tin người dùng hoặc mật khẩu"
}