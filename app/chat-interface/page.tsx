'use client';

import { useChat } from '@ai-sdk/react';
import { useState } from 'react';
import ModelSelector from './model-selector';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

export default function Chat() {
    const [input, setInput] = useState('');
    const [model, setModel] = useState('deepseek/deepseek-v4-flash');
    const { messages, sendMessage } = useChat();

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
                    <ModelSelector value={model} onChange={setModel} />
                    <a href="/" className="flex items-center gap-1.5 text-xs text-zinc-400 hover:text-zinc-200 font-mono transition-colors">
                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                    </svg>
                    home
                </a>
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
                            <p className="text-zinc-600 text-xs mt-1.5 font-mono">Type a message below</p>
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
                                                                    className="text-emerald-400 underline decoration-emerald-400/40 underline-offset-2 hover:text-emerald-300"
                                                                >
                                                                    {children}
                                                                </a>
                                                            ),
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
                                    }
                                })}
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* Input area */}
            <div className="sticky bottom-0 bg-gradient-to-t from-zinc-950 via-zinc-950 to-transparent pt-6 pb-4 px-4">
                <form
                    onSubmit={e => {
                        e.preventDefault();
                        if (!input.trim()) return;
                        sendMessage({ text: input }, { body: { model } });
                        setInput('');
                    }}
                    className="max-w-2xl mx-auto"
                >
                    <div className="flex items-center gap-2 bg-zinc-900 border border-zinc-700/60 rounded-xl px-4 py-2.5 focus-within:border-zinc-500 transition-colors">
                        <input
                            className="flex-1 bg-transparent text-zinc-100 placeholder-zinc-500 outline-none text-sm"
                            value={input}
                            placeholder="Say something..."
                            onChange={e => setInput(e.currentTarget.value)}
                        />
                        <button
                            type="submit"
                            disabled={!input.trim()}
                            className="flex-shrink-0 w-8 h-8 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:bg-zinc-800 disabled:text-zinc-600 text-white flex items-center justify-center transition-colors"
                        >
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M12 19V5m0 0l-4 4m4-4l4 4" />
                            </svg>
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
