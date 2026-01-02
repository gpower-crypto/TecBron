import React, { useState } from 'react';
import { GlassCard } from './ui/GlassCard';
import { Figma, Link as LinkIcon, X, Loader2, Lock, Plus } from 'lucide-react';

interface FigmaImportModalProps {
    isOpen: boolean;
    onClose: () => void;
    onAttach: (url: string) => void;
}

type Step = 'auth' | 'input';

export const FigmaImportModal: React.FC<FigmaImportModalProps> = ({ isOpen, onClose, onAttach }) => {
    const [step, setStep] = useState<Step>('auth');
    const [isLoading, setIsLoading] = useState(false);
    const [currentInput, setCurrentInput] = useState('');
    const [links, setLinks] = useState<string[]>([]);
    const [error, setError] = useState('');

    if (!isOpen) return null;

    const handleAuth = async () => {
        setIsLoading(true);
        try {
            // 1. Get Auth URL from backend
            const res = await fetch('http://localhost:3001/api/auth/figma/login');
            const { authUrl } = await res.json();

            // 2. Open Popup
            const width = 800;
            const height = 600;
            const left = window.screen.width / 2 - width / 2;
            const top = window.screen.height / 2 - height / 2;
            const popup = window.open(authUrl, 'Figma Auth', `width=${width},height=${height},left=${left},top=${top}`);

            // 3. Poll for session status
            const pollTimer = setInterval(async () => {
                try {
                    // Check status with credentials to include cookies
                    const statusRes = await fetch('http://localhost:3001/api/auth/figma/status', {
                        credentials: 'include'
                    });
                    const status = await statusRes.json();

                    if (status.authenticated) {
                        clearInterval(pollTimer);
                        popup?.close();
                        setIsLoading(false);
                        setStep('input');
                    } else if (popup?.closed) {
                        clearInterval(pollTimer);
                        setIsLoading(false);
                    }
                } catch (e) {
                    console.error("Polling error", e);
                }
            }, 1000);

        } catch (error) {
            console.error("Auth init failed", error);
            setIsLoading(false);
        }
    };

    const handleAddLink = () => {
        if (!currentInput.includes('figma.com')) {
            setError('Please enter a valid Figma URL');
            return;
        }
        if (links.includes(currentInput)) {
            setError('Link already added');
            return;
        }

        setLinks([...links, currentInput]);
        setCurrentInput('');
        setError('');
    };

    const removeLink = (index: number) => {
        setLinks(links.filter((_, i) => i !== index));
    };

    const handleAttach = () => {
        setIsLoading(true);
        // Simulate file validation
        setTimeout(() => {
            setIsLoading(false);
            // Join multiple links with a delimiter to pass as a single string ID
            onAttach(links.join('\n'));
            onClose();
        }, 1000);
    };

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            {/* Backdrop */}
            <div
                className="absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity"
                onClick={onClose}
            />

            <div className="relative w-full max-w-md animate-fade-in-up">
                <GlassCard className="!p-0 overflow-hidden border-indigo-500/20">
                    {/* Header */}
                    <div className="px-6 py-4 border-b border-white/10 flex justify-between items-center bg-white/5">
                        <h3 className="text-white font-display font-medium flex items-center gap-2">
                            <Figma size={18} className="text-indigo-400" />
                            Import from Figma
                        </h3>
                        <button
                            onClick={onClose}
                            className="text-slate-500 hover:text-white transition-colors"
                        >
                            <X size={18} />
                        </button>
                    </div>

                    <div className="p-8">
                        {step === 'auth' && (
                            <div className="flex flex-col items-center text-center space-y-6">
                                <div className="w-16 h-16 rounded-2xl bg-[#0B0E14] border border-white/10 flex items-center justify-center shadow-inner">
                                    <Figma size={32} className="text-white" />
                                </div>

                                <div className="space-y-2">
                                    <h4 className="text-lg text-white font-medium">Connect Account</h4>
                                    <p className="text-sm text-slate-400">
                                        Authorize Universal Conductor to access your Figma files and styling tokens.
                                    </p>
                                </div>

                                <button
                                    onClick={handleAuth}
                                    disabled={isLoading}
                                    className="w-full py-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg font-medium transition-all shadow-lg shadow-indigo-500/20 flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed"
                                >
                                    {isLoading ? (
                                        <>
                                            <Loader2 size={18} className="animate-spin" />
                                            Connecting...
                                        </>
                                    ) : (
                                        <>
                                            <Lock size={16} />
                                            Authenticate with Figma
                                        </>
                                    )}
                                </button>
                            </div>
                        )}

                        {step === 'input' && (
                            <div className="space-y-6">
                                <div className="space-y-2">
                                    <label className="text-sm text-slate-300 font-medium ml-1">Figma Links</label>

                                    {/* Input Group */}
                                    <div className="flex gap-2">
                                        <div className="relative flex-1">
                                            <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500">
                                                <LinkIcon size={16} />
                                            </div>
                                            <input
                                                type="text"
                                                value={currentInput}
                                                onChange={(e) => setCurrentInput(e.target.value)}
                                                onKeyDown={(e) => e.key === 'Enter' && handleAddLink()}
                                                placeholder="https://www.figma.com/file/..."
                                                className="w-full bg-[#0B0E14] border border-white/10 rounded-xl py-3 pl-11 pr-4 text-white placeholder-slate-600 focus:border-indigo-500/50 focus:ring-0 transition-colors text-sm"
                                                autoFocus
                                            />
                                        </div>
                                        <button
                                            onClick={handleAddLink}
                                            disabled={!currentInput}
                                            className="px-4 bg-white/5 hover:bg-indigo-500/20 border border-white/10 hover:border-indigo-500/50 rounded-xl text-slate-300 hover:text-white transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                                        >
                                            <Plus size={20} />
                                        </button>
                                    </div>
                                    {error && <p className="text-xs text-red-400 ml-1">{error}</p>}
                                </div>

                                {/* List of Added Links */}
                                {links.length > 0 && (
                                    <div className="max-h-32 overflow-y-auto space-y-2 pr-1 custom-scrollbar">
                                        {links.map((link, idx) => (
                                            <div key={idx} className="flex items-center justify-between p-2.5 rounded-lg bg-white/5 border border-white/5 group hover:border-white/10 transition-colors">
                                                <div className="flex items-center gap-2 overflow-hidden">
                                                    <Figma size={14} className="text-indigo-400 shrink-0" />
                                                    <span className="text-xs text-slate-300 truncate font-mono opacity-80">
                                                        {link.replace('https://www.figma.com/', '')}
                                                    </span>
                                                </div>
                                                <button
                                                    onClick={() => removeLink(idx)}
                                                    className="text-slate-500 hover:text-red-400 transition-colors p-1"
                                                >
                                                    <X size={14} />
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                )}

                                {links.length === 0 && (
                                    <div className="p-4 rounded-lg border border-dashed border-white/10 flex flex-col items-center justify-center text-center gap-2 py-6">
                                        <div className="p-2 rounded-full bg-white/5 text-slate-500">
                                            <LinkIcon size={16} />
                                        </div>
                                        <p className="text-xs text-slate-500">Add File or Frame URLs to begin</p>
                                    </div>
                                )}

                                <button
                                    onClick={handleAttach}
                                    disabled={isLoading || links.length === 0}
                                    className="w-full py-3 bg-white/10 hover:bg-white/20 text-white rounded-lg font-medium transition-all border border-white/5 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed mt-2"
                                >
                                    {isLoading ? (
                                        <>
                                            <Loader2 size={18} className="animate-spin" />
                                            Analyzing Structure...
                                        </>
                                    ) : (
                                        <>
                                            Connect {links.length > 0 ? `${links.length} Source${links.length > 1 ? 's' : ''}` : 'Source'}
                                        </>
                                    )}
                                </button>
                            </div>
                        )}
                    </div>
                </GlassCard>
            </div>
        </div>
    );
};
