import { errorText } from "@/common/utils/errors/errorMessages";
import { RootState } from "@/store";
import { framesRequestFailed, registerFramePending, registerFrameFailed, registerFrameFulfilled, unregisterFramePending, unregisterFrameFulfilled, unregisterFrameFailed, frameOTPRequested, frameOTPRecieved, frameOTPRequestFailed } from "@/store/entities/frames/frames.slice";
import { AlertColor } from "@mui/material";
import { routeChanged, closeOpenDialogs } from "@/store/ui/navigation/navigation.slice";
import { createSlice, PayloadAction } from "@reduxjs/toolkit";

type SliceState = {
  dialogs: { register: { open: boolean, code: string }, unregister: { open: boolean, frameId: number | null }, requestOTP: { open: boolean, frameId: number | null }, unreachable: { open: boolean, frameId: number | null } };
  unreachable: { frameId: number | null, permissionDenied: boolean, checkingFrameId: number | null };
  snackbar: {
    alert: { open: boolean; message: string; severity: AlertColor };
    loading: { open: boolean; message: string; };
  };
};

const initialState: SliceState = {
  dialogs: { register: { open: false, code: "" }, unregister: { open: false, frameId: null }, requestOTP: { open: false, frameId: null }, unreachable: { open: false, frameId: null } },
  unreachable: { frameId: null, permissionDenied: false, checkingFrameId: null },
  snackbar: {
    alert: { open: false, message: "", severity: "success" },
    loading: { open: false, message: "", },
  },
};

const framesSlice = createSlice({
  name: "frames",
  initialState,
  extraReducers: (builder) => {
    builder
      .addCase(routeChanged, (sliceState) => {
        closeOpenDialogs(sliceState.dialogs);
        sliceState.unreachable.frameId = null;
        sliceState.unreachable.checkingFrameId = null;
      })
      // .addCase(framesRequested, (sliceState) => {
      //   sliceState.snackbar.loading = {
      //     open: true,
      //     message: "Bilderrahmen laden",
      //   };
      // })
      // .addCase(framesReceived, (sliceState) => {
      //   sliceState.snackbar.loading = {
      //     open: false,
      //     message: "",
      //   };
      // })
      .addCase(framesRequestFailed, (sliceState) => {
        sliceState.snackbar.alert = {
          open: true,
          message: "Bilderrahmen konnten nicht geladen werden",
          severity: "error",
        };
        sliceState.snackbar.loading = {
          open: false,
          message: "",
        };
      })
      .addCase(registerFramePending, (sliceState) => {
        sliceState.snackbar.loading = {
          open: true,
          message: "Bilderrahmen wird hinzugefügt",
        };
      })
      .addCase(registerFrameFulfilled, (sliceState) => {
        sliceState.snackbar.alert = {
          open: true,
          message: "Bilderrahmen hinzugefügt",
          severity: "success",
        };
        sliceState.snackbar.loading = {
          open: false,
          message: "",
        };
      })
      .addCase(registerFrameFailed, (sliceState, action) => {
        sliceState.snackbar.alert = {
          open: true,
          message: errorText(action, "Bilderrahmen konnte nicht hinzugefügt werden"),
          severity: "error",
        };
        sliceState.snackbar.loading = {
          open: false,
          message: "",
        };
      })
      .addCase(unregisterFramePending, (sliceState) => {
        sliceState.snackbar.loading = {
          open: true,
          message: "Bilderrahmen wird entfernt",
        };
      })
      .addCase(unregisterFrameFulfilled, (sliceState) => {
        sliceState.snackbar.alert = {
          open: true,
          message: "Bilderrahmen entfernt",
          severity: "success",
        };
        sliceState.snackbar.loading = {
          open: false,
          message: "",
        };
      })
      .addCase(unregisterFrameFailed, (sliceState, action) => {
        sliceState.snackbar.alert = {
          open: true,
          message: errorText(action, "Bilderrahmen konnte nicht entfernt werden"),
          severity: "error",
        };
        sliceState.snackbar.loading = {
          open: false,
          message: "",
        };
      })
      .addCase(frameOTPRequested, (sliceState) => {
        sliceState.snackbar.loading = {
          open: true,
          message: "Code wird erstellt",
        };
      })
      .addCase(frameOTPRecieved, (sliceState) => {
        sliceState.snackbar.alert = {
          open: true,
          message: "Code erstellt",
          severity: "success",
        };
        sliceState.snackbar.loading = {
          open: false,
          message: "",
        };
      })
      .addCase(frameOTPRequestFailed, (sliceState, action) => {
        sliceState.snackbar.alert = {
          open: true,
          message: errorText(action, "Code konnte nicht erstellt werden"),
          severity: "error",
        };
        sliceState.snackbar.loading = {
          open: false,
          message: "",
        };
      })
  },
  reducers: {
    registerFrameDialogOpened: (sliceState, action: { payload?: { code?: string } }) => {
      sliceState.dialogs.register.open = true;
      sliceState.dialogs.register.code = action.payload?.code ?? "";
    },
    registerFrameDialogClosed: (sliceState) => {
      sliceState.dialogs.register.open = false;
      sliceState.dialogs.register.code = "";
    },
    unregisterFrameDialogOpened: (sliceState, action) => {
      sliceState.dialogs.unregister.open = true;
      sliceState.dialogs.unregister.frameId = action.payload.frameId;
    },
    unregisterFrameDialogClosed: (sliceState) => {
      sliceState.dialogs.unregister.open = false;
      sliceState.dialogs.unregister.frameId = null;
    },
    alertSnackbarOpened: (frames, action) => {
      frames.snackbar.alert = {
        open: true,
        message: action.payload.message,
        severity: action.payload.severity,
      };
    },
    alertSnackbarClosed: (frames) => {
      frames.snackbar.alert = {
        ...frames.snackbar.alert,
        open: false,
      };
    },
    loadingSnackbarOpened: (frames, action) => {
      frames.snackbar.loading = {
        open: true,
        message: action.payload.message,
      };
    },
    loadingSnackbarClosed: (frames) => {
      frames.snackbar.loading = {
        ...frames.snackbar.loading,
        open: false,
      };
    },
    obtainFrameOTPDialogOpened: (sliceState, action) => {
      sliceState.dialogs.requestOTP.open = true;
      sliceState.dialogs.requestOTP.frameId = action.payload.frameId;
    },
    obtainFrameOTPDialogClosed: (sliceState) => {
      sliceState.dialogs.requestOTP.open = false;
      sliceState.dialogs.requestOTP.frameId = null;
    },
    frameReachabilityCheckStarted: (sliceState, action: PayloadAction<number>) => {
      sliceState.unreachable.checkingFrameId = action.payload;
    },
    frameUnreachable: (sliceState, action: PayloadAction<{ frameId: number, permissionDenied: boolean }>) => {
      sliceState.unreachable = { ...action.payload, checkingFrameId: null };
      sliceState.snackbar.alert = { open: true, message: "Bilderrahmen nicht erreichbar", severity: "error" };
    },
    frameReachabilityCleared: (sliceState) => {
      sliceState.unreachable.frameId = null;
      sliceState.unreachable.checkingFrameId = null;
      sliceState.dialogs.unreachable.open = false;
    },
    unreachableDialogOpened: (sliceState, action: PayloadAction<{ frameId: number }>) => {
      sliceState.dialogs.unreachable = { open: true, frameId: action.payload.frameId };
    },
    unreachableDialogClosed: (sliceState) => {
      sliceState.dialogs.unreachable.open = false;
    },
  },
});

export const openRegisterFrameDialog = (payload?: { code?: string }) => ({
  type: registerFrameDialogOpened.type,
  payload,
});

export const closeRegisterFrameDialog = () => ({
  type: registerFrameDialogClosed.type,
});

export const openUnregisterFrameDialog = (payload: { frameId: number }) => ({
  type: unregisterFrameDialogOpened.type,
  payload
});

export const closeUnregisterFrameDialog = () => ({
  type: unregisterFrameDialogClosed.type,
});

export const openFramesAlertSnackbar = (payload: {
  message: string;
  severity: string;
}) => ({
  type: alertSnackbarOpened.type,
  payload,
});

export const closeFramesAlertSnackbar = () => ({
  type: alertSnackbarClosed.type,
});

export const openFramesLoadingSnackbar = (payload: {
  message: string;
}) => ({
  type: loadingSnackbarOpened.type,
  payload,
});

export const closeFramesLoadingSnackbar = () => ({
  type: loadingSnackbarClosed.type,
});

export const openRequestOTPDialog = (payload: { frameId: number }) => ({
  type: obtainFrameOTPDialogOpened.type,
  payload
});

export const closeRequestOTPDialog = () => ({
  type: obtainFrameOTPDialogClosed.type,
});

export const {
  registerFrameDialogOpened,
  registerFrameDialogClosed,
  alertSnackbarOpened,
  alertSnackbarClosed,
  loadingSnackbarClosed,
  loadingSnackbarOpened,
  unregisterFrameDialogClosed,
  unregisterFrameDialogOpened,
  obtainFrameOTPDialogOpened,
  obtainFrameOTPDialogClosed,
  frameReachabilityCheckStarted,
  frameUnreachable,
  frameReachabilityCleared,
  unreachableDialogOpened,
  unreachableDialogClosed
} = framesSlice.actions;

export default framesSlice.reducer;

export const getDialogs = (state: RootState) =>
  state.ui.frames.dialogs;

export const getFramesSnackbar = (state: RootState) => state.ui.frames.snackbar;

export const getUnreachableFrame = (state: RootState) =>
  state.ui.frames.unreachable;
