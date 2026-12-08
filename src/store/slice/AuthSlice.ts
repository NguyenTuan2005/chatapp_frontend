import {createSlice} from "@reduxjs/toolkit";
import {
    checkUserExistThunk,
    loginThunk,
    logoutThunk,
    registerThunk,
    reLoginStorage,
    reloginThunk
} from "../../thunks/AuthThunk.ts";
import {ErrorMessage, KEY, USER_KEY} from "../../config/WSEventsEnum.ts";

interface AuthState {
    isAuthenticated: boolean;
    reLoginCode: string | null;
    error: string | null;
    loading: boolean;
    relogin: boolean;
    isExist: boolean;
}

const reLoginCode = reLoginStorage.get(KEY);

const initialState: AuthState = {
    isAuthenticated: false,
    reLoginCode: reLoginCode,
    error: null,
    loading: false,
    relogin: reLoginCode != null,
    isExist: false
}

const authSlice = createSlice({
    name: "auth",
    initialState,
    reducers: {
    },
    extraReducers: (builder) => {
        builder
            .addCase(loginThunk.pending, (state) => {
                state.loading = true;
                state.error = null;
            })
            .addCase(loginThunk.fulfilled, (state, action) => {
                state.loading = false;
                state.isAuthenticated = true;
                state.reLoginCode = action.payload;
            })
            .addCase(loginThunk.rejected, (state, action) => {
                state.loading = false;
                state.isAuthenticated = false;
                state.reLoginCode = null;
                state.error = action.payload ?? "Login failed";
                state.error = action.payload === "Login error, Wrong Username or Password"
                    ? ErrorMessage.LOGIN_ERROR
                    : "Đăng nhập thất bại";
            });
        builder
            .addCase(reloginThunk.pending, (state) => {
                state.relogin = true;
                state.error = null;
            })
            .addCase(reloginThunk.fulfilled, (state, action) => {
                state.relogin = false;
                state.isAuthenticated = true;
                state.reLoginCode = action.payload;
            })
            .addCase(reloginThunk.rejected, (state) => {
                state.relogin = false;
                state.isAuthenticated = false;
                state.reLoginCode = null;
            });
        builder
            .addCase(checkUserExistThunk.pending, (state) => {
                state.error = null;
                state.loading = true;
                state.isExist = false;
            })
            .addCase(checkUserExistThunk.fulfilled, (state, action) => {
                state.loading = false;
                state.isExist = action.payload;
            })
            .addCase(checkUserExistThunk.rejected, (state, action) => {
                state.loading = false;
                state.isExist = false;
                state.error = action.payload ?? "Check user failed";
            });
        builder
            .addCase(logoutThunk.pending, (state) => {
                state.error = null;
                state.loading = true;
            })
            .addCase(logoutThunk.fulfilled, (state) => {
                state.isAuthenticated = false;
                state.reLoginCode = null;
                state.error = null;
                state.loading = false;
                reLoginStorage.clear(KEY);
                reLoginStorage.clear(USER_KEY);
            })
            .addCase(logoutThunk.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload ?? "Logout failed";
            });
        builder
            .addCase(registerThunk.pending, (state) => {
                state.error = null;
                state.loading = true;
            })
            .addCase(registerThunk.fulfilled, (state) => {
                state.loading = false;
            })
            .addCase(registerThunk.rejected, (state, action) => {
                state.loading = false;
                state.error =
                    action.payload === "User already exists!"
                        ? ErrorMessage.USER_EXITS
                        : "Đăng ký thất bại";
            });
    },
});

export const {} = authSlice.actions;
export default authSlice.reducer;