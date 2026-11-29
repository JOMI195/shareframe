import { RootState } from "@/store";
import { IImagesPaginated, ISentImage, ISentImagesFilters, ISentImagesPaginated, IOverlayPreset } from "@/types";
import { createSlice, PayloadAction } from "@reduxjs/toolkit";
import { signedOut } from "@/store/entities/authentication/authentication.slice";

type SliceState = {
  api: {
    loading: boolean;
    sending: boolean;
    lastFetch: number | null;
    // A failed list load, so the gallery can offer a retry instead of looking empty.
    imagesFailed: boolean;
    sentImagesFailed: boolean;
    // The stored results belong to another page or filter, so the gallery must not show them.
    imagesStale: boolean;
    sentImagesStale: boolean;
    // The latest list request; an older response that lands after it is dropped.
    imagesRequestKey: string | null;
    sentImagesRequestKey: string | null;
  };
  imagesPaginated: IImagesPaginated;
  imagesPaginatedPageSize: number;
  sentImagesPaginated: ISentImagesPaginated;
  sentImagesPaginatedPageSize: number;
  sentImagesFilters: ISentImagesFilters;
  overlayPresets: {
    items: IOverlayPreset[];
    loaded: boolean;
    saving: boolean;
  };
};

const initialState: SliceState = {
  api: {
    loading: false,
    sending: false,
    lastFetch: null,
    imagesFailed: false,
    sentImagesFailed: false,
    imagesStale: false,
    sentImagesStale: false,
    imagesRequestKey: null,
    sentImagesRequestKey: null,
  },
  imagesPaginated: {
    count: 0,
    next: null,
    previous: null,
    page: 1,
    results: []
  },
  imagesPaginatedPageSize: 10,
  sentImagesPaginated: {
    count: 0,
    next: null,
    previous: null,
    results: [],
    page: 1,
  },
  sentImagesPaginatedPageSize: 10,
  sentImagesFilters: {
    status: 'all',
    shipping: 'all',
    sender: '',
    receiver: '',
  },
  overlayPresets: {
    items: [],
    loaded: false,
    saving: false,
  },
};

const replaceSentImage = (sliceState: SliceState, updatedImage: ISentImage) => {
  const index = sliceState.sentImagesPaginated.results.findIndex(
    (image) => image.id === updatedImage.id
  );
  if (index !== -1) {
    sliceState.sentImagesPaginated.results[index] = updatedImage;
  }
};

const resetApiState = (sliceState: SliceState) => {
  sliceState.api.loading = false;
  sliceState.api.sending = false;
};

const isOutdated = (latestKey: string | null, action: unknown) => {
  const requestKey = (action as { meta?: { requestKey?: string } }).meta?.requestKey;
  return Boolean(latestKey && requestKey && requestKey !== latestKey);
};

const imagesSlice = createSlice({
  name: "images",
  initialState,
  reducers: {
    imagesRequested: (sliceState, action: PayloadAction<string | undefined>) => {
      sliceState.api.loading = true;
      sliceState.api.imagesFailed = false;
      sliceState.api.imagesRequestKey = action.payload ?? null;
    },
    imagesReceived: (sliceState, action) => {
      if (isOutdated(sliceState.api.imagesRequestKey, action)) return;
      sliceState.imagesPaginated = {
        ...action.payload,
        page: sliceState.imagesPaginated.page,
      };
      sliceState.api.imagesStale = false;
      sliceState.api.lastFetch = Date.now();
      resetApiState(sliceState);
    },
    imagesRequestFailed: (sliceState) => {
      resetApiState(sliceState);
      sliceState.api.imagesFailed = true;
    },
    imagesPageSet: (sliceState, action) => {
      if (action.payload !== sliceState.imagesPaginated.page) sliceState.api.imagesStale = true;
      sliceState.imagesPaginated.page = action.payload;
    },
    imagesPageSizeSet: (sliceState, action) => {
      sliceState.imagesPaginatedPageSize = action.payload;
    },
    createImagePending: (sliceState) => {
      sliceState.api.sending = true;
    },
    createImageProgress: (_sliceState, _action: PayloadAction<number>) => {
    },
    createImageFulfilled: (sliceState, action) => {
      sliceState.imagesPaginated.results.unshift(action.payload);
      sliceState.imagesPaginated.count += 1;
      sliceState.api.lastFetch = Date.now();
      resetApiState(sliceState);
    },
    createImageFailed: (sliceState) => {
      resetApiState(sliceState);
    },
    deleteImagePending: (sliceState) => {
      sliceState.api.sending = true;
    },
    deleteImageFulfilled: (sliceState, action) => {
      const oldCreation = action.payload;
      const index = sliceState.imagesPaginated.results.findIndex(
        (image) => image.created_at === oldCreation.created_at
      );
      if (index !== -1) {
        sliceState.imagesPaginated.results.splice(index, 1);
        sliceState.imagesPaginated.count -= 1;
      }
      resetApiState(sliceState);
    },
    deleteImageFailed: (sliceState) => {
      resetApiState(sliceState);
    },
    downloadImageRequested: (_sliceState) => {
    },
    downloadImageReceived: (_sliceState) => {
    },
    downloadImageFailed: (_sliceState) => {
    },
    sentImagesRequested: (sliceState, action: PayloadAction<string | undefined>) => {
      sliceState.api.loading = true;
      sliceState.api.sentImagesFailed = false;
      sliceState.api.sentImagesRequestKey = action.payload ?? null;
    },
    sentImagesReceived: (sliceState, action) => {
      if (isOutdated(sliceState.api.sentImagesRequestKey, action)) return;
      sliceState.sentImagesPaginated = {
        ...action.payload,
        page: sliceState.sentImagesPaginated.page,
      };
      sliceState.api.sentImagesStale = false;
      sliceState.api.lastFetch = Date.now();
      resetApiState(sliceState);
    },
    sentImagesRequestFailed: (sliceState) => {
      resetApiState(sliceState);
      sliceState.api.sentImagesFailed = true;
    },
    sentImagesPageSet: (sliceState, action) => {
      if (action.payload !== sliceState.sentImagesPaginated.page) sliceState.api.sentImagesStale = true;
      sliceState.sentImagesPaginated.page = action.payload;
    },
    sentImagesPageSizeSet: (sliceState, action) => {
      sliceState.sentImagesPaginatedPageSize = action.payload;
    },
    sentImagesFiltersSet: (sliceState, action) => {
      sliceState.api.sentImagesStale = true;
      sliceState.sentImagesFilters = {
        ...sliceState.sentImagesFilters,
        ...action.payload,
      };
    },
    sendImageToUserFramePending: (sliceState) => {
      sliceState.api.sending = true;
    },
    sendImageToUserFrameFulfilled: (sliceState) => {
      resetApiState(sliceState);
    },
    sendImageToUserFrameFailed: (sliceState) => {
      resetApiState(sliceState);
    },
    deactivateSentImagePending: (sliceState) => {
      sliceState.api.sending = true;
    },
    deactivateSentImageFulfilled: (sliceState, action: PayloadAction<ISentImage>) => {
      replaceSentImage(sliceState, action.payload);
      resetApiState(sliceState);
    },
    deactivateSentImageFailed: (sliceState) => {
      resetApiState(sliceState);
    },
    cancelScheduledSentImagePending: (sliceState) => {
      sliceState.api.sending = true;
    },
    cancelScheduledSentImageFulfilled: (sliceState, action: PayloadAction<number>) => {
      const sentImages = sliceState.sentImagesPaginated;
      const cancelled = sentImages.results.find((image) => image.id === action.payload);
      const remaining = sentImages.results.filter((image) => image.id !== action.payload);
      // The count is of sends, so it drops only with the last receiver of one.
      if (cancelled && !remaining.some((image) => image.group === cancelled.group)) sentImages.count -= 1;
      sentImages.results = remaining;
      resetApiState(sliceState);
    },
    cancelScheduledSentImageFailed: (sliceState) => {
      resetApiState(sliceState);
    },
    sendScheduledSentImageNowPending: (sliceState) => {
      sliceState.api.sending = true;
    },
    sendScheduledSentImageNowFulfilled: (sliceState, action: PayloadAction<ISentImage>) => {
      replaceSentImage(sliceState, action.payload);
      resetApiState(sliceState);
    },
    sendScheduledSentImageNowFailed: (sliceState) => {
      resetApiState(sliceState);
    },
    overlayPresetsReceived: (sliceState, action: PayloadAction<IOverlayPreset[]>) => {
      sliceState.overlayPresets.items = action.payload;
      sliceState.overlayPresets.loaded = true;
    },
    overlayPresetsRequestFailed: () => {
    },
    createOverlayPresetPending: (sliceState) => {
      sliceState.overlayPresets.saving = true;
    },
    createOverlayPresetFulfilled: (sliceState, action: PayloadAction<IOverlayPreset>) => {
      sliceState.overlayPresets.items.push(action.payload);
      sliceState.overlayPresets.saving = false;
    },
    createOverlayPresetFailed: (sliceState) => {
      sliceState.overlayPresets.saving = false;
    },
    deleteOverlayPresetFulfilled: (sliceState, action: PayloadAction<number>) => {
      sliceState.overlayPresets.items = sliceState.overlayPresets.items.filter((preset) => preset.id !== action.payload);
    },
    deleteOverlayPresetFailed: () => {
    },
  },
  extraReducers: (builder) => {
    // The next user on this device must not see the previous one's photos.
    builder.addCase(signedOut, () => initialState);
  },
});

export const {
  imagesRequested,
  imagesReceived,
  imagesRequestFailed,
  imagesPageSet,
  imagesPageSizeSet,
  createImagePending,
  createImageProgress,
  createImageFailed,
  createImageFulfilled,
  deleteImageFailed,
  deleteImageFulfilled,
  deleteImagePending,
  downloadImageRequested,
  downloadImageReceived,
  downloadImageFailed,
  sentImagesReceived,
  sentImagesRequestFailed,
  sentImagesRequested,
  sentImagesPageSet,
  sentImagesPageSizeSet,
  sentImagesFiltersSet,
  sendImageToUserFrameFailed,
  sendImageToUserFrameFulfilled,
  sendImageToUserFramePending,
  deactivateSentImageFailed,
  deactivateSentImageFulfilled,
  deactivateSentImagePending,
  cancelScheduledSentImagePending,
  cancelScheduledSentImageFulfilled,
  cancelScheduledSentImageFailed,
  sendScheduledSentImageNowPending,
  sendScheduledSentImageNowFulfilled,
  sendScheduledSentImageNowFailed,
  overlayPresetsReceived,
  overlayPresetsRequestFailed,
  createOverlayPresetPending,
  createOverlayPresetFulfilled,
  createOverlayPresetFailed,
  deleteOverlayPresetFulfilled,
  deleteOverlayPresetFailed,
} = imagesSlice.actions;
export default imagesSlice.reducer;

export const getApi = (state: RootState) => state.entities.images.api;
export const getApiState = (state: RootState) => state.entities.images.api.loading || state.entities.images.api.sending;

export const getImagesPaginated = (state: RootState) => state.entities.images.imagesPaginated;
export const getImagesPaginatedPageSize = (state: RootState) => state.entities.images.imagesPaginatedPageSize;

export const getSentImagesPaginated = (state: RootState) => state.entities.images.sentImagesPaginated;
export const getSentImagesPaginatedPageSize = (state: RootState) => state.entities.images.sentImagesPaginatedPageSize;
export const getSentImagesFilters = (state: RootState) => state.entities.images.sentImagesFilters;
export const getOverlayPresets = (state: RootState) => state.entities.images.overlayPresets;
