'use client';

import { useRef, useState, type DragEvent } from 'react';
import { IKContext, IKUpload } from 'imagekitio-react';
import { ZoomableImagePreview } from './ZoomableImagePreview';

export type ImageKitAuthentication = {
    signature: string;
    expire: number;
    token: string;
};

export type ImageKitUploadResult = {
    url?: string;
    filePath?: string;
    fileId?: string;
    name?: string;
    thumbnailUrl?: string;
    height?: number;
    width?: number;
    size?: number;
    [key: string]: unknown;
};

export interface ImageKitUploaderCardProps {
    authenticator?: () => Promise<ImageKitAuthentication>;
    onSuccess?: (res: ImageKitUploadResult) => void;
    onError?: (err: unknown) => void;
    onUploadStart?: () => void;
    onUploadProgress?: (progress: ProgressEvent) => void;
    displayImageUrl?: string;
    publicKey?: string;
    endpoint?: string;
    title?: string;
    description?: string;
    uploadTag?: string;
    fileName?: string;
    className?: string;
    onClose?: () => void;
}

const defaultAuthenticator = async (): Promise<ImageKitAuthentication> => {
    try {
        const response = await fetch('/api/imagekit/auth');
        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`Authentication endpoint error (${response.status}): ${errorText}`);
        }
        const data = await response.json();
        if (!data.signature || !data.token || !data.expire) {
            throw new Error('Invalid authentication response from server');
        }
        return {
            signature: data.signature,
            expire: data.expire,
            token: data.token,
        };
    } catch (error) {
        console.error('[ImageKitUploaderCard] Failed to fetch auth signature:', error);
        throw error;
    }
};

export function ImageKitUploaderCard({
    authenticator = defaultAuthenticator,
    onSuccess,
    onError,
    onUploadStart,
    onUploadProgress,
    displayImageUrl,
    publicKey = process.env.NEXT_PUBLIC_IMAGEKIT_PUBLIC_KEY || '',
    endpoint = process.env.NEXT_PUBLIC_IMAGEKIT_URL_ENDPOINT || '',
    title = 'Host image with ImageKit',
    description = 'Upload an image to get a high-speed CDN URL and vision analysis',
    uploadTag = 'chat-upload',
    fileName = 'chat_image',
    className = '',
    onClose,
}: ImageKitUploaderCardProps) {
    const [isDragging, setIsDragging] = useState(false);
    const [isUploading, setIsUploading] = useState(false);
    const [copied, setCopied] = useState(false);
    const [showPreview, setShowPreview] = useState(false);
    const [lastUploadedUrl, setLastUploadedUrl] = useState<string | null>(null);
    const containerRef = useRef<HTMLDivElement>(null);
    const dragCounter = useRef(0);

    const handleDragEnter = (e: DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        dragCounter.current += 1;
        if (e.dataTransfer.items && e.dataTransfer.items.length > 0) {
            setIsDragging(true);
        }
    };

    const handleDragOver = (e: DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
    };

    const handleDragLeave = (e: DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        dragCounter.current -= 1;
        if (dragCounter.current === 0) {
            setIsDragging(false);
        }
    };

    const handleDrop = (e: DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        dragCounter.current = 0;
        setIsDragging(false);

        if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
            const file = e.dataTransfer.files[0];
            if (!file.type.startsWith('image/')) {
                onError?.(new Error('Please choose a valid image file.'));
                return;
            }
            if (containerRef.current) {
                const inputElement = containerRef.current.querySelector('input[type="file"]') as HTMLInputElement;
                if (inputElement) {
                    const dataTransfer = new DataTransfer();
                    dataTransfer.items.add(file);
                    inputElement.files = dataTransfer.files;

                    // Trigger change event to let IKUpload handle it
                    const event = new Event('change', { bubbles: true });
                    inputElement.dispatchEvent(event);
                }
            }
        }
    };

    const handleInternalUploadStart = () => {
        setIsUploading(true);
        onUploadStart?.();
    };

    const handleInternalSuccess = (res: ImageKitUploadResult) => {
        setIsUploading(false);
        if (res.url) {
            setLastUploadedUrl(res.url);
        }
        console.log('[ImageKitUploaderCard] Upload succeeded:', res);
        onSuccess?.(res);
    };

    const handleInternalError = (err: unknown) => {
        setIsUploading(false);
        console.error('[ImageKitUploaderCard] Upload failed:', err);
        onError?.(err);
    };

    const activeImageUrl = displayImageUrl || lastUploadedUrl;

    const copyToClipboard = async (url: string) => {
        try {
            await navigator.clipboard.writeText(url);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch (err) {
            console.error('Failed to copy URL to clipboard:', err);
        }
    };

    return (
        <div
            ref={containerRef}
            className={`relative rounded-xl border bg-zinc-900/90 backdrop-blur-sm p-4 text-zinc-100 transition-all ${
                isDragging
                    ? 'border-emerald-500 bg-emerald-500/10 shadow-lg shadow-emerald-500/10'
                    : 'border-zinc-800 hover:border-zinc-700'
            } ${className}`}
            onDragEnter={handleDragEnter}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
        >
            {/* Header */}
            <div className="flex items-start justify-between gap-2 mb-3">
                <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-lg bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                    </div>
                    <div>
                        <h3 className="text-xs font-semibold tracking-tight text-zinc-100">{title}</h3>
                        {description && (
                            <p className="text-[11px] text-zinc-400 font-mono">{description}</p>
                        )}
                    </div>
                </div>
                {onClose && (
                    <button
                        type="button"
                        onClick={onClose}
                        className="text-zinc-500 hover:text-zinc-300 p-1 rounded-md hover:bg-zinc-800 transition-colors"
                        title="Close upload card"
                    >
                        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                )}
            </div>

            {/* Upload Area */}
            <div className="mt-2 flex flex-col gap-3">
                <div className="flex flex-col sm:flex-row items-center gap-3">
                    <div className="w-full sm:w-auto">
                        <IKContext
                            publicKey={publicKey}
                            urlEndpoint={endpoint}
                            authenticator={authenticator}
                        >
                            <IKUpload
                                aria-label="Choose an image to upload to ImageKit"
                                accept="image/*"
                                className="block w-full text-xs text-zinc-400 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-mono file:bg-emerald-600/20 file:text-emerald-300 hover:file:bg-emerald-600/30 file:cursor-pointer cursor-pointer border border-zinc-700/60 rounded-lg p-1 bg-zinc-950/60 focus:outline-none focus:border-emerald-500"
                                fileName={fileName}
                                useUniqueFileName={true}
                                isPrivateFile={false}
                                tags={[uploadTag]}
                                onUploadStart={handleInternalUploadStart}
                                onUploadProgress={onUploadProgress}
                                onSuccess={handleInternalSuccess}
                                onError={handleInternalError}
                            />
                        </IKContext>
                    </div>

                    <span className="text-[11px] text-zinc-500 font-mono hidden sm:inline">
                        (or drag & drop anywhere here)
                    </span>
                </div>

                {/* Uploading progress indicator */}
                {isUploading && (
                    <div className="flex items-center gap-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20 px-3 py-2 text-xs text-emerald-300 font-mono">
                        <svg className="w-3.5 h-3.5 animate-spin text-emerald-400" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                        </svg>
                        Uploading to ImageKit CDN...
                    </div>
                )}

                {/* Display active image preview and hosted URL */}
                {activeImageUrl && (
                    <div className="mt-1 rounded-lg border border-zinc-800 bg-zinc-950/80 p-3 space-y-2">
                        <div className="flex items-center justify-between text-[11px]">
                            <span className="text-zinc-400 font-mono flex items-center gap-1.5">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block"></span>
                                Hosted on ImageKit
                            </span>
                            <button
                                type="button"
                                onClick={() => copyToClipboard(activeImageUrl)}
                                className="text-emerald-400 hover:text-emerald-300 font-mono text-[10px] px-2 py-0.5 rounded bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/20 transition-colors"
                            >
                                {copied ? 'Copied!' : 'Copy URL'}
                            </button>
                        </div>
                        <div className="flex items-center gap-3">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                                src={activeImageUrl}
                                alt="Hosted preview"
                                className="w-12 h-12 object-cover rounded-md border border-zinc-700 bg-zinc-900 cursor-pointer hover:opacity-80 transition-opacity"
                                onClick={() => setShowPreview(true)}
                                title="Click to view full preview"
                            />
                            <div className="flex-1 min-w-0">
                                <p className="text-[11px] font-mono text-zinc-300 truncate select-all">
                                    {activeImageUrl}
                                </p>
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {/* Zoomable Image Preview Modal */}
            {showPreview && activeImageUrl && (
                <ZoomableImagePreview
                    imageUrl={activeImageUrl}
                    alt="ImageKit Upload"
                    isOpen={showPreview}
                    onClose={() => setShowPreview(false)}
                />
            )}
        </div>
    );
}