export type InkColor = 'black' | 'white';

let idCounter = 0;

export const nextOverlayId = (kind: string) => `${kind}-${Date.now()}-${++idCounter}`;

export const oppositeColor = (color: InkColor): InkColor => (color === 'black' ? 'white' : 'black');
