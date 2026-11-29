import { useCallback, useMemo, useReducer } from 'react';
import { historyReducer, initialHistory } from './overlayHistory';
import { Overlay } from './overlays';

export interface OverlayHistory {
    overlays: Overlay[];
    canUndo: boolean;
    commit: (change: (previous: Overlay[]) => Overlay[], key?: string) => void;
    adjust: (change: (previous: Overlay[]) => Overlay[]) => void;
    rescale: (factor: number) => void;
    undo: () => void;
    reset: () => void;
}

export const useOverlayHistory = (): OverlayHistory => {
    const [state, dispatch] = useReducer(historyReducer, initialHistory);

    const commit = useCallback<OverlayHistory['commit']>((change, key) => dispatch({ type: 'commit', change, key, now: Date.now() }), []);
    const adjust = useCallback<OverlayHistory['adjust']>((change) => dispatch({ type: 'adjust', change }), []);
    const rescale = useCallback((factor: number) => dispatch({ type: 'rescale', factor }), []);
    const undo = useCallback(() => dispatch({ type: 'undo' }), []);
    const reset = useCallback(() => dispatch({ type: 'reset' }), []);

    return useMemo(
        () => ({ overlays: state.present, canUndo: state.past.length > 0, commit, adjust, rescale, undo, reset }),
        [state, commit, adjust, rescale, undo, reset]
    );
};
