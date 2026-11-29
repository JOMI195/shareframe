import * as ImagesSlice from "./images.slice";
import { apiRequest } from "@/common/utils/constants/api.constants";
import * as ImagesEndpoints from "@/assets/endpoints/api/imagesEndpoints";
import * as FramesEndpoints from "@/assets/endpoints/api/framesEndpoints";
import { AppDispatch } from "@/store";
import http from "@/services/httpService";
import { IOverlayPresetDraft } from "@/types";

export const fetchImages = (
  page: number = 1,
  page_size: number = 10
) => {
  const url = ImagesEndpoints.getImagesPaginatedUrl(page, page_size);
  return apiRequest({
    url,
    onStart: ImagesSlice.imagesRequested.type,
    onStartPayload: url,
    onSuccess: ImagesSlice.imagesReceived.type,
    onSuccessMeta: { requestKey: url },
    onError: ImagesSlice.imagesRequestFailed.type,
  });
};

export const setImagesPaginatedPage = (page: number) => ({
  type: ImagesSlice.imagesPageSet.type,
  payload: page,
});

export const setImagesPaginatedPageSize = (pageSize: number) => ({
  type: ImagesSlice.imagesPageSizeSet.type,
  payload: pageSize,
});

export const uploadImage = (
  image: File,
  upload_image_sha256_hex_hash: string,
  autoDeleteAfterPeriod: boolean = true,
) =>
  apiRequest({
    url: ImagesEndpoints.getImagesUrl(),
    method: "post",

    onStart: ImagesSlice.createImagePending.type,
    onSuccess: ImagesSlice.createImageFulfilled.type,
    onError: ImagesSlice.createImageFailed.type,
    onUploadProgress: ImagesSlice.createImageProgress.type,

    onStartPayload: image.name ? image.name : null,
    data: {
      image: image,
      upload_image_sha256_hex_hash: upload_image_sha256_hex_hash,
      auto_delete_after_period: autoDeleteAfterPeriod
    },
    headers: {
      'content-type': 'multipart/form-data'
    },
  });

export const deleteImage = (imageId: number, imageName: string) =>
  apiRequest({
    url: ImagesEndpoints.getImagesDetailUrl(imageId),
    method: "delete",

    onStart: ImagesSlice.deleteImagePending.type,
    onSuccess: ImagesSlice.deleteImageFulfilled.type,
    onError: ImagesSlice.deleteImageFailed.type,

    onStartPayload: imageName,
  });

export const fetchSentImagesPaginated = (
  page: number = 1,
  page_size: number = 12,
  filters?: {
    status?: string;
    shipping?: string;
    sender?: string;
    receiver?: string;
  }
) => {
  const params = new URLSearchParams({
    page: page.toString(),
    page_size: page_size.toString(),
  });

  // Add filters to params if they exist
  if (filters) {
    if (filters.status && filters.status !== 'all') {
      params.append('status', filters.status);
    }
    if (filters.shipping && filters.shipping !== 'all') {
      params.append('shipping', filters.shipping);
    }
    if (filters.sender) {
      params.append('sender', filters.sender);
    }
    if (filters.receiver) {
      params.append('receiver', filters.receiver);
    }
  }

  const url = `${ImagesEndpoints.getSentImagesUrl()}?${params.toString()}`;
  return apiRequest({
    url,
    onStart: ImagesSlice.sentImagesRequested.type,
    onStartPayload: url,
    onSuccess: ImagesSlice.sentImagesReceived.type,
    onSuccessMeta: { requestKey: url },
    onError: ImagesSlice.sentImagesRequestFailed.type,
  });
};

export const setSentImagesPaginatedPage = (page: number) => ({
  type: ImagesSlice.sentImagesPageSet.type,
  payload: page,
});

export const setSentImagesPaginatedPageSize = (pageSize: number) => ({
  type: ImagesSlice.sentImagesPageSizeSet.type,
  payload: pageSize,
});

export const setSentImagesFilters = (filters: {
  status?: string;
  shipping?: string;
  sender?: string;
  receiver?: string;
}) => ({
  type: ImagesSlice.sentImagesFiltersSet.type,
  payload: filters,
});

export const sendImageToUserFrames = (
  reciever_username: string,
  image_id: number,
  expiry_unix_timestamp: string,
  scheduled_unix_timestamp?: number,
  send_batch?: string
) =>
  apiRequest({
    url: FramesEndpoints.getSentImageToFrameUrl(),
    method: "post",
    onStart: ImagesSlice.sendImageToUserFramePending.type,
    onSuccess: ImagesSlice.sendImageToUserFrameFulfilled.type,
    onError: ImagesSlice.sendImageToUserFrameFailed.type,
    data: {
      "reciever_username": reciever_username,
      "image_id": image_id,
      "expiry_unix_timestamp": expiry_unix_timestamp,
      ...(scheduled_unix_timestamp !== undefined && { "scheduled_unix_timestamp": scheduled_unix_timestamp }),
      ...(send_batch !== undefined && { "send_batch": send_batch })
    }
  });

export const deactivateSentImage = (sentImageId: number) =>
  apiRequest({
    url: ImagesEndpoints.getSentImagesDeactivateUrl(sentImageId),
    method: "post",
    onStart: ImagesSlice.deactivateSentImagePending.type,
    onSuccess: ImagesSlice.deactivateSentImageFulfilled.type,
    onError: ImagesSlice.deactivateSentImageFailed.type,
  });

export const downloadImage = (url: string, fileName: string) => {
  return async (dispatch: AppDispatch) => {
    try {
      dispatch({ type: ImagesSlice.downloadImageRequested.type });
      await http.get(
        url,
        {
          responseType: "blob",
        }
      ).then(response => {
        const type = response.headers['content-type'] as string | undefined
        const blob = new Blob([response.data], { type: type })
        const file_url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = file_url;
        a.download = fileName;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(file_url);
        dispatch({
          type: ImagesSlice.downloadImageReceived.type,
        });
      })
    } catch {
      dispatch({ type: ImagesSlice.downloadImageFailed.type });
    }
  }
}

export const fetchOverlayPresets = () =>
  apiRequest({
    url: ImagesEndpoints.getOverlayPresetsUrl(),
    onSuccess: ImagesSlice.overlayPresetsReceived.type,
    onError: ImagesSlice.overlayPresetsRequestFailed.type,
  });

export const createOverlayPreset = (preset: IOverlayPresetDraft) =>
  apiRequest({
    url: ImagesEndpoints.getOverlayPresetsUrl(),
    method: "post",
    data: preset,
    onStart: ImagesSlice.createOverlayPresetPending.type,
    onSuccess: ImagesSlice.createOverlayPresetFulfilled.type,
    onError: ImagesSlice.createOverlayPresetFailed.type,
  });

export const deleteOverlayPreset = (presetId: number) =>
  apiRequest({
    url: ImagesEndpoints.getOverlayPresetDetailUrl(presetId),
    method: "delete",
    onSuccess: ImagesSlice.deleteOverlayPresetFulfilled.type,
    onSuccessPayload: presetId,
    onError: ImagesSlice.deleteOverlayPresetFailed.type,
  });

export const cancelScheduledSentImage = (sentImageId: number) =>
  apiRequest({
    url: ImagesEndpoints.getSentImagesCancelScheduledUrl(sentImageId),
    method: "post",
    onStart: ImagesSlice.cancelScheduledSentImagePending.type,
    onSuccess: ImagesSlice.cancelScheduledSentImageFulfilled.type,
    onError: ImagesSlice.cancelScheduledSentImageFailed.type,
    onSuccessPayload: sentImageId,
  });

export const sendScheduledSentImageNow = (sentImageId: number) =>
  apiRequest({
    url: ImagesEndpoints.getSentImagesSendNowUrl(sentImageId),
    method: "post",
    onStart: ImagesSlice.sendScheduledSentImageNowPending.type,
    onSuccess: ImagesSlice.sendScheduledSentImageNowFulfilled.type,
    onError: ImagesSlice.sendScheduledSentImageNowFailed.type,
  });
