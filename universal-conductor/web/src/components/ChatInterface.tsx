import React, { useState, useEffect, useRef } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { GlassCard } from './ui/GlassCard';
import type { Message, ChatOption, BuildPlan } from '../types';
import { Send, Zap, Activity, Check, X, Box, Layers, Code2, Clock } from 'lucide-react';
import { sendMessageToArchitect } from '../services/geminiService';

interface ChatInterfaceProps {
    initialMessages: Message[];
    className?: string;
    onPlanAction: (action: 'approve' | 'reject') => void;
}

export const ChatInterface: React.FC<ChatInterfaceProps> = ({ initialMessages, className, onPlanAction }) => {
    const [messages, setMessages] = useState<Message[]>(initialMessages);
    const [input, setInput] = useState('');
    const [isTyping, setIsTyping] = useState(false);
    const messagesEndRef = useRef<HTMLDivElement>(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages, isTyping]);

    const handleSendMessage = async (content: string) => {
        if (!content.trim()) return;

        // Add User Message
        const userMsg: Message = {
            id: Date.now().toString(),
            role: 'user',
            content,
            type: 'text',
            timestamp: Date.now(),
        };

        setMessages(prev => [...prev, userMsg]);
        setInput('');
        setIsTyping(true);

        // Call Gemini Service
        // TODO: Pass fileKey from context if available
        const aiResponseText = await sendMessageToArchitect(messages, content, 'mock-file-key');

        // Parse response - could be: 1) Structured Question JSON, 2) Plan JSON, or 3) Plain text
        let responseType: Message['type'] = 'text';
        let planData: BuildPlan | undefined = undefined;
        let cleanContent = aiResponseText;
        let options: ChatOption[] | undefined = undefined;

        // Try to parse as structured question first (from Architect)
        try {
            const questionMatch = aiResponseText.match(/\{[\s\S]*?"question"[\s\S]*?"options"[\s\S]*?\}/);
            if (questionMatch) {
                const questionData = JSON.parse(questionMatch[0]);
                cleanContent = questionData.question;
                options = questionData.options;
            }
        } catch (e) {
            // Not a structured question, continue to check for plan
        }

        // If not a question, check for plan JSON block
        if (!options) {
            const jsonMatch = aiResponseText.match(/```json\n([\s\S]*?)\n```/);
            if (jsonMatch) {
                try {
                    const parsedData = JSON.parse(jsonMatch[1]);
                    // Check if it's a plan (has "title" field) or requirements (has "projectType")
                    if (parsedData.title || parsedData.flows) {
                        planData = parsedData;
                        responseType = 'plan';
                        cleanContent = aiResponseText.replace(/```json\n[\s\S]*?\n```/, '').trim();
                        if (!cleanContent) cleanContent = "I've generated a comprehensive build plan based on our analysis.";
                    }
                } catch (e) {
                    console.error("Failed to parse JSON", e);
                }
            }
        }

        const aiMsg: Message = {
            id: (Date.now() + 1).toString(),
            role: 'agent',
            content: cleanContent,
            type: responseType,
            planData,
            options, // Attach parsed options
            timestamp: Date.now(),
        };

        setIsTyping(false);
        setMessages(prev => [...prev, aiMsg]);
    };

    const handleOptionClick = (option: ChatOption) => {
        handleSendMessage(option.label);
    };

    // Render Helpers
    const renderBuildPlan = (plan: BuildPlan) => (
        <div className="mt-4 animate-fade-in-up not-prose">
            <div className="bg-[#0B0E14] border border-white/10 rounded-xl overflow-hidden shadow-2xl">
                <div className="h-1 bg-gradient-to-r from-indigo-500 via-purple-500 to-indigo-500 w-full animate-stream bg-[length:200%_100%]" />
                <div className="p-5">
                    <div className="flex justify-between items-start mb-4">
                        <div>
                            <h3 className="text-lg font-bold text-white font-display">{plan.title}</h3>
                            <p className="text-sm text-slate-400">{plan.description}</p>
                        </div>
                        <span className={`px-2 py-1 rounded text-xs font-mono border ${plan.complexity === 'High' ? 'border-orange-500/30 text-orange-400 bg-orange-500/10' : 'border-emerald-500/30 text-emerald-400 bg-emerald-500/10'
                            }`}>
                            {plan.complexity} Complexity
                        </span>
                    </div>

                    {/* Flows */}
                    <div className="grid grid-cols-2 gap-3 mb-6">
                        {plan.flows.map(flow => (
                            <div key={flow.id} className="p-3 bg-white/5 rounded-lg border border-white/5 hover:border-indigo-500/30 transition-colors group cursor-pointer">
                                <div className="flex items-center gap-2 mb-1 text-indigo-400">
                                    <Box size={14} />
                                    <span className="text-sm font-semibold text-slate-200">{flow.name}</span>
                                </div>
                                <p className="text-xs text-slate-500 leading-relaxed">{flow.description}</p>
                            </div>
                        ))}
                    </div>

                    <div className="flex items-center justify-between border-t border-white/10 pt-4 mb-6">
                        <div className="flex gap-2">
                            {plan.techStack.map(tech => (
                                <span key={tech} className="px-2 py-1 bg-slate-800 rounded text-xs text-slate-300 font-mono">
                                    {tech}
                                </span>
                            ))}
                        </div>
                        <div className="flex items-center gap-1 text-xs text-slate-400 font-mono">
                            <Clock size={12} />
                            {plan.estimatedDuration}
                        </div>
                    </div>

                    {/* Plan Actions */}
                    <div className="flex gap-3">
                        <button
                            onClick={() => onPlanAction('reject')}
                            className="flex-1 py-3 bg-white/5 hover:bg-red-500/10 text-slate-300 hover:text-red-400 border border-white/10 hover:border-red-500/30 rounded-lg text-sm font-medium transition-colors flex items-center justify-center gap-2"
                        >
                            <X size={16} />
                            REJECT & RE-PLAN
                        </button>
                        <button
                            onClick={() => onPlanAction('approve')}
                            className="flex-1 py-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-sm font-medium shadow-lg shadow-indigo-900/50 transition-all flex items-center justify-center gap-2"
                        >
                            <Check size={16} />
                            APPROVE & BUILD
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );

    return (
        <div className={`flex flex-col h-full ${className}`}>

            {/* Chat Messages */}
            <div className="flex-1 overflow-y-auto p-6 space-y-8 scroll-smooth">
                {messages.map((msg) => (
                    <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                        <div className={`max-w-[85%] md:max-w-[70%] ${msg.role === 'user' ? 'order-1' : 'order-2'}`}>

                            {/* Message Bubble */}
                            <div
                                className={`
                  p-4 md:p-6 rounded-2xl relative
                  ${msg.role === 'user'
                                        ? 'bg-indigo-600/10 border border-indigo-500/20 text-indigo-50 rounded-br-none'
                                        : 'bg-white/5 border border-white/5 text-slate-200 rounded-bl-none glass-panel'}
                `}
                            >
                                {/* Markdown Content */}
                                <div className="prose prose-invert prose-sm max-w-none leading-relaxed prose-headings:font-display prose-headings:font-bold prose-p:text-slate-300 prose-strong:text-white prose-code:text-indigo-300 prose-code:bg-indigo-500/10 prose-code:px-1 prose-code:rounded prose-pre:bg-black/50 prose-pre:border prose-pre:border-white/10">
                                    <ReactMarkdown remarkPlugins={[remarkGfm]}>
                                        {msg.content}
                                    </ReactMarkdown>
                                </div>

                                {/* Render Plan if present */}
                                {msg.type === 'plan' && msg.planData && renderBuildPlan(msg.planData)}
                            </div>

                            {/* Quick Options */}
                            {msg.options && (
                                <div className="flex flex-wrap gap-2 mt-3 animate-fade-in-up">
                                    {msg.options.map(opt => (
                                        <button
                                            key={opt.id}
                                            onClick={() => handleOptionClick(opt)}
                                            className="px-4 py-2 bg-white/5 hover:bg-indigo-500/20 border border-white/10 hover:border-indigo-500/50 rounded-full text-xs text-slate-300 hover:text-white transition-all active:scale-95"
                                        >
                                            {opt.label}
                                        </button>
                                    ))}
                                </div>
                            )}

                            {/* Metadata */}
                            <div className={`flex items-center gap-2 mt-2 text-[10px] text-slate-600 font-mono ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                                <span>{new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                            </div>
                        </div>
                    </div>
                ))}

                {isTyping && (
                    <div className="flex justify-start">
                        <div className="bg-white/5 border border-white/5 rounded-2xl rounded-bl-none p-4 flex gap-1 items-center h-12 w-20">
                            <div className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-bounce [animation-delay:-0.3s]"></div>
                            <div className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-bounce [animation-delay:-0.15s]"></div>
                            <div className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-bounce"></div>
                        </div>
                    </div>
                )}
                <div ref={messagesEndRef} />
            </div>

            {/* Input Area */}
            <div className="p-4 md:p-6 pt-2 bg-gradient-to-t from-[#0B0E14] to-transparent">
                <GlassCard className="!p-1.5 !rounded-full flex items-center gap-2 bg-black/60 !backdrop-blur-xl border-indigo-500/20 focus-within:border-indigo-500/50 transition-colors">
                    <div className="pl-4 pr-2">
                        <Zap size={18} className="text-indigo-500" />
                    </div>
                    <input
                        type="text"
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleSendMessage(input)}
                        placeholder="Instruct the Architect..."
                        className="flex-1 bg-transparent border-none focus:ring-0 text-white placeholder-slate-600 h-10 text-sm font-medium"
                    />
                    <button
                        onClick={() => handleSendMessage(input)}
                        disabled={!input.trim() || isTyping}
                        className="p-2.5 bg-white/10 hover:bg-indigo-600 rounded-full text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        <Send size={16} />
                    </button>
                </GlassCard>
            </div>
        </div>
    );
};
