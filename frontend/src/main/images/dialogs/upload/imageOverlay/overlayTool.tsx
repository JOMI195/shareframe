import React, { useEffect, useRef, useState } from 'react';
import type Konva from 'konva';
import { Alert } from '@mui/material';
import { useAppDispatch } from '@/store';
import { openImagesAlertSnackbar } from '@/store/ui/images/images.slice';
import { useEpaperPreview } from '@/main/images/epaper/useEpaperPreview';
import { BlobImage } from '../useBlobImage';
import FrameAspectBox from '../frameAspectBox';
import { FramedCanvas, ToolCanvas, ToolControls } from '../editorLayout';
import { MAX_OUTPUT_SIDE } from '../outputSize';
import { loadFonts } from '../imageText/fonts';
import OverlayEditor from './overlayEditor';
import { exportStageToBlob } from './exportImage';
import { useLoadedImage } from './useLoadedImage';
import { Overlay, OverlayKind } from './overlays';
import { OverlayHistory } from './useOverlayHistory';
import { InkColor } from './overlayBase';
import { defaultStrokeWidth } from '../imageDraw/shapeOverlays';

export interface OverlayToolProps {
    epaper: boolean;
    photo: BlobImage;
    fileName: string;
    history: OverlayHistory;
    // pixel width of the photo the overlays were placed on
    overlaysWidth: number | null;
    setOverlaysWidth: (width: number) => void;
    exportRequested: boolean;
    handleExportDone: (blob: Blob) => void;
    handleExportFailed: () => void;
}

export interface OverlayToolbarApi {
    image: HTMLImageElement | null;
    ready: boolean;
    selectedId: string | null;
    select: (id: string | null) => void;
    add: (overlay: Overlay) => void;
    // Changes sharing a key within a moment become one undo step.
    update: (overlay: Overlay, key?: string) => void;
    remove: (id: string) => void;
    undo: () => void;
    canUndo: boolean;
}

export interface OverlayToolPen {
    color: InkColor;
    // null follows the photo's size
    strokeWidth: number | null;
    toOverlay: (path: number[], strokeWidth: number) => Overlay | null;
}

interface Props extends OverlayToolProps {
    editableKinds: OverlayKind[];
    pen?: OverlayToolPen | null;
    label: string;
    hint: string;
    renderToolbar: (api: OverlayToolbarApi) => React.ReactNode;
}

const OverlayTool: React.FC<Props> = ({
    epaper,
    photo,
    fileName,
    history,
    overlaysWidth,
    setOverlaysWidth,
    exportRequested,
    handleExportDone,
    handleExportFailed,
    editableKinds,
    label,
    hint,
    pen = null,
    renderToolbar,
}) => {
    const dispatch = useAppDispatch();
    const stageRef = useRef<Konva.Stage>(null);
    const { image, error } = useLoadedImage(photo.url);
    const epaperUrl = useEpaperPreview(photo.blob, epaper);
    const { overlays, commit, adjust, rescale, undo, canUndo } = history;
    const [fontsReady, setFontsReady] = useState(false);
    const [selectedId, setSelectedId] = useState<string | null>(null);
    const exportingRef = useRef(false);

    // Texts are shown in every overlay tool, so their fonts must be there before the stage draws.
    useEffect(() => {
        let cancelled = false;
        loadFonts().then(() => {
            if (!cancelled) setFontsReady(true);
        });
        return () => {
            cancelled = true;
        };
    }, []);

    useEffect(() => {
        if (!image || overlaysWidth === image.width) return;
        if (overlaysWidth !== null) rescale(image.width / overlaysWidth);
        setOverlaysWidth(image.width);
    }, [image, overlaysWidth, rescale, setOverlaysWidth]);

    const ready = image !== null && fontsReady && overlaysWidth === image.width;

    const add = (overlay: Overlay) => {
        commit((prev) => [...prev, overlay]);
        setSelectedId(overlay.id);
    };

    const replace = (next: Overlay) => (prev: Overlay[]) => prev.map((overlay) => (overlay.id === next.id ? next : overlay));

    const update = (next: Overlay, key?: string) => commit(replace(next), key);

    const remove = (id: string) => {
        commit((prev) => prev.filter((overlay) => overlay.id !== id));
        setSelectedId(null);
    };

    const penStrokeWidth = pen && image ? pen.strokeWidth ?? defaultStrokeWidth(image.height) : 0;
    const editorPen = pen && image
        ? {
            color: pen.color,
            strokeWidth: penStrokeWidth,
            onStroke: (path: number[]) => {
                const overlay = pen.toOverlay(path, penStrokeWidth);
                if (overlay) add(overlay);
            },
        }
        : null;

    useEffect(() => {
        if (!exportRequested || !ready || exportingRef.current) return;
        exportingRef.current = true;
        // Overlays are vectors, so a zoomed-in crop must not cap their resolution at the crop's pixels.
        exportStageToBlob(stageRef, Math.max(image.width, MAX_OUTPUT_SIDE))
            .then(handleExportDone)
            .catch((exportError) => {
                dispatch(openImagesAlertSnackbar({
                    message: exportError instanceof Error ? exportError.message : 'Bearbeitungen konnten nicht eingefügt werden',
                    severity: 'error',
                }));
                handleExportFailed();
            })
            .finally(() => {
                exportingRef.current = false;
            });
    }, [exportRequested, ready, image, dispatch, handleExportDone, handleExportFailed]);

    return (
        <>
            <ToolCanvas>
                {error && (
                    <Alert severity="error">Das zugeschnittene Foto konnte nicht geladen werden.</Alert>
                )}
                {!error && (
                    <FramedCanvas>
                        {ready ? (
                            <OverlayEditor
                                image={image}
                                backdrop={epaper && epaperUrl ? { url: epaperUrl, alt: `E-Paper-Vorschau von ${fileName}` } : null}
                                overlays={overlays}
                                editableKinds={editableKinds}
                                label={label}
                                hint={hint}
                                selectedId={selectedId}
                                onSelect={setSelectedId}
                                onChange={update}
                                onAdjust={(next) => adjust(replace(next))}
                                onDelete={remove}
                                onUndo={undo}
                                stageRef={stageRef}
                                pen={editorPen}
                            />
                        ) : (
                            <FrameAspectBox />
                        )}
                    </FramedCanvas>
                )}
            </ToolCanvas>
            <ToolControls>
                {renderToolbar({ image, ready, selectedId, select: setSelectedId, add, update, remove, undo, canUndo })}
            </ToolControls>
        </>
    );
};

export default OverlayTool;
