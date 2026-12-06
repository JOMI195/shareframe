import { useCallback } from "react";
import { useAppDispatch } from "@/store";
import { IFrame, isIFrameOTP } from "@/types";
import { obtainFrameOTP } from "@/store/entities/frames/frames.actions";
import { localNetworkBlocked, unreachableDialogClosed } from "@/store/ui/frames/frames.slice";
import { queryLocalNetworkPermission } from "@/common/utils/localNetwork";

const frameAddress = (frame: IFrame) => `http://${frame.local_ip_address}`;

const openBlankTab = () => {
    const tab = window.open("", "_blank");
    if (tab) tab.opener = null;
    return tab;
};

export const useOpenFrameSettings = () => {
    const dispatch = useAppDispatch();

    const signIn = useCallback(async (frame: IFrame, tab: Window | null) => {
        const address = frameAddress(frame);
        const otp = await dispatch(obtainFrameOTP(frame.id, { forSignIn: true }));
        // The fragment never leaves the browser; the frame signs in with it and drops it.
        const url = isIFrameOTP(otp) ? `${address}/auth/sign-in#otp=${encodeURIComponent(otp.otp)}` : address;
        if (tab) tab.location.href = url;
        else window.location.assign(url);
    }, [dispatch]);

    // Opened on the click: a tab opened after the request would count as a popup.
    const openAnyway = useCallback(async (frame: IFrame) => {
        dispatch(unreachableDialogClosed());
        const tab = openBlankTab();
        if (!tab) return;
        await signIn(frame, tab);
    }, [dispatch, signIn]);

    const openSettings = useCallback(async (frame: IFrame) => {
        if ((await queryLocalNetworkPermission()) === "denied") {
            dispatch(localNetworkBlocked(frame.id));
            return;
        }
        dispatch(unreachableDialogClosed());
        await signIn(frame, openBlankTab());
    }, [dispatch, signIn]);

    return { openSettings, openAnyway };
};
