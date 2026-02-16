
import React, { useState, useEffect } from 'react';
import { Copy, Check, Terminal } from 'lucide-react';
import { cn } from '../../lib/utils';
import { ChatMessageData } from './types';

interface TextMessageProps {
  message: ChatMessageData;
}

const TextMessage: React.FC<TextMessageProps> = ({ message }) => {
  const isUser = message.role === 'user';
  const [copied, setCopied] = useState(false);
  const [displayText, setDisplayText] = useState(message.isStreaming ? '' : message.content);

  useEffect(() => {
    if (message.isStreaming && displayText.length < message.content.length) {
      // PLUGIN POINT: Replace mock animation with real SSE stream from backend
      const timeout = setTimeout(() => {
        setDisplayText(message.content.slice(0, displayText.length + 1));
      }, 15);
      return () => clearTimeout(timeout);
    }
  }, [displayText, message.content, message.isStreaming]);

  const handleCopy = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const renderContent = (text: string) => {
    // Basic Markdown Support (Bold and Code Blocks)
    const parts = text.split(/(```[\s\S]*?```|\*\*.*?\*\*)/g);
    
    return parts.map((part, i) => {
      if (part.startsWith('```')) {
        const code = part.replace(/```/g, '').trim();
        return (
          <div key={i} className="my-4 rounded-lg bg-black border border-border overflow-hidden">
            <div className="flex items-center justify-between px-4 py-2 bg-background-elevated border-b border-border">
              <div className="flex items-center gap-2">
                <Terminal className="w-3.5 h-3.5 text-primary" />
                <span className="text-[10px] font-mono text-foreground-tertiary uppercase font-bold tracking-widest">code_snippet.tsx</span>
              </div>
              <button 
                onClick={() => handleCopy(code)}
                className="p-1 hover:bg-white/5 rounded transition-colors"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-success" /> : <Copy className="w-3.5 h-3.5 text-foreground-tertiary" />}
              </button>
            </div>
            <pre className="p-4 text-xs font-mono text-foreground-primary overflow-x-auto selection:bg-primary/30">
              <code>{code}</code>
            </pre>
          </div>
        );
      }
      if (part.startsWith('**') && part.endsWith('**')) {
        return <strong key={i} className="font-bold text-foreground-primary">{part.slice(2, -2)}</strong>;
      }
      return part;
    });
  };

  return (
    <div className={cn(
      "flex flex-col gap-1 max-w-[90%]",
      isUser ? "ml-auto items-end" : "mr-auto items-start"
    )}>
      <div className={cn(
        "p-4 rounded-2xl text-sm leading-relaxed shadow-sm",
        isUser 
          ? "bg-primary text-white rounded-tr-none" 
          : "bg-background-elevated text-foreground-secondary border border-border rounded-tl-none"
      )}>
        {message.isStreaming && displayText === '' ? (
          <div className="flex gap-1 py-1 px-2">
             <div className="w-1.5 h-1.5 bg-foreground-tertiary rounded-full animate-bounce [animation-delay:-0.3s]" />
             <div className="w-1.5 h-1.5 bg-foreground-tertiary rounded-full animate-bounce [animation-delay:-0.15s]" />
             <div className="w-1.5 h-1.5 bg-foreground-tertiary rounded-full animate-bounce" />
          </div>
        ) : (
          renderContent(displayText)
        )}
      </div>
      <span className="text-[10px] text-foreground-tertiary font-medium">
        {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
      </span>
    </div>
  );
};

export default TextMessage;
