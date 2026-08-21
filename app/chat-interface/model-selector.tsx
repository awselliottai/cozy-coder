'use client';

import { useState, useRef, useEffect } from 'react';

export interface ModelOption {
    slug: string;
    label: string;
}

interface ModelGroup {
    provider: string;
    models: ModelOption[];
}

export const MODEL_GROUPS: ModelGroup[] = [
    {
        provider: 'DeepSeek',
        models: [
            { slug: 'deepseek/deepseek-v4-flash', label: 'V4 Flash' },
            { slug: 'deepseek/deepseek-v4-pro', label: 'V4 Pro' },
        ],
    },
    {
        provider: 'Google',
        models: [
            { slug: 'google/gemma-3-27b-it', label: 'Gemma 3 27B' },
        ],
    },
    {
        provider: 'Inclusion AI',
        models: [
            { slug: 'inclusionai/ling-2.6-flash', label: 'Ling 2.6 Flash' },
        ],
    },
    {
        provider: 'Meta',
        models: [
            { slug: 'meta-llama/llama-4-maverick', label: 'Llama 4 Maverick' },
            { slug: 'meta-llama/llama-3.3-70b-instruct', label: 'Llama 3.3 70B' },
            { slug: 'meta-llama/llama-3.1-8b-instruct', label: 'Llama 3.1 8B' },
        ],
    },
    {
        provider: 'Microsoft',
        models: [
            { slug: 'microsoft/wizardlm-2-8x22b', label: 'WizardLM 2 8x22B' },
        ],
    },
    {
        provider: 'MiniMax',
        models: [
            { slug: 'minimax/minimax-m3', label: 'M3' },
        ],
    },
    {
        provider: 'Mistral AI',
        models: [
            { slug: 'mistralai/mistral-small-3.2-24b-instruct', label: 'Small 3.2 24B' },
            { slug: 'mistralai/mixtral-8x22b-instruct', label: 'Mixtral 8x22B' },
        ],
    },
    {
        provider: 'OpenAI',
        models: [
            { slug: 'openai/gpt-oss-120b', label: 'GPT OSS 120B' },
        ],
    },
    {
        provider: 'Qwen',
        models: [
            { slug: 'qwen/qwen3-235b-a22b-2507', label: 'Qwen3 235B' },
            { slug: 'qwen/qwen3.6-35b-a3b', label: 'Qwen3.6 35B' },
            { slug: 'qwen/qwen3.5-9b', label: 'Qwen3.5 9B' },
        ],
    },
    {
        provider: 'SAO10K',
        models: [
            { slug: 'sao10k/l3.1-euryale-70b', label: 'L3.1 Euryale 70B' },
            { slug: 'sao10k/l3.3-euryale-70b', label: 'L3.3 Euryale 70B' },
        ],
    },
    {
        provider: 'Tencent',
        models: [
            { slug: 'tencent/hy3-preview', label: 'HY3 Preview' },
        ],
    },
    {
        provider: 'The Drummer',
        models: [
            { slug: 'thedrummer/cydonia-24b-v4.1', label: 'Cydonia 24B v4.1' },
        ],
    },
    {
        provider: 'Xiaomi',
        models: [
            { slug: 'xiaomi/mimo-v2.5', label: 'MiMo v2.5' },
            { slug: 'xiaomi/mimo-v2.5-pro', label: 'MiMo v2.5 Pro' },
        ],
    },
    {
        provider: 'Z AI',
        models: [
            { slug: 'z-ai/glm-4.7', label: 'GLM 4.7' },
            { slug: 'z-ai/glm-5.1', label: 'GLM 5.1' },
        ],
    },
];

function getModelLabel(slug: string): string {
    for (const group of MODEL_GROUPS) {
        const model = group.models.find(m => m.slug === slug);
        if (model) return `${group.provider} ${model.label}`;
    }
    return slug;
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
}: {
    value: string;
    onChange: (slug: string) => void;
}) {
    const [open, setOpen] = useState(false);
    const [search, setSearch] = useState('');
    const ref = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        function handleClickOutside(e: MouseEvent) {
            if (ref.current && !ref.current.contains(e.target as Node)) {
                setOpen(false);
                setSearch('');
            }
        }
        if (open) document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [open]);

    useEffect(() => {
        if (open) inputRef.current?.focus();
    }, [open]);

    const filtered = MODEL_GROUPS.map(group => ({
        ...group,
        models: group.models.filter(
            m =>
                m.label.toLowerCase().includes(search.toLowerCase()) ||
                m.slug.toLowerCase().includes(search.toLowerCase()) ||
                group.provider.toLowerCase().includes(search.toLowerCase()),
        ),
    })).filter(group => group.models.length > 0);

    return (
        <div className="relative" ref={ref}>
            <button
                type="button"
                onClick={() => setOpen(o => !o)}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-zinc-800/80 border border-zinc-700/50 text-[11px] font-mono text-zinc-400 hover:text-zinc-200 hover:border-zinc-600 transition-colors select-none"
            >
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
                <div className="absolute right-0 top-full mt-1.5 w-72 max-h-80 overflow-hidden rounded-xl bg-zinc-900 border border-zinc-700/60 shadow-2xl z-50 flex flex-col">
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
                                        }}
                                        className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs transition-colors flex items-center gap-2 ${
                                            model.slug === value
                                                ? 'bg-emerald-600/20 text-emerald-300'
                                                : 'text-zinc-300 hover:bg-zinc-800'
                                        }`}
                                    >
                                        <span className="w-5 h-5 rounded bg-zinc-700/60 flex items-center justify-center text-[9px] font-bold text-zinc-400 flex-shrink-0">
                                            {getProviderAbbrev(model.slug)}
                                        </span>
                                        <span className="truncate">{model.label}</span>
                                        {model.slug === value && (
                                            <svg className="w-3.5 h-3.5 ml-auto text-emerald-400 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                                                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                                            </svg>
                                        )}
                                    </button>
                                ))}
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}
