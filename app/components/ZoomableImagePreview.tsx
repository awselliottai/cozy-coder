'use client';

import { useState, useRef, useEffect, useCallback, useSyncExternalStore, type MouseEvent, type PointerEvent } from 'react';
import { createPortal } from 'react-dom';

export interface ZoomableImagePreviewProps {
    imageUrl: string;
    alt?: string;
    isOpen?: boolean;
    onClose?: () => void;
    className?: string;
}

const ZOOMED_IN_SCALE = 2.2;
const emptySubscribe = () => () => {};

function ZoomableImageModal({
    imageUrl,
    alt = 'Preview image',
    onClose,
    className = '',
}: {
    imageUrl: string;
    alt?: string;
    onClose?: () => void;
    className?: string;
}) {
    const [isZoomed, setIsZoomed] = useState(false);
    const [isDragging, setIsDragging] = useState(false);
    const scrollContainerRef = useRef<HTMLDivElement>(null);
    const dragStartRef = useRef<{ x: number; y: number; scrollLeft: number; scrollTop: number } | null>(null);
    const hasDraggedRef = useRef(false);

    // Handle ESC key to close and body scroll lock
    useEffect(() => {
        console.log('[ZoomableImagePreview] Modal active for:', imageUrl);
        document.body.style.overflow = 'hidden';

        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                e.preventDefault();
                console.log('[ZoomableImagePreview] Closed via ESC');
                onClose?.();
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => {
            document.body.style.overflow = '';
            window.removeEventListener('keydown', handleKeyDown);
        };
    }, [imageUrl, onClose]);

    const toggleZoom = useCallback((e?: MouseEvent) => {
        if (e) e.stopPropagation();
        setIsZoomed(prev => {
            const next = !prev;
            console.log('[ZoomableImagePreview] Zoom toggled:', next ? `${ZOOMED_IN_SCALE}x` : 'Fit');
            return next;
        });
    }, []);

    const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
        if (!isZoomed || !scrollContainerRef.current) return;
        dragStartRef.current = {
            x: e.clientX,
            y: e.clientY,
            scrollLeft: scrollContainerRef.current.scrollLeft,
            scrollTop: scrollContainerRef.current.scrollTop,
        };
        hasDraggedRef.current = false;
        setIsDragging(true);
        e.currentTarget.setPointerCapture(e.pointerId);
    };

    const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
        if (!isDragging || !dragStartRef.current || !scrollContainerRef.current) return;
        const dx = e.clientX - dragStartRef.current.x;
        const dy = e.clientY - dragStartRef.current.y;
        if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
            hasDraggedRef.current = true;
        }
        scrollContainerRef.current.scrollLeft = dragStartRef.current.scrollLeft - dx;
        scrollContainerRef.current.scrollTop = dragStartRef.current.scrollTop - dy;
    };

    const handlePointerUp = (e: PointerEvent<HTMLDivElement>) => {
        if (isDragging) {
            setIsDragging(false);
            dragStartRef.current = null;
            try {
                e.currentTarget.releasePointerCapture(e.pointerId);
            } catch {
                // Ignore if capture was already released
            }
            setTimeout(() => {
                hasDraggedRef.current = false;
            }, 50);
        }
    };

    return (
        <div
            className={`fixed inset-0 z-50 flex flex-col bg-zinc-950/90 backdrop-blur-md transition-opacity duration-200 ${className}`}
            onClick={() => {
                console.log('[ZoomableImagePreview] Closed via outer backdrop click');
                onClose?.();
            }}
        >
            {/* Top Toolbar: Displays only Zoom and Close controls */}
            <header
                className="relative z-10 flex items-center justify-between px-6 py-4 border-b border-zinc-800/80 bg-zinc-950/80"
                onClick={e => e.stopPropagation()}
            >
                <div className="flex items-center gap-2 text-xs font-mono text-zinc-400">
                    <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
                    <span className="truncate max-w-xs">{alt}</span>
                    <span className="text-zinc-600">|</span>
                    <span className="text-emerald-400/80">{isZoomed ? `${Math.round(ZOOMED_IN_SCALE * 100)}%` : 'Fit to screen'}</span>
                </div>

                <div className="flex items-center gap-3">
                    {/* Zoom Button */}
                    <button
                        type="button"
                        onClick={toggleZoom}
                        className="flex items-center gap-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700/80 px-3.5 py-1.5 text-xs font-mono text-zinc-200 hover:text-white transition-colors"
                        title={isZoomed ? 'Zoom out to fit' : 'Zoom in'}
                    >
                        {isZoomed ? (
                            <>
                                <svg className="w-3.5 h-3.5 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM13 10H7" />
                                </svg>
                                Zoom Out
                            </>
                        ) : (
                            <>
                                <svg className="w-3.5 h-3.5 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM10 7v6m3-3H7" />
                                </svg>
                                Zoom
                            </>
                        )}
                    </button>

                    {/* Close Button */}
                    <button
                        type="button"
                        onClick={() => {
                            console.log('[ZoomableImagePreview] Closed via close button');
                            onClose?.();
                        }}
                        className="flex items-center gap-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 px-3 py-1.5 text-xs font-mono text-zinc-300 hover:text-white transition-colors"
                        title="Close preview (ESC)"
                    >
                        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                        </svg>
                        Close
                    </button>
                </div>
            </header>

            {/* Preview Viewport: Clicking anywhere outside the image closes the preview */}
            <div
                ref={scrollContainerRef}
                className={`flex-1 overflow-auto flex items-center justify-center p-4 ${
                    isZoomed ? (isDragging ? 'cursor-grabbing' : 'cursor-grab') : 'cursor-default'
                }`}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onClick={() => {
                    if (!hasDraggedRef.current) {
                        console.log('[ZoomableImagePreview] Closed via outside image viewport click');
                        onClose?.();
                    }
                }}
            >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                    src={imageUrl}
                    alt={alt}
                    draggable={false}
                    className={`select-none rounded-lg border border-zinc-800 shadow-2xl transition-transform duration-200 ${
                        isZoomed
                            ? 'max-w-none max-h-none cursor-zoom-out'
                            : 'max-w-[88vw] max-h-[82vh] object-contain cursor-zoom-in'
                    }`}
                    style={
                        isZoomed
                            ? {
                                  transform: `scale(${ZOOMED_IN_SCALE})`,
                                  transformOrigin: 'center center',
                                  margin: '15vh 15vw',
                              }
                            : undefined
                    }
                    onClick={e => {
                        e.stopPropagation();
                        if (!hasDraggedRef.current) {
                            toggleZoom(e);
                        }
                    }}
                />
            </div>
        </div>
    );
}

export function ZoomableImagePreview({
    imageUrl,
    alt = 'Preview image',
    isOpen = true,
    onClose,
    className = '',
}: ZoomableImagePreviewProps) {
    const isMounted = useSyncExternalStore(emptySubscribe, () => true, () => false);

    if (!isOpen || !isMounted || !imageUrl) return null;

    return createPortal(
        <ZoomableImageModal
            key={imageUrl}
            imageUrl={imageUrl}
            alt={alt}
            onClose={onClose}
            className={className}
        />,
        document.body
    );
}