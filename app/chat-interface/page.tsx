'use client';

import { useChat } from '@ai-sdk/react';
import { useState, useRef, useCallback, useEffect } from 'react';
import Link from 'next/link';
import ModelSelector, { VISION_MODEL_SLUGS } from '../components/ModelSelector';
import { ImageKitUploaderCard, type ImageKitUploadResult } from '../components/ImageKitUploaderCard';
import { ZoomableImagePreview } from '../components/ZoomableImagePreview';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { ModernSpinner } from '../components/ModernSpinner';

// Simple ImageKit direct upload via auth endpoint + fetch (for screen drops)
async function uploadToImageKit(file: File): Promise<{ url: string; fileId: string }> {
    const authRes = await fetch('/api/imagekit/auth');
    if (!authRes.ok) {
        const errText = await authRes.text();
        throw new Error(`Failed to get ImageKit auth: ${errText}`);
    }
    const { signature, expire, token } = await authRes.json();

    const publicKey = process.env.NEXT_PUBLIC_IMAGEKIT_PUBLIC_KEY;
    if (!publicKey) {
        throw new Error('NEXT_PUBLIC_IMAGEKIT_PUBLIC_KEY is not configured');
    }

    const formData = new FormData();
    formData.append('file', file);
    formData.append('fileName', file.name);
    formData.append('useUniqueFileName', 'true');
    formData.append('tags', 'chat-upload');
    formData.append('signature', signature);
    formData.append('expire', String(expire));
    formData.append('token', token);
    formData.append('publicKey', publicKey);

    const uploadRes = await fetch('https://upload.imagekit.io/api/v1/files/upload', {
        method: 'POST',
        body: formData,
    });

    if (!uploadRes.ok) {
        const err = await uploadRes.json().catch(() => ({ message: 'ImageKit upload failed' }));
        throw new Error(err.message || 'ImageKit upload failed');
    }

    const data = await uploadRes.json();
    return { url: data.url, fileId: data.fileId };
}

// Analyze image with vision model, optionally with a custom focus prompt
async function analyzeImage(imageUrl: string, visionModel: string, customPrompt?: string): Promise<string> {
    const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageUrl, model: visionModel, prompt: customPrompt }),
    });

    if (!res.ok) {
        const errText = await res.text();
        throw new Error(`Image analysis failed (${res.status}): ${errText}`);
    }
    const { description } = await res.json();
    return description;
}

// ---------------------------------------------------------------------------
// Re-interpret keyword detection
// ---------------------------------------------------------------------------

const REINTERPRET_PATTERN = /\b(re-?interpret|re-?analyze|re-?analy[sz]e|re-?examine|re-?read|re-?look|look again|take another look|describe again|describe differently|describe in terms of|from the (?:perspective|viewpoint|lens|angle) of|focus on|pay attention to|what do you see in terms of|what(?:'s| is) (?:in |happening in )?(?:the |this )?(?:image|photo|picture|drawing|screenshot|illustration|diagram|chart|graph|poster|meme|painting|artwork)?\s*(?:specifically |particularly |especially )?(?:about |regarding |concerning )?)\b/i;

interface ReinterpretDetection {
    isReinterpret: boolean;
    focus: string | null;
}

function detectReinterpret(text: string): ReinterpretDetection {
    const match = text.match(REINTERPRET_PATTERN);
    if (!match) return { isReinterpret: false, focus: null };

    // Extract the user's specific focus/focus area from the message.
    // Patterns like "reinterpret the image in terms of colors and lighting"
    // or "reanalyze focusing on the people" or "describe again specifically the text"
    const focusPatterns = [
        // "reinterpret ... in terms of X"
        /(?:re-?interpret|re-?analyze|re-?analy[sz]e|re-?examine|describe again|describe differently)\b[^.]*?\b(?:in terms of|regarding|concerning|about|specifically|particularly|especially)\s+(.+?)(?:\.|$)/i,
        // "reanalyze focusing on X"
        /\b(?:re-?analyze|re-?analy[sz]e|re-?interpret|re-?examine|describe)\b[^.]*?\bfocusing? on\s+(.+?)(?:\.|$)/i,
        // "from the perspective of X"
        /from the (?:perspective|viewpoint|lens|angle) of\s+(.+?)(?:\.|$)/i,
        // "focus on X"
        /\bfocus(?:ed|ing)? on\s+(.+?)(?:\.|$)/i,
        // "look again at X" / "take another look at X"
        /(?:look again|take another look|re-?look)\s+(?:at\s+)?(.+?)(?:\.|$)/i,
        // "pay attention to X"
        /pay attention to\s+(.+?)(?:\.|$)/i,
        // "what do you see ... about/regarding X"
        /what(?:'s| is)?\s+(?:in |happening in )?(?:the |this )?(?:image|photo|picture)[^.]*?\b(?:about|regarding|concerning)\s+(.+?)(?:\.|$)/i,
        // Bare "describe X" fallback
        /\bdescribe\s+(?:the\s+)?(?:image|photo|picture|screenshot|drawing|illustration|artwork)?\s*(?:specifically|particularly|especially)?\s*(.+?)(?:\.|$)/i,
    ];

    for (const pattern of focusPatterns) {
        const focusMatch = text.match(pattern);
        if (focusMatch?.[1]) {
            return { isReinterpret: true, focus: focusMatch[1].trim() };
        }
    }

    // If we matched a reinterpret keyword but couldn't extract a specific focus,
    // use the entire message as the focus context
    return { isReinterpret: true, focus: text.trim() };
}

function buildFocusPrompt(focus: string): string {
    return (
        `The user wants you to re-analyze this image with a specific focus. ` +
        `Their request: "${focus}"\n\n` +
        `Re-examine the image carefully and provide a detailed description ` +
        `that specifically addresses their focus area. ` +
        `Cover what you observe related to: ${focus}. ` +
        `Be thorough and precise about this particular aspect.`
    );
}

// ---------------------------------------------------------------------------

export default function Chat() {
    const [input, setInput] = useState('');
    const [model, setModel] = useState('deepseek/deepseek-v4-flash');
    const [imageDescription, setImageDescription] = useState<string>('');
    const [uploadedImageUrl, setUploadedImageUrl] = useState<string>('');
    const [previewImageUrl, setPreviewImageUrl] = useState<string | null>(null);
    const [uploading, setUploading] = useState(false);
    const [showUploaderCard, setShowUploaderCard] = useState(false);
    const [visionModel, setVisionModel] = useState<string>(VISION_MODEL_SLUGS[2]); // gemini-3-flash-preview
    const [isVisionMode, setIsVisionMode] = useState(false);
    const [dragOver, setDragOver] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const textareaRef = useRef<HTMLTextAreaElement>(null);
    const { messages, sendMessage, status } = useChat();
    const isStreaming = status === 'submitted' || status === 'streaming';

    // Auto-adjust textarea height as user types multiple lines
    useEffect(() => {
        const textarea = textareaRef.current;
        if (!textarea) return;
        textarea.style.height = 'auto';
        const nextHeight = Math.min(Math.max(textarea.scrollHeight, 38), 200);
        textarea.style.height = `${nextHeight}px`;
    }, [input]);

    const processUploadedImageUrl = useCallback(async (url: string, fileName = 'image') => {
        setUploading(true);
        setIsVisionMode(true);
        setUploadedImageUrl(url);

        try {
            console.log('[Chat] Analyzing uploaded image:', url);
            const description = await analyzeImage(url, visionModel);
            setImageDescription(description);

            // Send image and its description to chat (include description in body too)
            sendMessage({
                text: `![Uploaded Image: ${fileName}](${url})\n\n${description}`,
            }, { body: { model: visionModel, imageDescription: description } });

            // Switch back to text model after a short delay
            setTimeout(() => {
                setIsVisionMode(false);
                setModel(prev => {
                    if (VISION_MODEL_SLUGS.includes(prev as typeof VISION_MODEL_SLUGS[number])) {
                        return 'deepseek/deepseek-v4-flash';
                    }
                    return prev;
                });
            }, 100);
        } catch (err) {
            console.error('[Chat] Vision analysis failed:', err);
            sendMessage({
                text: `[Image uploaded: ${url}]\n\n⚠️ Failed to analyze image with vision model: ${err instanceof Error ? err.message : 'Unknown error'}`,
            });
        } finally {
            setUploading(false);
        }
    }, [visionModel, sendMessage]);

    // Re-interpret the uploaded image with a (possibly different) vision model and optional focus
    const reInterpretImage = useCallback(async (focusPrompt?: string) => {
        if (!uploadedImageUrl) return;
        setUploading(true);
        try {
            const prompt = focusPrompt ? buildFocusPrompt(focusPrompt) : undefined;
            const description = await analyzeImage(uploadedImageUrl, visionModel, prompt);
            setImageDescription(description);

            // Send the updated interpretation as a new chat message
            const focusNote = focusPrompt ? ` (focused on: ${focusPrompt})` : '';
            sendMessage({
                text: `[Re-interpreted with ${visionModel}${focusNote}]\n\n${description}`,
            }, { body: { model: visionModel, imageDescription: description } });
        } catch (err) {
            console.error('[Chat] Re-interpretation failed:', err);
            sendMessage({
                text: `⚠️ Failed to re-interpret image: ${err instanceof Error ? err.message : 'Unknown error'}`,
            });
        } finally {
            setUploading(false);
        }
    }, [uploadedImageUrl, visionModel, sendMessage]);

    const handleImageUpload = useCallback(async (file: File) => {
        if (!file.type.startsWith('image/')) return;
        setUploading(true);
        setIsVisionMode(true);

        try {
            console.log('[Chat] Uploading file to ImageKit:', file.name);
            const { url } = await uploadToImageKit(file);
            await processUploadedImageUrl(url, file.name);
        } catch (err) {
            console.error('[Chat] Image upload failed:', err);
            sendMessage({
                text: `Failed to upload image to ImageKit: ${err instanceof Error ? err.message : 'Unknown error'}`,
            });
            setUploading(false);
        }
    }, [processUploadedImageUrl, sendMessage]);

    const handleImageKitCardSuccess = (res: ImageKitUploadResult) => {
        if (res.url) {
            processUploadedImageUrl(res.url, res.name || 'image');
        }
    };

    const handleImageKitCardError = (err: unknown) => {
        console.error('[Chat] ImageKit card upload error:', err);
        sendMessage({
            text: `ImageKit upload failed: ${err instanceof Error ? err.message : 'Unknown error'}`,
        });
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) handleImageUpload(file);
        if (fileInputRef.current) fileInputRef.current.value = '';
    };

    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault();
        setDragOver(false);
        const file = e.dataTransfer.files[0];
        if (file) handleImageUpload(file);
    };

    const handleDragOver = (e: React.DragEvent) => {
        e.preventDefault();
        setDragOver(true);
    };

    const handleDragLeave = (e: React.DragEvent) => {
        e.preventDefault();
        setDragOver(false);
    };

    // Form submit: check for auto re-interpret, then send text message
    const handleSubmit = useCallback(async (e: React.FormEvent) => {
        e.preventDefault();
        const text = input.trim();
        if (!text) return;

        // Check if this message triggers an auto re-interpret
        if (uploadedImageUrl) {
            const detection = detectReinterpret(text);
            if (detection.isReinterpret) {
                setInput('');
                await reInterpretImage(detection.focus ?? text);
                return;
            }
        }

        // Normal text message
        sendMessage({ text }, { body: { model, imageDescription: imageDescription || undefined } });
        setInput('');
        if (textareaRef.current) {
            textareaRef.current.style.height = 'auto';
        }
    }, [input, uploadedImageUrl, model, imageDescription, sendMessage, reInterpretImage]);

    return (
        <div className="flex flex-col min-h-screen bg-zinc-950 text-zinc-100">
            {/* Header */}
            <header className="flex items-center justify-between px-6 py-4 border-b border-zinc-800 bg-zinc-950/80 backdrop-blur-sm sticky top-0 z-10">
                <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-emerald-500/20 flex items-center justify-center">
                        <svg className="w-4 h-4 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
                        </svg>
                    </div>
                    <h1 className="text-sm font-semibold tracking-tight text-zinc-100">Chat</h1>
                </div>
                <div className="flex items-center gap-3">
                    <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-950/40 border border-emerald-500/20 text-[10px] font-mono text-emerald-400 select-none" title="OpenRouter models have real-time web search tool enabled">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                        <span>Web Search</span>
                    </div>
                    <ModelSelector
                        value={model}
                        onChange={setModel}
                        showVisionModels={isVisionMode}
                    />
                    <Link href="/" className="flex items-center gap-1.5 text-xs text-zinc-400 hover:text-zinc-200 font-mono transition-colors">
                        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                        </svg>
                        home
                    </Link>
                </div>
            </header>

            {/* Messages area */}
            <div className="flex-1 overflow-y-auto px-6 py-6">
                <div className="max-w-2xl mx-auto space-y-6">
                    {messages.length === 0 && (
                        <div className="flex flex-col items-center justify-center py-24 text-center">
                            <div className="w-14 h-14 rounded-2xl bg-zinc-800 border border-zinc-700 flex items-center justify-center mb-5">
                                <svg className="w-7 h-7 text-zinc-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M7.5 8.25h9m-9 3H12m-9.75 1.51c0 1.6 1.123 2.994 2.707 3.227 1.129.166 2.27.293 3.423.379.35.026.67.21.865.501L12 21l2.755-4.133a1.14 1.14 0 01.865-.501 48.172 48.172 0 003.423-.379c1.584-.233 2.707-1.626 2.707-3.228V6.741c0-1.602-1.123-2.995-2.707-3.228A48.394 48.394 0 0012 3c-2.392 0-4.744.175-7.043.513C3.373 3.746 2.25 5.14 2.25 6.741v6.018z" />
                                </svg>
                            </div>
                            <p className="text-zinc-400 text-sm">Start a conversation</p>
                            <p className="text-zinc-600 text-xs mt-1.5 font-mono">Ask questions, search the web (e.g. &quot;Search the web for...&quot;), or host/drop an image</p>
                        </div>
                    )}

                    {messages.map(message => (
                        <div
                            key={message.id}
                            className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
                        >
                            <div
                                className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                                    message.role === 'user'
                                        ? 'bg-emerald-600/20 border border-emerald-500/20 text-emerald-50'
                                        : 'bg-zinc-800/80 border border-zinc-700/50 text-zinc-200'
                                }`}
                            >
                                {message.role === 'assistant' && (
                                    <div className="flex items-center gap-1.5 mb-1.5">
                                        <div className="w-1.5 h-1.5 rounded-full bg-emerald-400"></div>
                                        <span className="text-[10px] font-mono text-zinc-500 uppercase tracking-wider">AI</span>
                                    </div>
                                )}
                                {message.role === 'user' && (
                                    <div className="flex items-center justify-end gap-1.5 mb-1.5">
                                        <span className="text-[10px] font-mono text-emerald-400/60 uppercase tracking-wider">You</span>
                                    </div>
                                )}
                                {message.parts.map((part, i) => {
                                    switch (part.type) {
                                        case 'text':
                                            return (
                                                <div
                                                    key={`${message.id}-${i}`}
                                                    className="min-w-0 break-words [&>*:first-child]:mt-0 [&>*:last-child]:mb-0"
                                                >
                                                    <ReactMarkdown
                                                        remarkPlugins={[remarkGfm]}
                                                        components={{
                                                            h1: ({ children }) => <h1 className="mt-5 mb-2 max-w-none text-xl font-semibold leading-tight tracking-normal">{children}</h1>,
                                                            h2: ({ children }) => <h2 className="mt-5 mb-2 text-lg font-semibold leading-tight tracking-normal">{children}</h2>,
                                                            h3: ({ children }) => <h3 className="mt-4 mb-2 text-base font-semibold leading-tight tracking-normal">{children}</h3>,
                                                            p: ({ children }) => <p className="mb-3 leading-relaxed">{children}</p>,
                                                            a: ({ children, href }) => (
                                                                <a
                                                                    href={href}
                                                                    target="_blank"
                                                                    rel="noreferrer"
                                                                    className="text-emerald-400 underline decoration-emerald-400/40 underline-offset-2 hover:text-emerald-300 break-all"
                                                                >
                                                                    {children}
                                                                </a>
                                                            ),
                                                            img: ({ src, alt }) => {
                                                                const validSrc = typeof src === 'string' ? src : '';
                                                                if (!validSrc) return null;
                                                                return (
                                                                    // eslint-disable-next-line @next/next/no-img-element
                                                                    <img
                                                                        src={validSrc}
                                                                        alt={alt || 'Uploaded image'}
                                                                        className="my-3 max-h-72 max-w-full rounded-xl border border-zinc-700/80 object-cover shadow-md cursor-pointer hover:opacity-90 transition-opacity"
                                                                        loading="lazy"
                                                                        onClick={() => setPreviewImageUrl(validSrc)}
                                                                        title="Click to zoom image"
                                                                    />
                                                                );
                                                            },
                                                            ul: ({ children }) => <ul className="mb-3 ml-5 list-disc space-y-1">{children}</ul>,
                                                            ol: ({ children }) => <ol className="mb-3 ml-5 list-decimal space-y-1">{children}</ol>,
                                                            li: ({ children }) => <li className="pl-1 marker:text-zinc-500">{children}</li>,
                                                            blockquote: ({ children }) => (
                                                                <blockquote className="mb-3 border-l-2 border-zinc-600 pl-3 text-zinc-400">
                                                                    {children}
                                                                </blockquote>
                                                            ),
                                                            code: ({ children, className }) => (
                                                                <code className={`rounded bg-zinc-950/70 px-1.5 py-0.5 font-mono text-[0.9em] text-emerald-200 ${className ?? ''}`}>
                                                                    {children}
                                                                </code>
                                                            ),
                                                            pre: ({ children }) => (
                                                                <pre className="mb-3 overflow-x-auto rounded-lg border border-zinc-700 bg-zinc-950 p-3 text-xs leading-relaxed [&_code]:bg-transparent [&_code]:p-0">
                                                                    {children}
                                                                </pre>
                                                            ),
                                                            table: ({ children }) => (
                                                                <div className="mb-3 overflow-x-auto rounded-lg border border-zinc-700">
                                                                    <table className="w-full border-collapse text-left text-xs">{children}</table>
                                                                </div>
                                                            ),
                                                            thead: ({ children }) => <thead className="bg-zinc-900 text-zinc-100">{children}</thead>,
                                                            th: ({ children }) => <th className="border-b border-r border-zinc-700 px-3 py-2 font-semibold last:border-r-0">{children}</th>,
                                                            td: ({ children }) => <td className="border-b border-r border-zinc-700/60 px-3 py-2 align-top last:border-r-0">{children}</td>,
                                                            hr: () => <hr className="my-4 border-zinc-700" />,
                                                            input: props => <input {...props} className="mr-2 accent-emerald-500" disabled />,
                                                        }}
                                                    >
                                                        {part.text}
                                                    </ReactMarkdown>
                                                </div>
                                            );

                                        case 'reasoning':
                                            return (
                                                <details
                                                    key={`${message.id}-${i}`}
                                                    className="my-2 rounded-xl bg-zinc-900/90 border border-zinc-800 p-2.5 text-xs text-zinc-400 font-mono group"
                                                >
                                                    <summary className="cursor-pointer select-none text-[11px] text-zinc-400 hover:text-zinc-200 flex items-center gap-2">
                                                        <span className="w-1.5 h-1.5 rounded-full bg-amber-400/80 group-open:bg-amber-300"></span>
                                                        <span>Thinking trace {part.state === 'streaming' ? '(in progress...)' : ''}</span>
                                                    </summary>
                                                    <div className="mt-2 text-zinc-400 whitespace-pre-wrap leading-relaxed border-t border-zinc-800/80 pt-2 text-[11px]">
                                                        {part.text}
                                                    </div>
                                                </details>
                                            );

                                        case 'source-url':
                                            return (
                                                <div key={`${message.id}-${i}`} className="my-1 inline-block mr-2">
                                                    <a
                                                        href={part.url}
                                                        target="_blank"
                                                        rel="noreferrer"
                                                        className="inline-flex items-center gap-1.5 text-xs font-mono px-2.5 py-1 rounded-lg bg-zinc-900 border border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/10 hover:border-emerald-500/50 transition-colors"
                                                        title={part.url}
                                                    >
                                                        <svg className="w-3 h-3 text-emerald-400 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                                            <path strokeLinecap="round" strokeLinejoin="round" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
                                                        </svg>
                                                        <span className="truncate max-w-[220px]">{part.title || part.url}</span>
                                                    </a>
                                                </div>
                                            );

                                        case 'source-document':
                                            return (
                                                <div key={`${message.id}-${i}`} className="my-1 inline-block mr-2">
                                                    <span className="inline-flex items-center gap-1.5 text-xs font-mono px-2.5 py-1 rounded-lg bg-zinc-900 border border-zinc-700 text-zinc-300">
                                                        <svg className="w-3 h-3 text-zinc-400 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                                            <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                                        </svg>
                                                        <span className="truncate max-w-[200px]">{part.title || part.filename || 'Document'}</span>
                                                    </span>
                                                </div>
                                            );

                                        case 'dynamic-tool':
                                            return (
                                                <div
                                                    key={`${message.id}-${i}`}
                                                    className="my-2 px-3 py-1.5 rounded-lg bg-zinc-900/90 border border-zinc-700/60 text-xs font-mono flex items-center gap-2 text-zinc-300"
                                                >
                                                    <svg className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                                        <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                                                    </svg>
                                                    <span>
                                                        {part.toolName === 'web_search' ? 'Web search' : part.toolName}
                                                        {part.state === 'input-streaming' || part.state === 'input-available' ? ' (searching...)' : ' completed'}
                                                    </span>
                                                </div>
                                            );

                                        default:
                                            if (typeof part.type === 'string' && part.type.startsWith('tool-')) {
                                                const toolName = part.type.replace(/^tool-/, '');
                                                return (
                                                    <div
                                                        key={`${message.id}-${i}`}
                                                        className="my-2 px-3 py-1.5 rounded-lg bg-zinc-900/90 border border-zinc-700/60 text-xs font-mono flex items-center gap-2 text-zinc-300"
                                                    >
                                                        <svg className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                                            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                                                        </svg>
                                                        <span>
                                                            {toolName === 'web_search' ? 'Web search' : toolName}
                                                        </span>
                                                    </div>
                                                );
                                            }
                                            return null;
                                    }
                                })}
                            </div>
                        </div>
                    ))}

                    {isStreaming && (
                        <div className="flex justify-start">
                            <div className="bg-zinc-800/80 border border-zinc-700/50 rounded-2xl px-4 py-3 text-xs text-zinc-300 font-mono flex items-center gap-2.5 shadow-lg">
                                <ModernSpinner size={16} color="#34d399" />
                                <span className="text-zinc-400">
                                    {status === 'submitted' ? 'Connecting to model...' : 'Streaming response...'}
                                </span>
                            </div>
                        </div>
                    )}

                    {uploading && (
                        <div className="flex justify-end">
                            <div className="bg-amber-500/10 border border-amber-500/20 rounded-2xl px-4 py-3 text-xs text-amber-400/80 font-mono flex items-center gap-2">
                                <ModernSpinner size={16} color="#fbbf24" />
                                Re-interpreting image with vision model...
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* Input & Upload area */}
            <div
                className={`sticky bottom-0 bg-gradient-to-t from-zinc-950 via-zinc-950 to-transparent pt-4 pb-4 px-4 transition-colors ${
                    dragOver ? 'bg-emerald-500/5' : ''
                }`}
                onDrop={handleDrop}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
            >
                {/* Drag drop banner */}
                {dragOver && (
                    <div className="max-w-2xl mx-auto mb-3 border-2 border-dashed border-emerald-500/40 rounded-xl p-6 text-center bg-zinc-900/80">
                        <p className="text-xs text-emerald-400 font-mono">Drop an image to host on ImageKit and analyze</p>
                    </div>
                )}

                {/* Collapsible ImageKit Uploader Card */}
                {showUploaderCard && (
                    <div className="max-w-2xl mx-auto mb-3">
                        <ImageKitUploaderCard
                            displayImageUrl={uploadedImageUrl}
                            onSuccess={handleImageKitCardSuccess}
                            onError={handleImageKitCardError}
                            onClose={() => setShowUploaderCard(false)}
                            title="ImageKit Uploader"
                            description="Directly host images using ImageKit credentials with CDN delivery"
                        />
                    </div>
                )}

                <form
                    onSubmit={handleSubmit}
                    className="max-w-2xl mx-auto"
                >
                    <div className="flex items-end gap-2 bg-zinc-900 border border-zinc-700/60 rounded-xl px-4 py-2 focus-within:border-zinc-500 transition-colors">
                        {/* Toggle ImageKit Uploader Card */}
                        <button
                            type="button"
                            onClick={() => setShowUploaderCard(prev => !prev)}
                            disabled={uploading}
                            className={`flex-shrink-0 w-8 h-8 rounded-lg mb-0.5 ${
                                showUploaderCard
                                    ? 'bg-emerald-600/30 text-emerald-300 border border-emerald-500/40'
                                    : 'bg-zinc-800 hover:bg-zinc-700 text-zinc-400 hover:text-zinc-200'
                            } disabled:opacity-40 flex items-center justify-center transition-colors`}
                            title={showUploaderCard ? 'Hide ImageKit Uploader' : 'Open ImageKit Uploader'}
                        >
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                            </svg>
                        </button>

                        {/* Direct File Input (Hidden fallback trigger) */}
                        <input
                            ref={fileInputRef}
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={handleFileChange}
                        />

                        {/* Multi-line auto-expanding textarea */}
                        <textarea
                            ref={textareaRef}
                            rows={1}
                            className="flex-1 bg-transparent text-zinc-100 placeholder-zinc-500 outline-none text-sm resize-none overflow-y-auto leading-relaxed py-1.5 max-h-48 min-h-[38px]"
                            value={input}
                            placeholder={uploadedImageUrl ? "Ask about the image or say 'reinterpret'..." : "Say something or host an image..."}
                            onChange={e => setInput(e.currentTarget.value)}
                            onKeyDown={e => {
                                if (e.key === 'Enter' && !e.shiftKey) {
                                    e.preventDefault();
                                    if (!input.trim()) return;
                                    void handleSubmit(e);
                                }
                            }}
                        />
                        <button
                            type="submit"
                            disabled={!input.trim() || isStreaming}
                            className="flex-shrink-0 w-8 h-8 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:bg-zinc-800 disabled:text-zinc-600 text-white flex items-center justify-center transition-colors mb-0.5"
                            title={isStreaming ? "Streaming response..." : "Send message (Enter)"}
                        >
                            {isStreaming ? (
                                <ModernSpinner size={14} color="#a1a1aa" />
                            ) : (
                                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 19V5m0 0l-4 4m4-4l4 4" />
                                </svg>
                            )}
                        </button>
                    </div>

                    {(isVisionMode || uploadedImageUrl) && (
                        <div className="mt-2 flex items-center gap-2 px-1 flex-wrap">
                            {uploadedImageUrl && (
                                <button
                                    type="button"
                                    onClick={() => setPreviewImageUrl(uploadedImageUrl)}
                                    className="w-7 h-7 rounded-md overflow-hidden border border-zinc-700 flex-shrink-0 hover:border-zinc-500 transition-colors cursor-pointer"
                                    title="Click to preview image"
                                >
                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                    <img
                                        src={uploadedImageUrl}
                                        alt="Uploaded"
                                        className="w-full h-full object-cover"
                                    />
                                </button>
                            )}
                            {isVisionMode ? (
                                <span className="text-[10px] text-amber-400/60 font-mono">Analyzing…</span>
                            ) : (
                                <span className="text-[10px] text-zinc-500 font-mono">Image in context</span>
                            )}
                            <ModelSelector
                                value={visionModel}
                                onChange={setVisionModel}
                                showVisionModels={true}
                            />
                            {uploadedImageUrl && !isVisionMode && (
                                <button
                                    type="button"
                                    onClick={() => reInterpretImage()}
                                    disabled={uploading}
                                    className="text-[10px] font-mono text-amber-400/70 hover:text-amber-300 border border-amber-500/30 hover:border-amber-400/50 rounded-md px-2 py-0.5 transition-colors disabled:opacity-40"
                                >
                                    Re-interpret
                                </button>
                            )}
                        </div>
                    )}
                </form>
            </div>

            {/* Zoomable Image Preview Modal */}
            {previewImageUrl && (
                <ZoomableImagePreview
                    imageUrl={previewImageUrl}
                    alt="Chat preview image"
                    isOpen={!!previewImageUrl}
                    onClose={() => setPreviewImageUrl(null)}
                />
            )}
        </div>
    );
}
