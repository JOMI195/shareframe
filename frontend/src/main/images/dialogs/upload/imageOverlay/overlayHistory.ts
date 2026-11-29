import { Overlay, scaleOverlays } from './overlays';

export const MAX_HISTORY = 100;
// Slider drags and typing on one item within this window count as one step.
export const COALESCE_MS = 1000;

export interface HistoryState {
    present: Overlay[];
    past: Overlay[][];
    lastKey: string | null;
    lastAt: number;
}

type Change = (previous: Overlay[]) => Overlay[];

export type HistoryAction =
    | { type: 'commit'; change: Change; key?: string; now: number }
    | { type: 'adjust'; change: Change }
    | { type: 'rescale'; factor: number }
    | { type: 'undo' }
    | { type: 'reset' };

export const initialHistory: HistoryState = { present: [], past: [], lastKey: null, lastAt: 0 };

export const historyReducer = (state: HistoryState, action: HistoryAction): HistoryState => {
    switch (action.type) {
        case 'commit': {
            const next = action.change(state.present);
            if (next === state.present) return state;
            const coalesce = action.key !== undefined && action.key === state.lastKey && action.now - state.lastAt < COALESCE_MS;
            return {
                present: next,
                past: coalesce ? state.past : [...state.past, state.present].slice(-MAX_HISTORY),
                lastKey: action.key ?? null,
                lastAt: action.now,
            };
        }
        // Corrections the editor makes on its own, such as pushing an overlay back inside the passepartout.
        case 'adjust': {
            const next = action.change(state.present);
            return next === state.present ? state : { ...state, present: next };
        }
        case 'rescale':
            return {
                present: scaleOverlays(state.present, action.factor),
                past: state.past.map((snapshot) => scaleOverlays(snapshot, action.factor)),
                lastKey: null,
                lastAt: 0,
            };
        case 'undo':
            if (state.past.length === 0) return state;
            return { present: state.past[state.past.length - 1], past: state.past.slice(0, -1), lastKey: null, lastAt: 0 };
        case 'reset':
            return initialHistory;
    }
};
