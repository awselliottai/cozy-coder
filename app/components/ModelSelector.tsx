'use client';

import { useState, useRef, useEffect } from 'react';

export interface ModelOption {
    slug: string;
    label: string;
    description: string;
    params: string;
}

interface ModelGroup {
    provider: string;
    models: ModelOption[];
}

export const VISION_MODEL_SLUGS = [
    'google/gemini-3-pro-image',
    'google/gemini-3.1-flash-lite-preview',
    'google/gemini-3-flash-preview',
    'qwen/qwen3-vl-235b-a22b-instruct',
    'qwen/qwen2.5-vl-72b-instruct',
    'meta-llama/llama-3.2-11b-vision-instruct',
    'mistralai/pixtral-12b',
] as const;

export const VISION_MODELS: ModelGroup[] = [
    {
        provider: 'Google',
        models: [
            { slug: 'google/gemini-3-pro-image', label: 'Gemini 3 Pro Image', description: 'Google\'s flagship multimodal model with image understanding', params: 'Unknown' },
            { slug: 'google/gemini-3.1-flash-lite-preview', label: 'Gemini 3.1 Flash Lite', description: 'Fast, lightweight vision model for quick image analysis', params: 'Unknown' },
            { slug: 'google/gemini-3-flash-preview', label: 'Gemini 3 Flash', description: 'Balanced speed and quality for vision tasks', params: 'Unknown' },
        ],
    },
    {
        provider: 'Mistral AI',
        models: [
            { slug: 'mistralai/pixtral-12b', label: 'Pixtral 12B', description: 'Mistral\'s compact vision-language model', params: '12B' },
        ],
    },
    {
        provider: 'Qwen',
        models: [
            { slug: 'qwen/qwen3-vl-235b-a22b-instruct', label: 'Qwen3 VL 235B', description: 'Massive MoE vision-language model', params: '235B (22B active)' },
            { slug: 'qwen/qwen2.5-vl-72b-instruct', label: 'Qwen2.5 VL 72B', description: 'Strong vision-language understanding', params: '72B' },
        ],
    },
    {
        provider: 'Meta',
        models: [
            { slug: 'meta-llama/llama-3.2-11b-vision-instruct', label: 'Llama 3.2 11B Vision', description: 'Meta\'s lightweight vision-instruct model', params: '11B' },
        ],
    },
];

export const TEXT_MODEL_GROUPS: ModelGroup[] = [
    {
        provider: 'DeepSeek',
        models: [
            { slug: 'deepseek/deepseek-v4-flash', label: 'V4 Flash', description: 'Fast, efficient reasoning model optimized for speed', params: 'Unknown' },
            { slug: 'deepseek/deepseek-v4-pro', label: 'V4 Pro', description: 'Advanced reasoning with deep chain-of-thought', params: 'Unknown' },
        ],
    },
    {
        provider: 'Google',
        models: [
            { slug: 'google/gemma-3-27b-it', label: 'Gemma 3 27B', description: 'Google\'s open-weight instruct model', params: '27B' },
            { slug: 'google/gemini-3.7-flash', label: 'Gemini 3.7 Flash', description: 'Multimodal model for fast agentic workflows, coding, and complex multi-step reasoning.', params: '29.2B' },
        ],
    },
    {
        provider: 'Inclusion AI',
        models: [
            { slug: 'inclusionai/ling-2.6-flash', label: 'Ling 2.6 Flash', description: 'Fast multilingual instruction-following model', params: 'Unknown' },
        ],
    },
    {
        provider: 'Meta',
        models: [
            { slug: 'meta-llama/llama-4-maverick', label: 'Llama 4 Maverick', description: 'Meta\'s latest multimodal MoE model', params: '400B (17B active)' },
            { slug: 'meta-llama/llama-3.3-70b-instruct', label: 'Llama 3.3 70B', description: 'Strong general-purpose instruct model', params: '70B' },
            { slug: 'meta-llama/llama-3.1-8b-instruct', label: 'Llama 3.1 8B', description: 'Lightweight and fast for simple tasks', params: '8B' },
        ],
    },
    {
        provider: 'Microsoft',
        models: [
            { slug: 'microsoft/wizardlm-2-8x22b', label: 'WizardLM 2 8x22B', description: 'Fine-tuned MoE model for complex instructions', params: '141B (39B active)' },
        ],
    },
    {
        provider: 'MiniMax',
        models: [
            { slug: 'minimax/minimax-m3', label: 'M3', description: 'MiniMax\'s multimodal model with long context', params: 'Unknown' },
        ],
    },
    {
        provider: 'Mistral AI',
        models: [
            { slug: 'mistralai/mistral-small-3.2-24b-instruct', label: 'Small 3.2 24B', description: 'Compact and efficient instruct model', params: '24B' },
            { slug: 'mistralai/mixtral-8x22b-instruct', label: 'Mixtral 8x22B', description: 'Sparse MoE model with strong multilingual performance', params: '141B (39B active)' },
        ],
    },
    {
        provider: 'OpenAI',
        models: [
            { slug: 'openai/gpt-oss-120b', label: 'GPT OSS 120B', description: 'Open-source GPT-class model from OpenAI', params: '120B' },
        ],
    },
    {
        provider: 'Qwen',
        models: [
            { slug: 'qwen/qwen3-235b-a22b-2507', label: 'Qwen3 235B', description: 'Massive MoE model with top-tier reasoning', params: '235B (22B active)' },
            { slug: 'qwen/qwen3.6-35b-a3b', label: 'Qwen3.6 35B', description: 'Efficient MoE with strong code and math skills', params: '35B (3B active)' },
            { slug: 'qwen/qwen3.5-9b', label: 'Qwen3.5 9B', description: 'Lightweight model for fast responses', params: '9B' },
        ],
    },
    {
        provider: 'SAO10K',
        models: [
            { slug: 'sao10k/l3.1-euryale-70b', label: 'L3.1 Euryale 70B', description: 'Creative roleplay-focused model', params: '70B' },
            { slug: 'sao10k/l3.3-euryale-70b', label: 'L3.3 Euryale 70B', description: 'Improved creative model with better coherence', params: '70B' },
        ],
    },
    {
        provider: 'Tencent',
        models: [
            { slug: 'tencent/hy3-preview', label: 'HY3 Preview', description: 'Tencent\'s hybrid reasoning preview model', params: 'Unknown' },
        ],
    },
    {
        provider: 'The Drummer',
        models: [
            { slug: 'thedrummer/cydonia-24b-v4.1', label: 'Cydonia 24B v4.1', description: 'Balanced general-purpose model', params: '24B' },
        ],
    },
    {
        provider: 'Xiaomi',
        models: [
            { slug: 'xiaomi/mimo-v2.5', label: 'MiMo v2.5', description: 'Xiaomi\'s reasoning-focused model', params: 'Unknown' },
            { slug: 'xiaomi/mimo-v2.5-pro', label: 'MiMo v2.5 Pro', description: 'Enhanced reasoning with broader knowledge', params: 'Unknown' },
        ],
    },
    {
        provider: 'Z AI',
        models: [
            { slug: 'z-ai/glm-4.7', label: 'GLM 4.7', description: 'Z AI\'s general-purpose chat model', params: 'Unknown' },
            { slug: 'z-ai/glm-5.1', label: 'GLM 5.1', description: 'Latest generation with improved reasoning', params: 'Unknown' },
        ],
    },
];

// Backwards compat alias
export const MODEL_GROUPS = TEXT_MODEL_GROUPS;

function getModelLabel(slug: string): string {
    const allGroups = [...TEXT_MODEL_GROUPS, ...VISION_MODELS];
    for (const group of allGroups) {
        const model = group.models.find(m => m.slug === slug);
        if (model) return `${group.provider} ${model.label}`;
    }
    return slug;
}

function getModelBySlug(slug: string): ModelOption | undefined {
    const allGroups = [...TEXT_MODEL_GROUPS, ...VISION_MODELS];
    for (const group of allGroups) {
        const model = group.models.find(m => m.slug === slug);
        if (model) return model;
    }
    return undefined;
}

function getProviderAbbrev(slug: string): string {
    const provider = slug.split('/')[0];
    const abbrevs: Record<string, string> = {
        'deepseek': 'DS',
        'google': 'GG',
        'inclusionai': 'IN',
        'meta-llama': 'ML',
        'microsoft': 'MS',
        'minimax': 'MM',
        'mistralai': 'MI',
        'openai': 'OA',
        'qwen': 'QW',
        'sao10k': 'SA',
        'tencent': 'TC',
        'thedrummer': 'TD',
        'xiaomi': 'XM',
        'z-ai': 'ZA',
    };
    return abbrevs[provider] ?? provider.slice(0, 2).toUpperCase();
}

export default function ModelSelector({
    value,
    onChange,
    showVisionModels = false,
}: {
    value: string;
    onChange: (slug: string) => void;
    showVisionModels?: boolean;
}) {
    const [open, setOpen] = useState(false);
    const [search, setSearch] = useState('');
    const [hovered, setHovered] = useState<string | null>(null);
    const ref = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);

    const activeGroups = showVisionModels ? VISION_MODELS : TEXT_MODEL_GROUPS;

    useEffect(() => {
        function handleClickOutside(e: MouseEvent) {
            if (ref.current && !ref.current.contains(e.target as Node)) {
                setOpen(false);
                setSearch('');
                setHovered(null);
            }
        }
        if (open) document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [open]);

    useEffect(() => {
        if (open) inputRef.current?.focus();
    }, [open]);

    const filtered = activeGroups.map(group => ({
        ...group,
        models: group.models.filter(
            m =>
                m.label.toLowerCase().includes(search.toLowerCase()) ||
                m.slug.toLowerCase().includes(search.toLowerCase()) ||
                group.provider.toLowerCase().includes(search.toLowerCase()) ||
                m.description.toLowerCase().includes(search.toLowerCase()),
        ),
    })).filter(group => group.models.length > 0);

    const hoveredModel = hovered ? getModelBySlug(hovered) : undefined;

    return (
        <div className="relative" ref={ref}>
            <button
                type="button"
                onClick={() => setOpen(o => !o)}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[11px] font-mono transition-colors select-none ${showVisionModels
                        ? 'bg-amber-500/10 border-amber-500/30 text-amber-400 hover:text-amber-300 hover:border-amber-400/50'
                        : 'bg-zinc-800/80 border-zinc-700/50 text-zinc-400 hover:text-zinc-200 hover:border-zinc-600'
                    }`}
            >
                {showVisionModels && (
                    <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" />
                        <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                )}
                <span className="w-5 h-5 rounded bg-zinc-700/80 flex items-center justify-center text-[9px] font-bold text-zinc-300">
                    {getProviderAbbrev(value)}
                </span>
                <span className="hidden sm:inline max-w-[120px] truncate">{getModelLabel(value)}</span>
                <svg
                    className={`w-3 h-3 text-zinc-500 transition-transform ${open ? 'rotate-180' : ''}`}
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2}
                >
                    <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                </svg>
            </button>

            {open && (
                <div className="absolute right-0 top-full mt-1.5 w-80 max-h-96 overflow-hidden rounded-xl bg-zinc-900 border border-zinc-700/60 shadow-2xl z-50 flex flex-col">
                    {showVisionModels && (
                        <div className="px-3 py-2 bg-amber-500/10 border-b border-amber-500/20">
                            <p className="text-[10px] text-amber-400/80 font-mono">Vision models active — select one to analyze your image</p>
                        </div>
                    )}
                    <div className="p-2 border-b border-zinc-800">
                        <input
                            ref={inputRef}
                            type="text"
                            value={search}
                            onChange={e => setSearch(e.target.value)}
                            placeholder="Search models..."
                            className="w-full bg-zinc-800/60 text-zinc-200 placeholder-zinc-500 text-xs rounded-lg px-3 py-2 outline-none border border-zinc-700/40 focus:border-zinc-500 transition-colors"
                        />
                    </div>
                    <div className="overflow-y-auto flex-1 p-1">
                        {filtered.length === 0 && (
                            <p className="text-xs text-zinc-500 px-3 py-4 text-center">No models found</p>
                        )}
                        {filtered.map(group => (
                            <div key={group.provider}>
                                <div className="px-2.5 py-1.5 text-[10px] font-mono text-zinc-500 uppercase tracking-wider select-none">
                                    {group.provider}
                                </div>
                                {group.models.map(model => (
                                    <button
                                        key={model.slug}
                                        type="button"
                                        onClick={() => {
                                            onChange(model.slug);
                                            setOpen(false);
                                            setSearch('');
                                            setHovered(null);
                                        }}
                                        onMouseEnter={() => setHovered(model.slug)}
                                        onMouseLeave={() => setHovered(null)}
                                        className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs transition-colors flex items-start gap-2 ${model.slug === value
                                                ? 'bg-emerald-600/20 text-emerald-300'
                                                : 'text-zinc-300 hover:bg-zinc-800'
                                            }`}
                                    >
                                        <span className="w-5 h-5 rounded bg-zinc-700/60 flex items-center justify-center text-[9px] font-bold text-zinc-400 flex-shrink-0 mt-0.5">
                                            {getProviderAbbrev(model.slug)}
                                        </span>
                                        <div className="min-w-0 flex-1">
                                            <div className="flex items-center gap-1.5">
                                                <span className="truncate font-medium">{model.label}</span>
                                                {model.slug === value && (
                                                    <svg className="w-3 h-3 text-emerald-400 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                                                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                                                    </svg>
                                                )}
                                            </div>
                                            {hovered === model.slug && (
                                                <p className="text-[10px] text-zinc-500 leading-snug mt-0.5 pr-1">
                                                    {model.description}
                                                    {model.params !== 'Unknown' && (
                                                        <span className="ml-1 text-zinc-600 font-mono">· {model.params}</span>
                                                    )}
                                                </p>
                                            )}
                                        </div>
                                    </button>
                                ))}
                            </div>
                        ))}
                    </div>
                    {hoveredModel && (
                        <div className="border-t border-zinc-800 px-3 py-2 bg-zinc-900/95">
                            <p className="text-[10px] text-zinc-400 leading-relaxed">
                                <span className="text-zinc-300 font-medium">{hoveredModel.label}</span>
                                {' — '}
                                {hoveredModel.description}
                                {hoveredModel.params !== 'Unknown' && (
                                    <span className="ml-1 font-mono text-zinc-500">({hoveredModel.params})</span>
                                )}
                            </p>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
