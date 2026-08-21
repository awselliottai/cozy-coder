'use client';

import {
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
    useSyncExternalStore,
    type CSSProperties,
    type MouseEvent,
    type PointerEvent,
} from 'react';
import { createPortal } from 'react-dom';
import Image from 'next/image';

export interface ZoomableImagePreviewProps {
    imageUrl: string;
    alt?: string;
    label?: string;
    className?: string;
    thumbnailClassName?: string;
    thumbnailWidth?: number;
    thumbnailHeight?: number;
    isOpen?: boolean;
    onClose?: () => void;
    showTrigger?: boolean;
    mobileMode?: boolean;
    overlayZIndexClass?: string;
}

const MIN_ZOOM_LEVEL = 0.5;
const DEFAULT_ZOOM_LEVEL = 1.4;
const MAX_ZOOM_LEVEL = 3;
const ZOOM_STEP = 0.1;
const PAN_ACTIVATION_DELTA = 4;
const MOBILE_CONTROL_FADE_DELAY_MS = 2200;
const ZOOM_HINT_FADE_DELAY_MS = 2200;

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

type ZoomFocusPoint = {
    xRatio: number;
    yRatio: number;
    interaction: 'tap' | 'click';
};

const emptySubscribe = () => () => {};

export function ZoomableImagePreview({
    imageUrl,
    alt = 'Image preview',
    label,
    className = '',
    thumbnailClassName = '',
    thumbnailWidth,
    thumbnailHeight,
    isOpen,
    onClose,
    showTrigger = true,
    mobileMode = false,
    overlayZIndexClass = 'z-50',
}: ZoomableImagePreviewProps) {
    const isMounted = useSyncExternalStore(emptySubscribe, () => true, () => false);
    const [internalOpen, setInternalOpen] = useState(false);
    const isControlled = isOpen !== undefined;
    const previewOpen = isControlled ? isOpen : internalOpen;

    const [isZoomed, setIsZoomed] = useState(false);
    const [isMobileDevice, setIsMobileDevice] = useState(false);
    const [hasTouchInput, setHasTouchInput] = useState(false);
    const [naturalImageWidth, setNaturalImageWidth] = useState<number | null>(null);
    const [zoomLevel, setZoomLevel] = useState(DEFAULT_ZOOM_LEVEL);
    const [zoomTrayExpanded, setZoomTrayExpanded] = useState(false);
    const [isPanning, setIsPanning] = useState(false);
    const [mobileControlsVisible, setMobileControlsVisible] = useState(true);

    const scrollContainerRef = useRef<HTMLDivElement | null>(null);
    const pointerPanState = useRef<{
        pointerId: number;
        startX: number;
        startY: number;
        startScrollLeft: number;
        startScrollTop: number;
    } | null>(null);
    const pendingZoomFocusRef = useRef<ZoomFocusPoint | null>(null);
    const panMovedRef = useRef(false);
    const mobileControlsFadeTimeoutRef = useRef<number | null>(null);

    // Detect touch capability and small viewport
    useEffect(() => {
        const detectInputMode = () => {
            const isTouchDevice = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
            setHasTouchInput(isTouchDevice);
            const isSmallViewport = window.innerWidth < 768;
            setIsMobileDevice(isTouchDevice && isSmallViewport);
        };
        detectInputMode();
        window.addEventListener('resize', detectInputMode);
        return () => window.removeEventListener('resize', detectInputMode);
    }, []);

    // Body scroll lock
    useEffect(() => {
        if (previewOpen) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = '';
        }
        return () => {
            document.body.style.overflow = '';
        };
    }, [previewOpen]);

    const openPreview = () => {
        console.log('[ZoomableImagePreview] preview-opened', { imageUrl });
        setNaturalImageWidth(null);
        setIsZoomed(false);
        setZoomLevel(DEFAULT_ZOOM_LEVEL);
        setZoomTrayExpanded(false);
        pendingZoomFocusRef.current = null;
        if (!isControlled) {
            setInternalOpen(true);
        }
    };

    const closePreview = useCallback(() => {
        console.log('[ZoomableImagePreview] preview-closed', { imageUrl });
        setIsZoomed(false);
        setNaturalImageWidth(null);
        setZoomLevel(DEFAULT_ZOOM_LEVEL);
        setZoomTrayExpanded(false);
        pointerPanState.current = null;
        pendingZoomFocusRef.current = null;
        panMovedRef.current = false;
        setIsPanning(false);
        if (!isControlled) {
            setInternalOpen(false);
        }
        onClose?.();
    }, [imageUrl, isControlled, onClose]);

    const touchNavigationEnabled = mobileMode || hasTouchInput;
    const shouldAutoFadeMobileControls = mobileMode;
    const overlayControlsVisible = !shouldAutoFadeMobileControls || mobileControlsVisible;

    const clearMobileControlsFadeTimeout = useCallback(() => {
        if (mobileControlsFadeTimeoutRef.current !== null) {
            window.clearTimeout(mobileControlsFadeTimeoutRef.current);
            mobileControlsFadeTimeoutRef.current = null;
        }
    }, []);

    const revealMobileControls = useCallback((reason: string) => {
        if (!shouldAutoFadeMobileControls) {
            setMobileControlsVisible(true);
            return;
        }
        clearMobileControlsFadeTimeout();
        setMobileControlsVisible(true);
        console.log('[ZoomableImagePreview] mobile-controls-revealed', { reason });
        mobileControlsFadeTimeoutRef.current = window.setTimeout(() => {
            setMobileControlsVisible(false);
            mobileControlsFadeTimeoutRef.current = null;
        }, MOBILE_CONTROL_FADE_DELAY_MS);
    }, [clearMobileControlsFadeTimeout, shouldAutoFadeMobileControls]);

    const [showHint, setShowHint] = useState(true);

    useEffect(() => {
        if (!previewOpen) return;
        const timer = window.setTimeout(() => {
            setShowHint(false);
        }, ZOOM_HINT_FADE_DELAY_MS);
        return () => {
            window.clearTimeout(timer);
        };
    }, [previewOpen, isZoomed]);

    const updateZoomLevel = useCallback((next: number, reason: 'slider' | 'button') => {
        const clamped = clamp(Number(next.toFixed(2)), MIN_ZOOM_LEVEL, MAX_ZOOM_LEVEL);
        setZoomLevel((prev) => {
            if (Math.abs(prev - clamped) < 0.0001) return prev;
            console.log('[ZoomableImagePreview] zoom-level-updated', {
                reason,
                previousZoomLevel: Number(prev.toFixed(2)),
                zoomLevel: clamped,
            });
            return clamped;
        });
    }, []);

    const handleZoomLevelDown = useCallback(() => {
        updateZoomLevel(zoomLevel - ZOOM_STEP, 'button');
    }, [updateZoomLevel, zoomLevel]);

    const handleZoomLevelUp = useCallback(() => {
        updateZoomLevel(zoomLevel + ZOOM_STEP, 'button');
    }, [updateZoomLevel, zoomLevel]);

    const toggleZoomMode = useCallback((reason: 'button' | 'image', focusPoint?: ZoomFocusPoint) => {
        revealMobileControls(`zoom-toggle-${reason}`);
        setIsZoomed((prev) => {
            const next = !prev;
            pendingZoomFocusRef.current = next ? (focusPoint ?? null) : null;
            console.log('[ZoomableImagePreview] zoom-mode-toggled', {
                reason,
                zoomModeEnabled: next,
                zoomLevel: Number(zoomLevel.toFixed(2)),
            });
            if (!next) {
                setZoomTrayExpanded(false);
                pointerPanState.current = null;
                panMovedRef.current = false;
                setIsPanning(false);
                if (scrollContainerRef.current) {
                    scrollContainerRef.current.scrollLeft = 0;
                    scrollContainerRef.current.scrollTop = 0;
                }
            }
            return next;
        });
    }, [revealMobileControls, zoomLevel]);

    const handleImageClick = useCallback((event: MouseEvent<HTMLImageElement>) => {
        event.preventDefault();
        event.stopPropagation();
        if (panMovedRef.current) {
            panMovedRef.current = false;
            return;
        }
        if (!isZoomed) {
            const rect = event.currentTarget.getBoundingClientRect();
            const focusPoint: ZoomFocusPoint = {
                xRatio: rect.width > 0 ? clamp((event.clientX - rect.left) / rect.width, 0, 1) : 0.5,
                yRatio: rect.height > 0 ? clamp((event.clientY - rect.top) / rect.height, 0, 1) : 0.5,
                interaction: touchNavigationEnabled ? 'tap' : 'click',
            };
            toggleZoomMode('image', focusPoint);
            return;
        }
        toggleZoomMode('image');
    }, [isZoomed, toggleZoomMode, touchNavigationEnabled]);

    const handleImagePointerDown = useCallback((event: PointerEvent<HTMLImageElement>) => {
        if (!isZoomed) return;
        if (event.pointerType !== 'touch' && event.button !== 0) return;
        const container = scrollContainerRef.current;
        if (!container) return;
        if (container.scrollWidth <= container.clientWidth && container.scrollHeight <= container.clientHeight) {
            return;
        }

        pointerPanState.current = {
            pointerId: event.pointerId,
            startX: event.clientX,
            startY: event.clientY,
            startScrollLeft: container.scrollLeft,
            startScrollTop: container.scrollTop,
        };
        panMovedRef.current = false;
        setIsPanning(false);

        event.currentTarget.setPointerCapture(event.pointerId);
        event.preventDefault();
        event.stopPropagation();
    }, [isZoomed]);

    const handleImagePointerMove = useCallback((event: PointerEvent<HTMLImageElement>) => {
        const panState = pointerPanState.current;
        if (!panState || panState.pointerId !== event.pointerId) return;
        const container = scrollContainerRef.current;
        if (!container) return;

        const deltaX = event.clientX - panState.startX;
        const deltaY = event.clientY - panState.startY;
        if (!panMovedRef.current && (Math.abs(deltaX) > PAN_ACTIVATION_DELTA || Math.abs(deltaY) > PAN_ACTIVATION_DELTA)) {
            panMovedRef.current = true;
            setIsPanning(true);
            revealMobileControls('pan-activated');
        }

        container.scrollLeft = panState.startScrollLeft - deltaX;
        container.scrollTop = panState.startScrollTop - deltaY;
        event.preventDefault();
        event.stopPropagation();
    }, [revealMobileControls]);

    const handleImagePointerEnd = useCallback((event: PointerEvent<HTMLImageElement>) => {
        const panState = pointerPanState.current;
        if (!panState || panState.pointerId !== event.pointerId) return;
        try {
            event.currentTarget.releasePointerCapture(event.pointerId);
        } catch {
            // Ignore release errors
        }
        pointerPanState.current = null;
        setIsPanning(false);
        window.setTimeout(() => {
            panMovedRef.current = false;
        }, 50);
        event.preventDefault();
        event.stopPropagation();
    }, []);

    const zoomedImageStyle = useMemo<CSSProperties | undefined>(() => {
        if (!isZoomed || !naturalImageWidth) return undefined;
        const scaledWidth = Math.round(naturalImageWidth * zoomLevel);
        return {
            width: `${Math.max(280, scaledWidth)}px`,
            height: 'auto',
            maxWidth: 'none',
            maxHeight: 'none',
        };
    }, [isZoomed, naturalImageWidth, zoomLevel]);

    const zoomPercent = Math.round(zoomLevel * 100);
    const zoomedFullscreen = (isMobileDevice || mobileMode) && isZoomed;
    const containerSizeClass = isZoomed
        ? zoomedFullscreen
            ? 'h-full w-full'
            : 'max-h-[calc(100vh-2rem)] max-w-[calc(100vw-2rem)]'
        : 'max-h-[88vh] max-w-[88vw]';
    const imageSizeClass = isZoomed
        ? 'h-auto w-auto max-h-none max-w-none'
        : 'max-h-[88vh] max-w-[88vw] h-auto w-auto';

    // Focus point centering
    useEffect(() => {
        if (!isZoomed) return;
        const focusPoint = pendingZoomFocusRef.current;
        if (!focusPoint) return;

        let rafA: number | null = null;
        let rafB: number | null = null;
        rafA = window.requestAnimationFrame(() => {
            rafB = window.requestAnimationFrame(() => {
                const container = scrollContainerRef.current;
                const queuedFocus = pendingZoomFocusRef.current;
                if (!container || !queuedFocus) return;
                const maxScrollLeft = Math.max(0, container.scrollWidth - container.clientWidth);
                const maxScrollTop = Math.max(0, container.scrollHeight - container.clientHeight);
                const targetX = queuedFocus.xRatio * container.scrollWidth;
                const targetY = queuedFocus.yRatio * container.scrollHeight;
                const scrollLeft = clamp(targetX - container.clientWidth / 2, 0, maxScrollLeft);
                const scrollTop = clamp(targetY - container.clientHeight / 2, 0, maxScrollTop);
                container.scrollLeft = scrollLeft;
                container.scrollTop = scrollTop;
                pendingZoomFocusRef.current = null;
            });
        });

        return () => {
            if (rafA !== null) window.cancelAnimationFrame(rafA);
            if (rafB !== null) window.cancelAnimationFrame(rafB);
        };
    }, [isZoomed, naturalImageWidth, zoomLevel]);

    // ESC key listener
    useEffect(() => {
        if (!previewOpen) return;
        const onKey = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                event.preventDefault();
                closePreview();
            }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [closePreview, previewOpen]);

    const showLabel = typeof label === 'string' && label.trim().length > 0;

    return (
        <>
            {/* Optional Inline Trigger Thumbnail */}
            {showTrigger && !isControlled && (
                <div className={`${showLabel ? 'space-y-2' : ''} ${className}`.trim()}>
                    {showLabel && (
                        <div className="text-xs font-semibold text-zinc-400">{label}</div>
                    )}
                    <Image
                        src={imageUrl}
                        alt={alt}
                        width={thumbnailWidth ?? 800}
                        height={thumbnailHeight ?? 600}
                        className={`max-w-full h-auto rounded-lg border border-zinc-800 cursor-pointer hover:opacity-90 transition ${thumbnailClassName}`}
                        sizes="(max-width: 768px) 100vw, 50vw"
                        unoptimized
                        onClick={openPreview}
                    />
                </div>
            )}

            {/* Modal Overlay via Portal */}
            {previewOpen && isMounted && typeof document !== 'undefined' &&
                createPortal(
                    <div
                        className={`fixed inset-0 ${overlayZIndexClass} bg-gradient-to-b from-black/90 via-black/85 to-black/90 backdrop-blur-sm flex items-center justify-center select-none ${
                            zoomedFullscreen ? 'p-0' : 'p-4 md:p-10'
                        }`}
                        onClick={() => {
                            if (!panMovedRef.current) {
                                console.log('[ZoomableImagePreview] Closed via backdrop click');
                                closePreview();
                            }
                        }}
                        role="dialog"
                        aria-modal="true"
                    >
                        <div className="relative flex h-full w-full items-center justify-center">
                            {/* Scroll Container */}
                            <div
                                ref={scrollContainerRef}
                                className={`relative transition-all duration-200 ease-out ${
                                    isZoomed ? 'overflow-auto overscroll-contain' : 'overflow-hidden'
                                } ${containerSizeClass} ${
                                    zoomedFullscreen ? 'rounded-none shadow-none' : 'rounded-2xl shadow-2xl'
                                }`}
                                onClick={(e) => {
                                    // Clicking on the container padding/space outside the image closes preview
                                    if (e.target === e.currentTarget && !panMovedRef.current) {
                                        closePreview();
                                    }
                                }}
                            >
                                <Image
                                    src={imageUrl}
                                    alt={alt}
                                    width={1600}
                                    height={1200}
                                    className={`select-none transition-[width] duration-200 ease-out rounded-lg ${
                                        isZoomed
                                            ? (isPanning ? 'cursor-grabbing' : 'cursor-grab')
                                            : 'cursor-zoom-in'
                                    } ${imageSizeClass}`}
                                    sizes="(max-width: 1024px) 100vw, 90vw"
                                    unoptimized
                                    style={{
                                        ...zoomedImageStyle,
                                        touchAction: isZoomed ? 'none' : 'auto',
                                    }}
                                    onLoad={(event) => {
                                        const width = event.currentTarget.naturalWidth || null;
                                        setNaturalImageWidth(width);
                                    }}
                                    onPointerDown={handleImagePointerDown}
                                    onPointerMove={handleImagePointerMove}
                                    onPointerUp={handleImagePointerEnd}
                                    onPointerCancel={handleImagePointerEnd}
                                    onClick={handleImageClick}
                                />
                            </div>

                            {/* Top Right Controls Toolbar (Zoom, Tray, Close) */}
                            <div
                                className={`absolute right-4 top-4 flex w-[220px] flex-col items-end gap-2 transition-opacity duration-500 z-10 ${
                                    overlayControlsVisible ? 'opacity-100' : 'pointer-events-none opacity-0'
                                }`}
                                onClick={(e) => e.stopPropagation()}
                            >
                                <button
                                    type="button"
                                    onClick={(event) => {
                                        event.stopPropagation();
                                        closePreview();
                                    }}
                                    className="rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-mono text-white shadow-md backdrop-blur hover:bg-white/20 border border-white/20 focus:outline-none focus:ring focus:ring-white/30 transition-colors"
                                    aria-label="Close preview"
                                >
                                    Close
                                </button>
                                <button
                                    type="button"
                                    onClick={(event) => {
                                        event.stopPropagation();
                                        toggleZoomMode('button');
                                    }}
                                    className={`rounded-full px-3.5 py-1.5 text-xs font-mono text-white shadow-md backdrop-blur border border-white/20 focus:outline-none focus:ring focus:ring-white/30 transition-colors ${
                                        isZoomed ? 'bg-emerald-600/60 border-emerald-400/40 text-emerald-100' : 'bg-white/10 hover:bg-white/20'
                                    }`}
                                    aria-label="Toggle zoom mode"
                                    aria-pressed={isZoomed}
                                >
                                    {isZoomed ? 'Zoom Out' : 'Zoom'}
                                </button>
                                {isZoomed && (
                                    <button
                                        type="button"
                                        onClick={(event) => {
                                            event.stopPropagation();
                                            setZoomTrayExpanded((prev) => !prev);
                                        }}
                                        className="rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-mono text-white shadow-md backdrop-blur border border-white/20 hover:bg-white/20 focus:outline-none focus:ring focus:ring-white/30 whitespace-nowrap transition-colors"
                                        aria-label={zoomTrayExpanded ? 'Hide zoom controls' : 'Show zoom controls'}
                                        aria-expanded={zoomTrayExpanded}
                                    >
                                        {zoomTrayExpanded ? 'Hide tray' : 'Show tray'}
                                    </button>
                                )}

                                {/* Expandable Zoom Level Slider Tray */}
                                {isZoomed && zoomTrayExpanded && (
                                    <div
                                        className="w-full rounded-2xl border border-white/20 bg-zinc-950/80 p-3 shadow-xl backdrop-blur-md"
                                        onClick={(event) => event.stopPropagation()}
                                    >
                                        <div className="mb-2 flex items-center justify-between text-[11px] font-mono text-zinc-300">
                                            <span>Zoom level</span>
                                            <span className="font-semibold text-emerald-400">{zoomPercent}%</span>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <button
                                                type="button"
                                                onClick={handleZoomLevelDown}
                                                className="h-7 w-7 rounded-full border border-white/30 bg-white/10 text-xs font-mono text-white hover:bg-white/20 flex items-center justify-center focus:outline-none focus:ring focus:ring-white/30"
                                                aria-label="Zoom out"
                                            >
                                                -
                                            </button>
                                            <input
                                                type="range"
                                                min={MIN_ZOOM_LEVEL}
                                                max={MAX_ZOOM_LEVEL}
                                                step={ZOOM_STEP}
                                                value={zoomLevel}
                                                onChange={(event) => updateZoomLevel(Number(event.target.value), 'slider')}
                                                onClick={(event) => event.stopPropagation()}
                                                className="flex-1 accent-emerald-500 cursor-pointer h-1.5 bg-zinc-700 rounded-lg appearance-none"
                                                aria-label="Adjust zoom level"
                                            />
                                            <button
                                                type="button"
                                                onClick={handleZoomLevelUp}
                                                className="h-7 w-7 rounded-full border border-white/30 bg-white/10 text-xs font-mono text-white hover:bg-white/20 flex items-center justify-center focus:outline-none focus:ring focus:ring-white/30"
                                                aria-label="Zoom in"
                                            >
                                                +
                                            </button>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setZoomLevel(DEFAULT_ZOOM_LEVEL);
                                                if (scrollContainerRef.current) {
                                                    scrollContainerRef.current.scrollLeft = 0;
                                                    scrollContainerRef.current.scrollTop = 0;
                                                }
                                                pointerPanState.current = null;
                                                panMovedRef.current = false;
                                                setIsPanning(false);
                                            }}
                                            className="mt-2.5 w-full rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[10px] font-mono text-zinc-200 hover:bg-white/20 transition-colors"
                                        >
                                            Reset view
                                        </button>
                                        <p className="mt-2 text-[10px] font-mono text-zinc-400">
                                            {touchNavigationEnabled
                                                ? 'Drag to pan. Use +/- or slider to adjust.'
                                                : 'Drag to pan across the image while zoomed.'}
                                        </p>
                                    </div>
                                )}
                            </div>

                            {/* Bottom Guidance Hint */}
                            <div
                                className={`absolute inset-x-0 bottom-4 flex justify-center px-4 text-center text-xs font-mono text-zinc-400 transition-opacity duration-500 pointer-events-none ${
                                    showHint ? 'opacity-100' : 'opacity-0'
                                }`}
                            >
                                <span className="bg-black/60 backdrop-blur-sm px-3 py-1 rounded-full border border-white/10">
                                    {isZoomed
                                        ? 'Drag to pan. Use zoom tray to adjust.'
                                        : 'Click image or tap Zoom to enable zoom mode.'}
                                </span>
                            </div>
                        </div>
                    </div>,
                    document.body
                )
            }
        </>
    );
}