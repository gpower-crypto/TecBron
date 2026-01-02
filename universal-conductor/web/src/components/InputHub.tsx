import React, { useState } from 'react';
import { GlassCard } from './ui/GlassCard';
import { Figma, ArrowRight, X, Check, Layers } from 'lucide-react';
import { FigmaImportModal } from './FigmaImportModal';

interface InputHubProps {
    onComplete: (prompt: string, figmaUrl?: string) => void;
    className?: string;
}

export const InputHub: React.FC<InputHubProps> = ({ onComplete, className }) => {
    const [prompt, setPrompt] = useState('');
    const [isImportModalOpen, setIsImportModalOpen] = useState(false);
    const [figmaUrl, setFigmaUrl] = useState<string | undefined>(undefined);

    const handleSubmit = () => {
        if (!prompt.trim()) return;
        onComplete(prompt, figmaUrl);
    };

    const handleSuggestion = (text: string) => {
        setPrompt(text);
    };

    const clearFigma = (e: React.MouseEvent) => {
        e.stopPropagation();
        setFigmaUrl(undefined);
    };

    // Helper to determine display text for figma attachment
    const getAttachmentDisplay = () => {
        if (!figmaUrl) return null;
        const count = figmaUrl.split('\n').length;
        if (count > 1) {
            return `${count} Sources Synced`;
        }
        return figmaUrl.replace('https://www.figma.com/file/', 'File: ').replace('https://www.figma.com/design/', 'Design: ');
    };

    return (
        <div className={`w-full max-w-2xl mx-auto transition-all duration-700 ${className}`}>

            <FigmaImportModal
                isOpen={isImportModalOpen}
                onClose={() => setIsImportModalOpen(false)}
                onAttach={(url) => setFigmaUrl(url)}
            />

            <div className="text-center mb-10 space-y-4">
                <h1 className="text-5xl md:text-6xl font-display font-bold text-white tracking-tight leading-[1.1]">
                    Build software <br />
                    <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-purple-400">with AI</span>
                </h1>
                <p className="text-slate-400 text-lg font-light max-w-xl mx-auto">
                    Describe your idea, and we'll generate a full-stack architecture plan in seconds.
                </p>
            </div>

            <GlassCard className="!p-0 overflow-hidden relative group border-indigo-500/20 focus-within:border-indigo-500/50 transition-colors">
                <div className="absolute inset-0 bg-gradient-to-b from-white/5 to-transparent pointer-events-none" />

                {/* Main Text Area */}
                <div className="relative z-10">
                    <div className="absolute top-4 left-4 flex items-center gap-3 pointer-events-none">
                        <div className="text-xs font-mono text-slate-500 flex items-center gap-2 opacity-50">
                            <span className="text-indigo-400">›_</span> PROMPT
                        </div>

                        {/* Attached File Chip */}
                        {figmaUrl && (
                            <div className="pointer-events-auto flex items-center gap-2 pl-2 pr-1 py-1 rounded-md bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 text-xs font-medium animate-fade-in-up shadow-lg shadow-indigo-500/5">
                                {figmaUrl.includes('\n') ? <Layers size={12} /> : <Figma size={12} />}
                                <span className="max-w-[150px] truncate">
                                    {getAttachmentDisplay()}
                                </span>
                                <button
                                    onClick={clearFigma}
                                    className="p-0.5 hover:bg-indigo-500/20 rounded text-indigo-400 hover:text-white transition-colors"
                                >
                                    <X size={12} />
                                </button>
                            </div>
                        )}
                    </div>

                    <textarea
                        value={prompt}
                        onChange={(e) => setPrompt(e.target.value)}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter' && !e.shiftKey) {
                                e.preventDefault();
                                handleSubmit();
                            }
                        }}
                        placeholder="Build a SaaS app with authentication, dashboard, and payments..."
                        className="w-full bg-transparent text-white placeholder-slate-600 text-lg px-6 pt-12 pb-6 min-h-[160px] resize-none focus:outline-none font-light font-mono"
                        autoFocus
                    />
                </div>

                {/* Action Bar */}
                <div className="relative z-10 bg-[#0B0E14]/50 border-t border-white/5 p-3 flex flex-col gap-3 backdrop-blur-sm">

                    <div className="flex items-center justify-between">
                        <div className="flex gap-2">
                            <button
                                onClick={() => setIsImportModalOpen(true)}
                                className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${figmaUrl
                                        ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                                        : 'hover:bg-white/5 text-slate-400 hover:text-white'
                                    }`}
                            >
                                {figmaUrl ? <Check size={16} /> : <Figma size={16} />}
                                <span>{figmaUrl ? 'Synced' : 'Import'}</span>
                            </button>
                        </div>

                        <button
                            onClick={handleSubmit}
                            disabled={!prompt.trim()}
                            className="flex items-center gap-2 px-4 py-2 bg-white/10 hover:bg-indigo-600 text-white font-medium rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-all border border-white/5 hover:border-indigo-500/50"
                        >
                            <span>Generate</span>
                            <ArrowRight size={16} />
                        </button>
                    </div>
                </div>
            </GlassCard>

            {/* Quick Suggestions */}
            <div className="mt-8 flex flex-wrap justify-center gap-3 opacity-0 animate-fade-in-up [animation-delay:0.5s] fill-mode-forwards">
                {['Landing page for a coffee shop', 'Kanban board with drag & drop', 'Crypto portfolio tracker'].map(suggestion => (
                    <button
                        key={suggestion}
                        onClick={() => handleSuggestion(suggestion)}
                        className="px-4 py-2 rounded-full border border-white/10 bg-white/5 text-sm text-slate-400 hover:text-white hover:border-white/20 transition-all hover:scale-105"
                    >
                        {suggestion}
                    </button>
                ))}
            </div>
        </div>
    );
};
