export interface IImageVariant {
    url: string;
    width: number;
    height: number | null;
    size_name: "thumbnail" | "medium" | "large";
}

export interface IImage {
    id: number;
    name: string;
    display_name: string;
    size: number;
    width: number;
    height: number;
    format: string;
    created_at: string;
    url: string;
    variants: IImageVariant[];
    auto_delete_after_period: boolean;
}

export interface IImagesPaginated {
    count: number;
    next: string | null;
    previous: string | null;
    page: number;
    results: IImage[];
};

export interface ISentImagesPaginated {
    count: number;
    next: string | null;
    previous: string | null;
    page: number;
    results: ISentImage[];
};

export type StatusFilter = 'all' | 'active' | 'expired' | 'scheduled';
export type ShippingFilter = 'all' | 'sentToYou' | 'sentByYou';
export interface ISentImagesFilters {
    status: StatusFilter;
    shipping: ShippingFilter;
    sender: string;
    receiver: string;
}

export const isIImage = (obj: unknown): obj is IImage => {
    const candidate = obj as IImage;

    return (
        candidate &&
        typeof candidate.id === 'number' &&
        typeof candidate.name === 'string' &&
        typeof candidate.size === 'number' &&
        typeof candidate.width === 'number' &&
        typeof candidate.height === 'number' &&
        typeof candidate.format === 'string' &&
        typeof candidate.created_at === 'string' &&
        typeof candidate.url === 'string' &&
        Array.isArray(candidate.variants) &&
        candidate.variants.every(
            (variant: IImageVariant) =>
                typeof variant.url === 'string' &&
                (variant.size_name === 'thumbnail' || variant.size_name === 'medium' || variant.size_name === 'large') &&
                typeof variant.width === 'number' &&
                (variant.height === null || typeof variant.height === 'number')
        )
    );
};

export interface IImageValidationResponse {
    valid: boolean;
    errors: string[];
}

export type SentImageStatus = 'scheduled' | 'sent';

export interface ISentImage {
    id: number;
    sender: string;
    reciever: string;
    sender_avatar?: string | null;
    reciever_avatar?: string | null;
    image: IImage;
    status: SentImageStatus;
    scheduled_for: string | null;
    sent_at: string;
    expires_at: string;
    // Shared by the receivers of one send.
    group: number;
}

export interface ISentImageGroup {
    group: number;
    items: ISentImage[];
}

// Sizes and points are relative to the image, so a preset fits every crop.
export interface ITextPresetData {
    text: string;
    // relative to the image height
    font_size: number;
    background: boolean;
    font: 'sans' | 'serif' | 'handwritten';
    bold: boolean;
    // line width relative to the image width, null wraps only at the passepartout
    width: number | null;
}

export interface IShapePresetData {
    shape: 'rect' | 'ellipse' | 'arrow' | 'line';
    // all relative to the image height
    width: number;
    height: number;
    stroke_width: number;
}

export interface IStrokePresetData {
    // x/y pairs around the center, relative to the image height
    points: number[];
    stroke_width: number;
}

interface IPresetCommon {
    // center relative to the image
    x: number;
    y: number;
    rotation: number;
    color: 'black' | 'white';
}

export type IOverlayPresetDraft =
    | (IPresetCommon & { kind: 'text'; data: ITextPresetData })
    | (IPresetCommon & { kind: 'shape'; data: IShapePresetData })
    | (IPresetCommon & { kind: 'stroke'; data: IStrokePresetData });

export type IOverlayPreset = IOverlayPresetDraft & {
    id: number;
    created_at: string;
};
