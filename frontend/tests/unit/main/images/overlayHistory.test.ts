import { describe, expect, it } from 'vitest';
import { COALESCE_MS, historyReducer, HistoryState, initialHistory, MAX_HISTORY } from '@/main/images/dialogs/upload/imageOverlay/overlayHistory';
import { createTextOverlay } from '@/main/images/dialogs/upload/imageText/textOverlays';
import type { Overlay } from '@/main/images/dialogs/upload/imageOverlay/overlays';

const text = createTextOverlay(800, 480, 0);
const moved = { ...text, x: 100 };

const commit = (state: HistoryState, present: Overlay[], key?: string, now = 0) =>
  historyReducer(state, { type: 'commit', change: () => present, key, now });

describe('historyReducer', () => {
  it('takes back the last change', () => {
    const added = commit(initialHistory, [text]);
    const undone = historyReducer(commit(added, [moved], undefined, 5000), { type: 'undo' });

    expect(undone.present).toEqual([text]);
    expect(historyReducer(undone, { type: 'undo' }).present).toEqual([]);
  });

  it('ignores a change that changes nothing', () => {
    const added = commit(initialHistory, [text]);

    expect(historyReducer(added, { type: 'commit', change: (previous) => previous, now: 0 })).toBe(added);
  });

  it('merges quick changes with the same key into one step', () => {
    let state = commit(initialHistory, [text]);
    state = commit(state, [{ ...text, text: 'H' }], 'panel:a', 1000);
    state = commit(state, [{ ...text, text: 'Ha' }], 'panel:a', 1000 + COALESCE_MS - 1);

    expect(historyReducer(state, { type: 'undo' }).present).toEqual([text]);
  });

  it('keeps changes apart after a pause or with another key', () => {
    let state = commit(initialHistory, [text]);
    state = commit(state, [{ ...text, text: 'H' }], 'panel:a', 1000);
    state = commit(state, [{ ...text, text: 'Ha' }], 'panel:a', 1000 + COALESCE_MS);
    state = commit(state, [moved], 'keys:a', 1000 + COALESCE_MS);

    expect(state.past).toHaveLength(4);
  });

  it('applies corrections without an undo step', () => {
    const added = commit(initialHistory, [text]);
    const adjusted = historyReducer(added, { type: 'adjust', change: () => [moved] });

    expect(adjusted.present).toEqual([moved]);
    expect(historyReducer(adjusted, { type: 'undo' }).present).toEqual([]);
  });

  it('rescales every snapshot for a new crop', () => {
    const state = historyReducer(commit(commit(initialHistory, [text]), [moved]), { type: 'rescale', factor: 2 });

    expect((state.present[0] as typeof text).x).toBe(200);
    expect((historyReducer(state, { type: 'undo' }).present[0] as typeof text).x).toBe(text.x * 2);
  });

  it('remembers a limited number of steps', () => {
    let state = initialHistory;
    for (let index = 0; index <= MAX_HISTORY + 5; index++) state = commit(state, [{ ...text, x: index }]);

    expect(state.past).toHaveLength(MAX_HISTORY);
  });

  it('starts over for the next photo', () => {
    expect(historyReducer(commit(initialHistory, [text]), { type: 'reset' })).toBe(initialHistory);
  });
});
