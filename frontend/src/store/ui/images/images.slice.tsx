import { RootState } from "@/store";
import { createImageFailed, createImageFulfilled, createImagePending, createImageProgress, deactivateSentImageFailed, deactivateSentImageFulfilled, deactivateSentImagePending, cancelScheduledSentImageFailed, cancelScheduledSentImageFulfilled, cancelScheduledSentImagePending, sendScheduledSentImageNowFailed, sendScheduledSentImageNowFulfilled, sendScheduledSentImageNowPending, deleteImageFailed, deleteImageFulfilled, deleteImagePending, imagesRequestFailed, sendImageToUserFramePending, sentImagesRequestFailed, createOverlayPresetFailed, createOverlayPresetFulfilled, deleteOverlayPresetFailed, deleteOverlayPresetFulfilled, overlayPresetsRequestFailed } from "@/store/entities/images/images.slice";
import { IImage } from "@/types";
import { AlertColor } from "@mui/material";
import { routeChanged, closeOpenDialogs } from "@/store/ui/navigation/navigation.slice";
import { createSlice, PayloadAction } from "@reduxjs/toolkit";
import type { SnackbarLink } from "@/common/components/snackbars/alertSnackbar";

export type ScheduledSentImageAction = 'sendNow' | 'cancel';

type SliceState = {
  dialogs: {
    create: { open: boolean },
    delete: { open: boolean, imagesToDelete: IImage[] },
    preview: {
      open: boolean;
      selectedImage: IImage | null
    },
    sendToFrame: { open: boolean, imagesToSend: IImage[], presetReceivers: string[] },
    deactivate: { open: boolean, sentImageId: number | null },
    scheduledAction: { open: boolean, sentImageId: number | null, action: ScheduledSentImageAction | null },
    // receiver: set when the selection was started for one friend.
    selection: { open: boolean, selectedImages: IImage[], receiver?: string | null },
  };
  // Set from another page to open the editor once the photos page is shown.
  uploadRequested: boolean;
  snackbar: {
    alert: { open: boolean; message: string; severity: AlertColor; link?: SnackbarLink };
    loading: { open: boolean; message: string; };
  };
};

const initialState: SliceState = {
  dialogs: {
    create: { open: false },
    delete: { open: false, imagesToDelete: [] },
    preview: {
      open: false,
      selectedImage: null
    },
    sendToFrame: { open: false, imagesToSend: [], presetReceivers: [] },
    deactivate: { open: false, sentImageId: null },
    scheduledAction: { open: false, sentImageId: null, action: null },
    selection: { open: false, selectedImages: [], receiver: null },
  },
  uploadRequested: false,
  snackbar: {
    alert: { open: false, message: "", severity: "success" },
    loading: { open: false, message: "", },
  },
};

const showLoading = (sliceState: SliceState, message: string) => {
  sliceState.snackbar.loading = { open: true, message };
};

const showAlert = (sliceState: SliceState, message: string, severity: AlertColor, link?: SnackbarLink) => {
  sliceState.snackbar.alert = { open: true, message, severity, ...(link && { link }) };
  sliceState.snackbar.loading = { open: false, message: "" };
};

const imagesSlice = createSlice({
  name: "images",
  initialState,
  extraReducers: (builder) => {
    builder
      .addCase(routeChanged, (sliceState) => {
        closeOpenDialogs(sliceState.dialogs);
      })
      // .addCase(imagesRequested, (sliceState) => {
      //   sliceState.snackbar.loading = {
      //     open: true,
      //     message: "Bilder laden",
      //   };
      // })
      // .addCase(imagesReceived, (sliceState) => {
      //   sliceState.snackbar.loading = {
      //     open: false,
      //     message: "",
      //   };
      // })
      .addCase(imagesRequestFailed, (sliceState) => {
        sliceState.snackbar.alert = {
          open: true,
          message: "Fotos konnten nicht geladen werden",
          severity: "error",
        };
        sliceState.snackbar.loading = {
          open: false,
          message: "",
        };
      })
      .addCase(overlayPresetsRequestFailed, (sliceState) => {
        sliceState.snackbar.alert = { open: true, message: "Vorlagen konnten nicht geladen werden", severity: "error" };
      })
      .addCase(createOverlayPresetFulfilled, (sliceState) => {
        sliceState.snackbar.alert = { open: true, message: "Vorlage gespeichert", severity: "success" };
      })
      .addCase(createOverlayPresetFailed, (sliceState, action: PayloadAction<string | undefined>) => {
        sliceState.snackbar.alert = {
          open: true,
          message: action.payload
            ? `Vorlage speichern fehlgeschlagen: ${action.payload}`
            : "Vorlage speichern fehlgeschlagen",
          severity: "error",
        };
      })
      .addCase(deleteOverlayPresetFulfilled, (sliceState) => {
        sliceState.snackbar.alert = { open: true, message: "Vorlage gelöscht", severity: "success" };
      })
      .addCase(deleteOverlayPresetFailed, (sliceState) => {
        sliceState.snackbar.alert = { open: true, message: "Vorlage konnte nicht gelöscht werden", severity: "error" };
      })
      .addCase(createImagePending, (sliceState) => {
        sliceState.snackbar.loading = {
          open: true,
          message: "Foto wird hochgeladen",
        };
      })
      .addCase(createImageProgress, (sliceState, action: PayloadAction<number>) => {
        sliceState.snackbar.loading = {
          open: true,
          message: `Foto wird hochgeladen (${action.payload} %)`,
        };
      })
      .addCase(createImageFulfilled, (sliceState) => {
        sliceState.snackbar.alert = {
          open: true,
          message: "Foto hochgeladen",
          severity: "success",
        };
        sliceState.snackbar.loading = {
          open: false,
          message: "",
        };
      })
      .addCase(createImageFailed, (sliceState, action: PayloadAction<string | undefined>) => {
        sliceState.snackbar.alert = {
          open: true,
          message: action.payload
            ? `Foto hochladen fehlgeschlagen: ${action.payload}`
            : "Foto hochladen fehlgeschlagen",
          severity: "error",
        };
        sliceState.snackbar.loading = {
          open: false,
          message: "",
        };
      })
      .addCase(deleteImagePending, (sliceState) => {
        sliceState.snackbar.loading = {
          open: true,
          message: "Fotos werden gelöscht",
        };
      })
      .addCase(deleteImageFulfilled, (sliceState) => {
        sliceState.snackbar.alert = {
          open: true,
          message: "Fotos gelöscht",
          severity: "success",
        };
        sliceState.snackbar.loading = {
          open: false,
          message: "",
        };
      })
      .addCase(deleteImageFailed, (sliceState) => {
        sliceState.snackbar.alert = {
          open: true,
          message: "Fotos konnten nicht gelöscht werden",
          severity: "error",
        };
        sliceState.snackbar.loading = {
          open: false,
          message: "",
        };
      })
      // .addCase(sentImagesRequested, (sliceState) => {
      //   sliceState.snackbar.loading = {
      //     open: true,
      //     message: "Gesendete Bilder laden",
      //   };
      // })
      // .addCase(sentImagesReceived, (sliceState) => {
      //   sliceState.snackbar.loading = {
      //     open: false,
      //     message: "",
      //   };
      // })
      .addCase(sentImagesRequestFailed, (sliceState) => {
        sliceState.snackbar.alert = {
          open: true,
          message: "Gesendete Fotos konnten nicht geladen werden",
          severity: "error",
        };
        sliceState.snackbar.loading = {
          open: false,
          message: "",
        };
      })
      .addCase(sendImageToUserFramePending, (sliceState) => {
        sliceState.snackbar.loading = {
          open: true,
          message: "Fotos werden gesendet",
        };
      })
      .addCase(deactivateSentImagePending, (sliceState) => {
        sliceState.snackbar.loading = {
          open: true,
          message: "Foto wird deaktiviert",
        };
      })
      .addCase(deactivateSentImageFulfilled, (sliceState) => {
        sliceState.snackbar.alert = {
          open: true,
          message: "Foto deaktiviert",
          severity: "success",
        };
        sliceState.snackbar.loading = {
          open: false,
          message: "",
        };
      })
      .addCase(deactivateSentImageFailed, (sliceState) => {
        sliceState.snackbar.alert = {
          open: true,
          message: "Foto konnte nicht deaktiviert werden",
          severity: "error",
        };
        sliceState.snackbar.loading = {
          open: false,
          message: "",
        };
      })
      .addCase(cancelScheduledSentImagePending, (sliceState) => {
        showLoading(sliceState, "Sendung wird abgebrochen");
      })
      .addCase(cancelScheduledSentImageFulfilled, (sliceState) => {
        showAlert(sliceState, "Sendung abgebrochen", "success");
      })
      .addCase(cancelScheduledSentImageFailed, (sliceState) => {
        showAlert(sliceState, "Sendung konnte nicht abgebrochen werden", "error");
      })
      .addCase(sendScheduledSentImageNowPending, (sliceState) => {
        showLoading(sliceState, "Foto wird gesendet");
      })
      .addCase(sendScheduledSentImageNowFulfilled, (sliceState) => {
        showAlert(sliceState, "Foto gesendet", "success");
      })
      .addCase(sendScheduledSentImageNowFailed, (sliceState) => {
        showAlert(sliceState, "Foto konnte nicht gesendet werden", "error");
      })
  },
  reducers: {
    createImageDialogOpened: (sliceState) => {
      sliceState.dialogs.create.open = true;
      sliceState.uploadRequested = false;
    },
    uploadRequested: (sliceState) => {
      sliceState.uploadRequested = true;
    },
    createImageDialogClosed: (sliceState) => {
      sliceState.dialogs.create.open = false;
    },
    deleteImageDialogOpened: (sliceState) => {
      sliceState.dialogs.delete.imagesToDelete = sliceState.dialogs.selection.selectedImages;
      sliceState.dialogs.delete.open = true;
    },
    deleteImageDialogClosed: (sliceState) => {
      sliceState.dialogs.delete.open = false;
      sliceState.dialogs.delete.imagesToDelete = [];
    },
    previewImageDialogOpened: (sliceState, action) => {
      sliceState.dialogs.selection.selectedImages = [];
      sliceState.dialogs.preview.open = true;
      sliceState.dialogs.preview.selectedImage = action.payload.image
    },
    previewImageDialogClosed: (sliceState) => {
      sliceState.dialogs.preview.open = false;
      sliceState.dialogs.preview.selectedImage = null;
      sliceState.dialogs.selection.selectedImages = [];
    },
    sendImageToUserFrameDialogOpened: {
      reducer: (sliceState, action: PayloadAction<{ images: IImage[] } | undefined>) => {
        sliceState.dialogs.sendToFrame.imagesToSend = action.payload?.images ?? sliceState.dialogs.selection.selectedImages;
        const receiver = action.payload?.images ? null : sliceState.dialogs.selection.receiver;
        sliceState.dialogs.sendToFrame.presetReceivers = receiver ? [receiver] : [];
        sliceState.dialogs.sendToFrame.open = true;
      },
      prepare: (payload?: { images: IImage[] }) => ({ payload }),
    },
    sendImageToUserFrameDialogClosed: (sliceState) => {
      sliceState.dialogs.sendToFrame.open = false;
      sliceState.dialogs.sendToFrame.imagesToSend = [];
      sliceState.dialogs.sendToFrame.presetReceivers = [];
    },
    deactivateSendImageToUserFrameDialogOpened: (sliceState, action) => {
      sliceState.dialogs.deactivate.open = true;
      sliceState.dialogs.deactivate.sentImageId = action.payload.sentImageId;
    },
    deactivateSendImageToUserFrameDialogClosed: (sliceState) => {
      sliceState.dialogs.deactivate.open = false;
      sliceState.dialogs.deactivate.sentImageId = null;
    },
    scheduledSentImageDialogOpened: (sliceState, action: PayloadAction<{ sentImageId: number, action: ScheduledSentImageAction }>) => {
      sliceState.dialogs.scheduledAction = { open: true, ...action.payload };
    },
    scheduledSentImageDialogClosed: (sliceState) => {
      sliceState.dialogs.scheduledAction.open = false;
      sliceState.dialogs.scheduledAction.sentImageId = null;
    },
    selectionDialogOpened: (sliceState, action: PayloadAction<{ receiver?: string } | undefined>) => {
      sliceState.dialogs.selection.selectedImages = [];
      sliceState.dialogs.selection.receiver = action.payload?.receiver ?? null;
      sliceState.dialogs.selection.open = true;
    },
    selectionDialogClosed: (sliceState) => {
      sliceState.dialogs.selection.open = false;
      sliceState.dialogs.selection.selectedImages = [];
      sliceState.dialogs.selection.receiver = null;
    },
    imageSelected: (sliceState, action: PayloadAction<{ image: IImage; keepImageOnReSelect?: boolean }>) => {
      const { image, keepImageOnReSelect = false } = action.payload;
      const elementIndex = sliceState.dialogs.selection.selectedImages.findIndex(
        (img: IImage) => img.id === image.id
      );

      if (elementIndex === -1) {
        sliceState.dialogs.selection.selectedImages[
          sliceState.dialogs.selection.selectedImages.length
        ] = image;
      } else if (!keepImageOnReSelect) {
        sliceState.dialogs.selection.selectedImages.splice(elementIndex, 1);
      }
      // If keepImageOnReSelect is true and image is found, do nothing (keep it selected)
    },
    imagesSelected: (sliceState, action: PayloadAction<IImage[]>) => {
      const selected = sliceState.dialogs.selection.selectedImages;
      const ids = new Set(selected.map((image) => image.id));
      selected.push(...action.payload.filter((image) => !ids.has(image.id)));
    },
    selectionCleared: (sliceState) => {
      sliceState.dialogs.selection.selectedImages = [];
    },
    alertSnackbarOpened: (images, action) => {
      images.snackbar.alert = {
        open: true,
        message: action.payload.message,
        severity: action.payload.severity,
      };
    },
    sendToFramesFinished: (images, action: PayloadAction<{ message: string; severity: AlertColor; link?: SnackbarLink }>) => {
      showAlert(images, action.payload.message, action.payload.severity, action.payload.link);
    },
    alertSnackbarClosed: (images) => {
      images.snackbar.alert = {
        ...images.snackbar.alert,
        open: false,
      };
    },
    loadingSnackbarOpened: (images, action) => {
      images.snackbar.loading = {
        open: true,
        message: action.payload.message,
      };
    },
    loadingSnackbarClosed: (images) => {
      images.snackbar.loading = {
        ...images.snackbar.loading,
        open: false,
      };
    },
  },
});

export const openCreateImageDialog = () => ({
  type: createImageDialogOpened.type,
});

export const closeCreateImageDialog = () => ({
  type: createImageDialogClosed.type,
});

export const openDeleteImageDialog = () => ({
  type: deleteImageDialogOpened.type,
});

export const closeDeleteImageDialog = () => ({
  type: deleteImageDialogClosed.type,
});

export const openPreviewImageDialog = (payload: { image: IImage }) => ({
  type: previewImageDialogOpened.type,
  payload
});

export const closePreviewImageDialog = () => ({
  type: previewImageDialogClosed.type,
});

// Without images it sends the current selection.
export const openSendImageToUserFrameDialog = (payload?: { images: IImage[] }) => ({
  type: sendImageToUserFrameDialogOpened.type,
  payload,
});

export const closeSendImageToUserFrameDialog = () => ({
  type: sendImageToUserFrameDialogClosed.type,
});

export const openDeactivateSendImageFrameDialog = (payload: { sentImageId: number }) => ({
  type: deactivateSendImageToUserFrameDialogOpened.type,
  payload
});

export const closeDeactivateSendImageFrameDialog = () => ({
  type: deactivateSendImageToUserFrameDialogClosed.type,
});

export const openScheduledSentImageDialog = (payload: { sentImageId: number, action: ScheduledSentImageAction }) => ({
  type: scheduledSentImageDialogOpened.type,
  payload
});

export const closeScheduledSentImageDialog = () => ({
  type: scheduledSentImageDialogClosed.type,
});

export const openSelectionDialog = (payload?: { receiver?: string }) => ({
  type: selectionDialogOpened.type,
  payload,
});

export const closeSelectionDialog = () => ({
  type: selectionDialogClosed.type,
});

export const selectImage = (payload: { image: IImage; keepImageOnReSelect?: boolean }) => ({
  type: imageSelected.type,
  payload,
});

export const openImagesAlertSnackbar = (payload: {
  message: string;
  severity: string;
}) => ({
  type: alertSnackbarOpened.type,
  payload,
});

export const closeImagesAlertSnackbar = () => ({
  type: alertSnackbarClosed.type,
});

export const openImagesLoadingSnackbar = (payload: {
  message: string;
}) => ({
  type: loadingSnackbarOpened.type,
  payload,
});

export const selectImages = (images: IImage[]) => ({
  type: imagesSelected.type,
  payload: images,
});

export const clearSelection = () => ({
  type: selectionCleared.type,
});

export const closeImagesLoadingSnackbar = () => ({
  type: loadingSnackbarClosed.type,
});

export const getUploadRequested = (state: RootState) => state.ui.images.uploadRequested;

export const {
  uploadRequested,
  sendToFramesFinished,
  createImageDialogOpened,
  createImageDialogClosed,
  alertSnackbarOpened,
  alertSnackbarClosed,
  loadingSnackbarClosed,
  loadingSnackbarOpened,
  deleteImageDialogClosed,
  deleteImageDialogOpened,
  previewImageDialogClosed,
  previewImageDialogOpened,
  sendImageToUserFrameDialogClosed,
  sendImageToUserFrameDialogOpened,
  deactivateSendImageToUserFrameDialogClosed,
  deactivateSendImageToUserFrameDialogOpened,
  scheduledSentImageDialogClosed,
  scheduledSentImageDialogOpened,
  selectionDialogOpened,
  selectionDialogClosed,
  imageSelected,
  imagesSelected,
  selectionCleared,
} = imagesSlice.actions;

export default imagesSlice.reducer;

export const getDialogs = (state: RootState) => state.ui.images.dialogs;
export const getImagesSnackbar = (state: RootState) => state.ui.images.snackbar;
