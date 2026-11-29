import { afterEach, describe, expect, it, vi } from 'vitest';
import type { UnknownAction } from '@reduxjs/toolkit';
import reducer, {
  createImageFailed,
  createImageFulfilled,
  createImagePending,
  cancelScheduledSentImageFulfilled,
  cancelScheduledSentImagePending,
  deactivateSentImageFailed,
  deactivateSentImageFulfilled,
  deactivateSentImagePending,
  deleteImageFailed,
  deleteImageFulfilled,
  deleteImagePending,
  downloadImageFailed,
  downloadImageReceived,
  downloadImageRequested,
  getApiState,
  imagesPageSet,
  imagesPageSizeSet,
  imagesReceived,
  imagesRequestFailed,
  imagesRequested,
  sendImageToUserFrameFailed,
  sendImageToUserFrameFulfilled,
  sendScheduledSentImageNowFulfilled,
  sendScheduledSentImageNowPending,
  sendImageToUserFramePending,
  sentImagesFiltersSet,
  sentImagesPageSet,
  sentImagesPageSizeSet,
  sentImagesReceived,
  sentImagesRequestFailed,
  sentImagesRequested,
} from '@/store/entities/images/images.slice';
import { rootState } from '@tests/helpers/preloadedState';
import { signedOut } from '@/store/entities/authentication/authentication.slice';
import { makeImage, makePage, makeSentImage } from '@tests/fixtures';

const initial = () => reducer(undefined, { type: '@@init' });

afterEach(() => vi.useRealTimers());

describe('images slice api flags', () => {
  it.each([
    ['imagesRequested', imagesRequested, { loading: true, sending: false }],
    ['sentImagesRequested', sentImagesRequested, { loading: true, sending: false }],
    // Row actions must not raise the list flag, or the grid swaps to the skeleton.
    ['deactivateSentImagePending', deactivateSentImagePending, { loading: false, sending: true }],
    ['cancelScheduledSentImagePending', cancelScheduledSentImagePending, { loading: false, sending: true }],
    ['sendScheduledSentImageNowPending', sendScheduledSentImageNowPending, { loading: false, sending: true }],
    ['createImagePending', createImagePending, { loading: false, sending: true }],
    ['deleteImagePending', deleteImagePending, { loading: false, sending: true }],
    ['sendImageToUserFramePending', sendImageToUserFramePending, { loading: false, sending: true }],
  ])('%s sets the right flag', (_name, action, expected) => {
    expect(reducer(initial(), (action as () => UnknownAction)()).api).toMatchObject(expected);
  });

  // resetApiState clears BOTH flags, so a failing upload also clears a concurrent fetch.
  it.each([
    ['imagesRequestFailed', imagesRequestFailed],
    ['sentImagesRequestFailed', sentImagesRequestFailed],
    ['createImageFailed', createImageFailed],
    ['deleteImageFailed', deleteImageFailed],
    ['sendImageToUserFrameFailed', sendImageToUserFrameFailed],
    ['sendImageToUserFrameFulfilled', sendImageToUserFrameFulfilled],
    ['deactivateSentImageFailed', deactivateSentImageFailed],
  ])('%s clears loading and sending', (_name, action) => {
    const busy = { ...initial(), api: { ...initial().api, loading: true, sending: true } };
    expect(reducer(busy, action()).api).toMatchObject({ loading: false, sending: false });
  });

  it('leaves state untouched for the download actions', () => {
    const before = initial();
    [downloadImageRequested, downloadImageReceived, downloadImageFailed].forEach((action) => {
      expect(reducer(before, action())).toEqual(before);
    });
  });
});

describe('signing out', () => {
  // A shared device: the next user must not see the previous one's photos.
  it('forgets the loaded photos', () => {
    const loaded = reducer(initial(), imagesReceived(makePage([makeImage()], { count: 1 })));

    expect(reducer(loaded, signedOut()).imagesPaginated.results).toEqual([]);
  });
});

describe('list load failures', () => {
  it('marks a failed photo load until the next request', () => {
    const failed = reducer(initial(), imagesRequestFailed());
    expect(failed.api.imagesFailed).toBe(true);

    expect(reducer(failed, imagesRequested()).api.imagesFailed).toBe(false);
  });

  it('tracks the activity list separately', () => {
    const failed = reducer(initial(), sentImagesRequestFailed());

    expect(failed.api).toMatchObject({ sentImagesFailed: true, imagesFailed: false });
  });
});

describe('getApiState', () => {
  it('is true while either flag is set', () => {
    const state = rootState();
    expect(getApiState(state)).toBe(false);

    state.entities.images.api.sending = true;
    expect(getApiState(state)).toBe(true);

    state.entities.images.api = { ...state.entities.images.api, loading: true, sending: false };
    expect(getApiState(state)).toBe(true);
  });
});

describe('out-of-order list responses', () => {
  const answering = <A extends UnknownAction>(action: A, requestKey: string) => ({ ...action, meta: { requestKey } });

  it.each([
    ['photos', imagesRequested, imagesReceived, (s: ReturnType<typeof initial>) => s.imagesPaginated],
    ['activities', sentImagesRequested, sentImagesReceived, (s: ReturnType<typeof initial>) => s.sentImagesPaginated],
  ])('drops an overtaken %s response and keeps the latest', (_name, requested, received, list) => {
    let state = reducer(initial(), requested('page-2'));
    state = reducer(state, requested('page-3'));

    state = reducer(state, answering(received(makePage([], { count: 99 }) as never), 'page-2'));
    expect(list(state).count).not.toBe(99);
    expect(state.api.loading).toBe(true);

    state = reducer(state, answering(received(makePage([], { count: 7 }) as never), 'page-3'));
    expect(list(state).count).toBe(7);
    expect(state.api.loading).toBe(false);
  });
});

describe('imagesReceived', () => {
  // The server response has no notion of the client's current page.
  it('keeps the locally selected page', () => {
    const onPageThree = reducer(initial(), imagesPageSet(3));
    const state = reducer(onPageThree, imagesReceived(makePage([makeImage()], { count: 42, page: 1 })));

    expect(state.imagesPaginated.page).toBe(3);
    expect(state.imagesPaginated.count).toBe(42);
    expect(state.imagesPaginated.results).toHaveLength(1);
  });

  it('stamps lastFetch', () => {
    vi.useFakeTimers().setSystemTime(new Date('2026-01-01T00:00:00Z'));
    const state = reducer(initial(), imagesReceived(makePage([])));
    expect(state.api.lastFetch).toBe(Date.parse('2026-01-01T00:00:00Z'));
  });
});

describe('stale results', () => {
  it('are flagged when the page changes and cleared by the next load', () => {
    const loaded = reducer(initial(), imagesReceived(makePage([makeImage()])));
    expect(reducer(loaded, imagesPageSet(1)).api.imagesStale).toBe(false);

    const paged = reducer(loaded, imagesPageSet(2));
    expect(paged.api.imagesStale).toBe(true);
    expect(reducer(paged, imagesReceived(makePage([]))).api.imagesStale).toBe(false);
  });

  it('are flagged for the activity list when its filters change', () => {
    const loaded = reducer(initial(), sentImagesReceived(makePage([makeSentImage()])));
    const filtered = reducer(loaded, sentImagesFiltersSet({ status: 'active' }));

    expect(filtered.api.sentImagesStale).toBe(true);
    expect(filtered.api.imagesStale).toBe(false);
  });
});

describe('sentImagesReceived', () => {
  it('keeps the locally selected page', () => {
    const onPageTwo = reducer(initial(), sentImagesPageSet(2));
    const state = reducer(onPageTwo, sentImagesReceived(makePage([makeSentImage()], { page: 1 })));

    expect(state.sentImagesPaginated.page).toBe(2);
  });
});

describe('page size', () => {
  it('is set independently per list', () => {
    let state = reducer(initial(), imagesPageSizeSet(25));
    state = reducer(state, sentImagesPageSizeSet(50));

    expect(state.imagesPaginatedPageSize).toBe(25);
    expect(state.sentImagesPaginatedPageSize).toBe(50);
  });
});

describe('createImageFulfilled', () => {
  it('prepends the image and bumps the count', () => {
    const existing = makeImage({ id: 1, created_at: '2026-01-01T00:00:00Z' });
    const base = { ...initial(), imagesPaginated: makePage([existing], { count: 1 }) };

    const state = reducer(base, createImageFulfilled(makeImage({ id: 2, created_at: '2026-02-01T00:00:00Z' })));

    expect(state.imagesPaginated.results.map((i) => i.id)).toEqual([2, 1]);
    expect(state.imagesPaginated.count).toBe(2);
  });
});

describe('deleteImageFulfilled', () => {
  const a = makeImage({ id: 1, created_at: '2026-01-01T00:00:00Z' });
  const b = makeImage({ id: 2, created_at: '2026-02-01T00:00:00Z' });
  const base = () => ({ ...initial(), imagesPaginated: makePage([a, b], { count: 2 }) });

  it('removes the image matching created_at and decrements the count', () => {
    const state = reducer(base(), deleteImageFulfilled(a));

    expect(state.imagesPaginated.results.map((i) => i.id)).toEqual([2]);
    expect(state.imagesPaginated.count).toBe(1);
  });

  it('keeps the page and the count untouched when nothing matches', () => {
    const state = reducer(base(), deleteImageFulfilled(makeImage({ id: 9, created_at: '2099-01-01T00:00:00Z' })));

    expect(state.imagesPaginated.results.map((i) => i.id)).toEqual([1, 2]);
    expect(state.imagesPaginated.count).toBe(2);
  });
});

describe('deactivateSentImageFulfilled', () => {
  const sent = makeSentImage({ id: 1, sent_at: '2026-01-01T00:00:00Z' });
  const base = () => ({ ...initial(), sentImagesPaginated: makePage([sent]) });

  it('replaces the entry matching the id', () => {
    const updated = makeSentImage({ id: 1, expires_at: '2026-01-01T00:00:00Z' });

    const state = reducer(base(), deactivateSentImageFulfilled(updated));

    expect(state.sentImagesPaginated.results[0].expires_at).toBe('2026-01-01T00:00:00Z');
  });

  // This one DOES guard index !== -1, unlike the delete reducers above.
  it('leaves the list unchanged when nothing matches', () => {
    const state = reducer(base(), deactivateSentImageFulfilled(makeSentImage({ id: 9 })));

    expect(state.sentImagesPaginated.results).toEqual([sent]);
  });
});

describe('sendScheduledSentImageNowFulfilled', () => {
  it('replaces the scheduled entry with the sent one', () => {
    const scheduled = makeSentImage({ id: 1, status: 'scheduled' });
    const base = { ...initial(), sentImagesPaginated: makePage([scheduled]) };

    const state = reducer(base, sendScheduledSentImageNowFulfilled(makeSentImage({ id: 1, status: 'sent' })));

    expect(state.sentImagesPaginated.results[0].status).toBe('sent');
  });
});

describe('cancelScheduledSentImageFulfilled', () => {
  const a = makeSentImage({ id: 1, status: 'scheduled' });
  const b = makeSentImage({ id: 2 });
  const base = () => ({ ...initial(), sentImagesPaginated: makePage([a, b], { count: 2 }) });

  it('removes the entry and decrements the count', () => {
    const state = reducer(base(), cancelScheduledSentImageFulfilled(1));

    expect(state.sentImagesPaginated.results.map((i) => i.id)).toEqual([2]);
    expect(state.sentImagesPaginated.count).toBe(1);
  });

  it('keeps the count when nothing matches', () => {
    expect(reducer(base(), cancelScheduledSentImageFulfilled(9)).sentImagesPaginated.count).toBe(2);
  });

  it('keeps the count while other receivers of the send remain', () => {
    const first = makeSentImage({ id: 3, group: 3, status: 'scheduled' });
    const second = makeSentImage({ id: 4, group: 3, status: 'scheduled' });
    const page = { ...initial(), sentImagesPaginated: makePage([first, second], { count: 1 }) };

    const state = reducer(page, cancelScheduledSentImageFulfilled(3));

    expect(state.sentImagesPaginated.results.map((i) => i.id)).toEqual([4]);
    expect(state.sentImagesPaginated.count).toBe(1);
  });
});

describe('sentImagesFiltersSet', () => {
  it('merges partially into the existing filters', () => {
    const withSender = reducer(initial(), sentImagesFiltersSet({ sender: 'alice' }));
    const state = reducer(withSender, sentImagesFiltersSet({ status: 'active' }));

    expect(state.sentImagesFilters).toEqual({
      status: 'active',
      shipping: 'all',
      sender: 'alice',
      receiver: '',
    });
  });
});
