import { canvasBackground } from '@/common/utils/canvas/canvasBackground';
import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import Konva from 'konva';
import { Image as KonvaImage, Layer, Line, Rect, Stage, Transformer } from 'react-konva';
import { Box as MuiBox } from '@mui/material';
import { visuallyHidden } from '@mui/utils';
import { useTheme } from '@mui/material/styles';
import type { Box } from 'konva/lib/shapes/Transformer';
import { Bounds, passepartoutShade, safeArea } from '../passepartout';
import OverlayText from '../imageText/overlayText';
import { TEXT_TRANSFORMER } from '../imageText/textOverlays';
import OverlayShape from '../imageDraw/overlayShape';
import { shapeTransformer } from '../imageDraw/shapeOverlays';
import OverlayStroke from '../imageDraw/overlayStroke';
import { STROKE_STYLE, STROKE_TRANSFORMER } from '../imageDraw/strokeOverlays';
import { PenSettings, usePenDrawing } from '../imageDraw/usePenDrawing';
import { boxCenter, fitsSafeArea } from './geometry';
import { Overlay, OverlayKind } from './overlays';

const MIN_BOX_SIZE = 10;
const EDITOR_ONLY = 'editor-only';
const ARROW_KEYS: Record<string, { x: number; y: number }> = {
    ArrowLeft: { x: -1, y: 0 },
    ArrowRight: { x: 1, y: 0 },
    ArrowUp: { x: 0, y: -1 },
    ArrowDown: { x: 0, y: 1 },
};
export const PHOTO = 'photo';

const transformerFor = (overlay: Overlay | undefined) => {
    switch (overlay?.kind) {
        case 'shape':
            return shapeTransformer(overlay.shape);
        case 'stroke':
            return STROKE_TRANSFORMER;
        default:
            return TEXT_TRANSFORMER;
    }
};

// Lines are as thin as their stroke, so only shrinking below the minimum is refused.
const tooSmall = (next: number, previous: number) => Math.abs(next) < MIN_BOX_SIZE && Math.abs(next) < Math.abs(previous);

export interface OverlayNodeProps<T extends Overlay> {
    overlay: T;
    safe: Bounds;
    scale: number;
    editable: boolean;
    activeAnchor: () => string;
    onSelect: (id: string) => void;
    onChange: (overlay: T) => void;
    // Corrections the node makes on its own, kept out of the undo history.
    onAdjust: (overlay: T) => void;
    registerNode: (id: string, node: Konva.Node | null) => void;
}

const Passepartout: React.FC<{ image: HTMLImageElement; safe: Bounds }> = ({ image, safe }) => {
    const theme = useTheme();
    const shade = passepartoutShade(theme.palette.mode);
    const bands = [
        { x: 0, y: 0, width: image.width, height: safe.y },
        { x: 0, y: safe.y + safe.height, width: image.width, height: image.height - safe.y - safe.height },
        { x: 0, y: safe.y, width: safe.x, height: safe.height },
        { x: safe.x + safe.width, y: safe.y, width: image.width - safe.x - safe.width, height: safe.height },
    ];

    return (
        <>
            {bands.map((band, index) => (
                <Rect key={index} {...band} fill={shade} name={EDITOR_ONLY} listening={false} />
            ))}
            <Rect {...safe} name={`${EDITOR_ONLY} safe-area`} listening={false} />
        </>
    );
};

interface OverlayEditorProps {
    image: HTMLImageElement;
    // Replaces the photo under the stage; an img, since a scaled canvas turns a dither into noise.
    backdrop?: { url: string; alt: string } | null;
    overlays: Overlay[];
    // Only these kinds react to pointer and keyboard, the rest is shown for context.
    editableKinds: OverlayKind[];
    selectedId: string | null;
    onSelect: (id: string | null) => void;
    onChange: (overlay: Overlay, key?: string) => void;
    onAdjust: (overlay: Overlay) => void;
    onDelete: (id: string) => void;
    onUndo: () => void;
    stageRef: React.RefObject<Konva.Stage | null>;
    label: string;
    hint: string;
    // While set, dragging on the photo draws instead of moving overlays.
    pen?: PenSettings | null;
}

const OverlayEditor: React.FC<OverlayEditorProps> = ({
    image,
    backdrop,
    overlays,
    editableKinds,
    selectedId,
    onSelect,
    onChange,
    onAdjust,
    onDelete,
    onUndo,
    stageRef,
    label,
    hint,
    pen = null,
}) => {
    const theme = useTheme();
    const containerRef = useRef<HTMLDivElement>(null);
    const transformerRef = useRef<Konva.Transformer>(null);
    const nodesRef = useRef(new Map<string, Konva.Node>());
    const [displayWidth, setDisplayWidth] = useState(0);
    const hintId = useId();

    useEffect(() => {
        const container = containerRef.current;
        if (!container) return;
        setDisplayWidth(container.clientWidth);
        const observer = new ResizeObserver(([entry]) => setDisplayWidth(entry.contentRect.width));
        observer.observe(container);
        return () => observer.disconnect();
    }, []);

    const registerNode = useCallback((id: string, node: Konva.Node | null) => {
        if (node) {
            nodesRef.current.set(id, node);
        } else {
            nodesRef.current.delete(id);
        }
    }, []);

    const isEditable = (overlay: Overlay) => !pen && editableKinds.includes(overlay.kind);
    const selected = overlays.find((overlay) => overlay.id === selectedId && isEditable(overlay));

    useEffect(() => {
        const transformer = transformerRef.current;
        if (!transformer) return;
        const node = selected ? nodesRef.current.get(selected.id) : undefined;
        transformer.nodes(node ? [node] : []);
        transformer.forceUpdate();
        transformer.getLayer()?.batchDraw();
    }, [selected, overlays, displayWidth]);

    const scale = displayWidth / image.width;
    const safe = useMemo(() => safeArea(image.width, image.height), [image]);

    const { lineRef: penLineRef, start: startPen, move: movePen } = usePenDrawing(pen, stageRef, safe, image.height);

    const activeAnchor = useCallback(() => transformerRef.current?.getActiveAnchor() ?? '', []);

    // Shrinking stays possible, so an overlay that already overflows can be fixed.
    const boundBox = (oldBox: Box, newBox: Box) => {
        if (tooSmall(newBox.width, oldBox.width) || tooSmall(newBox.height, oldBox.height)) return oldBox;
        const center = boxCenter(newBox);
        const fits = fitsSafeArea(
            { x: center.x / scale, y: center.y / scale },
            { width: newBox.width / scale, height: newBox.height / scale },
            (newBox.rotation * 180) / Math.PI,
            safe
        );
        if (fits) return newBox;
        const shrinking = newBox.width <= oldBox.width && newBox.height <= oldBox.height && newBox.rotation === oldBox.rotation;
        return shrinking ? newBox : oldBox;
    };

    const deselectOnEmpty = (e: Konva.KonvaEventObject<MouseEvent | TouchEvent>) => {
        if (!pen && e.target === e.target.getStage()) onSelect(null);
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'z') {
            e.preventDefault();
            onUndo();
            return;
        }
        if (!selected) return;
        if (e.key === 'Delete' || e.key === 'Backspace') {
            e.preventDefault();
            onDelete(selected.id);
            return;
        }
        const direction = ARROW_KEYS[e.key];
        if (!direction) return;
        e.preventDefault();
        // The clamp in each overlay node keeps it inside the passepartout.
        const step = Math.max(1, Math.round(image.width / 100)) * (e.shiftKey ? 10 : 1);
        onChange({ ...selected, x: selected.x + direction.x * step, y: selected.y + direction.y * step }, `keys:${selected.id}`);
    };

    const renderOverlay = (overlay: Overlay) => {
        const common = {
            safe,
            scale,
            editable: isEditable(overlay),
            activeAnchor,
            onSelect,
            onAdjust,
            registerNode,
        };
        switch (overlay.kind) {
            case 'text':
                return <OverlayText key={overlay.id} overlay={overlay} onChange={onChange} {...common} />;
            case 'shape':
                return <OverlayShape key={overlay.id} overlay={overlay} onChange={onChange} {...common} />;
            case 'stroke':
                return <OverlayStroke key={overlay.id} overlay={overlay} onChange={onChange} {...common} />;
        }
    };

    return (
        <MuiBox
            ref={containerRef}
            tabIndex={0}
            onKeyDown={handleKeyDown}
            role="application"
            aria-label={label}
            aria-describedby={hintId}
            sx={{
                width: '100%',
                aspectRatio: `${image.width} / ${image.height}`,
                position: 'relative',
                outline: 'none',
                '&:focus-visible': { outline: `2px solid ${theme.palette.primary.main}`, outlineOffset: 2 },
                backgroundColor: canvasBackground(theme),
                touchAction: 'none',
            }}
        >
            <span id={hintId} style={visuallyHidden}>
                {hint}
            </span>
            {backdrop && (
                <img
                    src={backdrop.url}
                    alt={backdrop.alt}
                    style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}
                />
            )}
            {displayWidth > 0 && (
                <Stage
                    ref={stageRef}
                    width={displayWidth}
                    height={image.height * scale}
                    scaleX={scale}
                    scaleY={scale}
                    onMouseDown={deselectOnEmpty}
                    onTouchStart={deselectOnEmpty}
                    onPointerDown={pen ? startPen : undefined}
                    onPointerMove={pen ? movePen : undefined}
                >
                    <Layer>
                        <KonvaImage image={image} name={PHOTO} visible={!backdrop} listening={false} />
                        <Passepartout image={image} safe={safe} />
                        {overlays.map(renderOverlay)}
                        {pen && (
                            <Line
                                ref={penLineRef}
                                stroke={pen.color}
                                strokeWidth={pen.strokeWidth}
                                listening={false}
                                name={EDITOR_ONLY}
                                {...STROKE_STYLE}
                            />
                        )}
                        <Transformer
                            ref={transformerRef}
                            {...transformerFor(selected)}
                            flipEnabled={false}
                            rotationSnaps={[0, 90, 180, 270]}
                            anchorSize={14}
                            padding={6}
                            borderStroke={theme.palette.primary.main}
                            anchorStroke={theme.palette.primary.main}
                            boundBoxFunc={boundBox}
                        />
                    </Layer>
                </Stage>
            )}
        </MuiBox>
    );
};

export default OverlayEditor;
