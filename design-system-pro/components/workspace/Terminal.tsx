
import React, { useEffect, useRef } from 'react';
import { Terminal as TerminalIcon, X, ChevronRight } from 'lucide-react';
import { cn } from '../../lib/utils';

interface LogEntry {
  id: string;
  timestamp: Date;
  level: 'info' | 'warn' | 'error' | 'success';
  message: string;
}

interface TerminalProps {
  isOpen: boolean;
  onClose: () => void;
  logs: LogEntry[];
  className?: string;
}

const Terminal: React.FC<TerminalProps> = ({ isOpen, onClose, logs, className }) => {
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen) {
      endRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [logs, isOpen]);

  if (!isOpen) return null;

  return (
    <div className={cn(
      "h-48 border-t border-border bg-background-card flex flex-col font-mono animate-in slide-in-from-bottom-2",
      className
    )}>
      <div className="flex items-center justify-between px-4 py-2 border-b border-border/50 bg-background/50">
        <div className="flex items-center gap-2">
          <TerminalIcon className="w-3.5 h-3.5 text-primary" />
          <span className="text-[10px] font-black uppercase tracking-widest text-foreground-tertiary">Agent Logs</span>
        </div>
        <button onClick={onClose} className="p-1 hover:bg-background-elevated rounded transition-colors text-foreground-tertiary">
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
      <div className="flex-1 overflow-y-auto p-3 space-y-1.5 scrollbar-thin">
        {logs.length === 0 ? (
          <div className="text-foreground-tertiary text-xs italic opacity-50 flex items-center gap-2">
             <ChevronRight className="w-3 h-3" /> Waiting for agent activity...
          </div>
        ) : (
          logs.map((log) => (
            <div key={log.id} className="text-[11px] flex gap-3 group">
              <span className="text-foreground-tertiary select-none opacity-50 shrink-0">
                {log.timestamp.toLocaleTimeString([], { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' })}
              </span>
              <span className={cn(
                "font-medium",
                log.level === 'info' ? 'text-primary' :
                log.level === 'warn' ? 'text-warning' :
                log.level === 'error' ? 'text-error' : 'text-success'
              )}>
                [{log.level.toUpperCase()}]
              </span>
              <span className="text-foreground-secondary group-hover:text-foreground-primary transition-colors">
                {log.message}
              </span>
            </div>
          ))
        )}
        <div ref={endRef} />
      </div>
    </div>
  );
};

export default Terminal;
