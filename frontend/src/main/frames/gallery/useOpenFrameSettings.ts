import { useCallback } from "react";
import { useAppDispatch } from "@/store";
import { IFrame, isIFrameOTP } from "@/types";
import { obtainFrameOTP } from "@/store/entities/frames/frames.actions";
import { frameReachabilityCheckStarted, frameUnreachable, frameReachabilityCleared } from "@/store/ui/frames/frames.slice";
import { isLocalAddressReachable, queryLocalNetworkPermission } from "@/common/utils/localNetwork";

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
        const otp = await dispatch(obtainFrameOTP(frame.id));
        // The fragment never leaves the browser; the frame signs in with it and drops it.
        const url = isIFrameOTP(otp) ? `${address}/auth/sign-in#otp=${encodeURIComponent(otp.otp)}` : address;
        if (tab) tab.location.href = url;
        else window.location.assign(url);
    }, [dispatch]);

    // Opened on the click: a tab opened after the request would count as a popup.
    const openAnyway = useCallback(async (frame: IFrame) => {
        dispatch(frameReachabilityCleared());
        const tab = openBlankTab();
        if (!tab) return;
        await signIn(frame, tab);
    }, [dispatch, signIn]);

    const openSettings = useCallback(async (frame: IFrame) => {
        const permission = await queryLocalNetworkPermission();
        if (permission === "unsupported") return openAnyway(frame);
        if (permission === "denied") {
            dispatch(frameUnreachable({ frameId: frame.id, permissionDenied: true }));
            return;
        }
        dispatch(frameReachabilityCheckStarted(frame.id));
        // Probed first, so a missing Android permission shows up here instead of as a browser error page.
        if (!(await isLocalAddressReachable(frameAddress(frame)))) {
            dispatch(frameUnreachable({ frameId: frame.id, permissionDenied: false }));
            return;
        }
        dispatch(frameReachabilityCleared());
        // A permission prompt during the probe can outlast the click's popup allowance.
        await signIn(frame, openBlankTab());
    }, [dispatch, openAnyway, signIn]);

    return { openSettings, openAnyway };
};
