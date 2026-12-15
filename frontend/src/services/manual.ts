import http from "@/services/httpService";
import { AppDispatch } from "@/store";
import { getManualUrl } from "@/assets/endpoints/api/manualEndpoints";
import { openFramesAlertSnackbar } from "@/store/ui/frames/frames.slice";

export const downloadManual = () => async (dispatch: AppDispatch) => {
  try {
    const response = await http.get(getManualUrl(), { responseType: "blob" });
    const url = window.URL.createObjectURL(new Blob([response.data], { type: "application/pdf" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "ShareFrame-Anleitung.pdf";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
  } catch {
    dispatch(openFramesAlertSnackbar({ message: "Die Anleitung konnte nicht geladen werden.", severity: "error" }));
  }
};
