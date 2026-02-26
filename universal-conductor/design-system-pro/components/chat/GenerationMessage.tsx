
import React, { useState } from 'react';
import { Loader2, Check, Pencil, Clock, ChevronDown, ChevronRight, FileCode, Square } from 'lucide-react';
import { cn } from '../../lib/utils';
import { ChatMessageData } from './types';

interface GenerationMessageProps {
  message: ChatMessageData;
}

const GenerationMessage: React.FC<GenerationMessageProps> = ({ message }) => {
  const [isExpanded, setIsExpanded] = useState(false);

  // Deduplicate by path — keep only the last write per file (agent may re-write same file)
  const rawFileActions = message.fileActions ?? [];
  const fileActions = rawFileActions.reduceRight<typeof rawFileActions>((acc, fa) => {
    if (!acc.some(f => f.path === fa.path)) acc.unshift(fa);
    return acc;
  }, []);
  const doneFiles    = fileActions.filter(f => f.status === 'done');
  const isComplete   = message.isComplete ?? false;

  // Current activity label — the most recent loading step, else last step
  const steps       = message.steps ?? [];
  const activeStep  = [...steps].reverse().find(s => s.status === 'loading') ?? steps[steps.length - 1];
  const activityMsg = activeStep?.label ?? 'Building…';

  const duration = message.durationMs
    ? message.durationMs < 60_000
      ? `${(message.durationMs / 1000).toFixed(0)}s`
      : `${(message.durationMs / 60_000).toFixed(1)}m`
    : null;

  // ── ACTIVE: generation in progress ───────────────────────────────────────────
  if (!isComplete) {
    return (
      <div className="w-full space-y-3 animate-in fade-in slide-in-from-bottom-4">

        {/* Rotating activity line — key changes every time the message changes,
            triggering a fresh animate-in so it visually "replaces" the previous one */}
        <div
          key={activityMsg}
          className="flex items-center gap-2.5 animate-in fade-in slide-in-from-bottom-1 duration-300"
        >
          <Loader2 className="w-3.5 h-3.5 animate-spin text-primary shrink-0" />
          <span className="text-xs text-foreground-secondary">{activityMsg}</span>
        </div>

        {/* Files section — appears as soon as first file arrives */}
        {fileActions.length > 0 && (
          <div className="bg-background-card border border-border rounded-xl overflow-hidden">
            {/* Header */}
            <div className="flex items-center gap-2 px-3 py-2.5 border-b border-border/60">
              <Pencil className="w-3 h-3 text-primary shrink-0" />
              <span className="text-[11px] font-semibold text-foreground-primary">Editing files</span>
              <Loader2 className="w-3 h-3 animate-spin text-primary ml-auto shrink-0" />
            </div>

            {/* File list */}
            <div className="px-3 py-2 space-y-1.5">
              {fileActions.map(fa => (
                <div
                  key={fa.path}
                  className="flex items-center gap-2 text-[11px]"
                >
                  <FileCode className="w-3 h-3 shrink-0 text-foreground-tertiary" />
                  <span className="font-mono flex-1 truncate text-foreground-secondary" title={fa.path}>
                    {fa.path}
                  </span>
                  {fa.status === 'writing'
                    ? <Loader2 className="w-3 h-3 animate-spin text-primary shrink-0" />
                    : <Check className="w-3 h-3 text-success shrink-0" />
                  }
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  // ── COMPLETE: collapsed summary with expand toggle ────────────────────────────
  return (
    <div className="w-full animate-in fade-in duration-500">
      <div className="bg-background-card border border-border rounded-xl overflow-hidden">

        {/* Collapsed header — always visible */}
        <button
          onClick={() => setIsExpanded(v => !v)}
          className="w-full flex items-center gap-2 px-3 py-2.5 hover:bg-background-elevated/40 transition-colors text-left"
        >
          {isExpanded
            ? <ChevronDown className="w-3.5 h-3.5 shrink-0 text-foreground-tertiary" />
            : <ChevronRight className="w-3.5 h-3.5 shrink-0 text-foreground-tertiary" />
          }
          <span className="text-[10px] font-black uppercase tracking-widest text-foreground-tertiary flex-1">
            {message.status === 'incomplete' ? 'Generation Stopped' : 'Action history'}
          </span>
          <span className="text-[10px] text-foreground-tertiary font-mono">
            {doneFiles.length} file{doneFiles.length !== 1 ? 's' : ''}{duration ? ` · ${duration}` : ''}
          </span>
          {message.status === 'incomplete' ? (
            <Square className="w-3.5 h-3.5 text-amber-500 ml-2 shrink-0 fill-amber-500/20" />
          ) : (
            <Check className="w-3.5 h-3.5 text-success ml-2 shrink-0" />
          )}
        </button>

        {/* Expanded body */}
        {isExpanded && (
          <div className="border-t border-border/60">
            {/* Files section */}
            {fileActions.length > 0 && (
              <div className="px-3 py-2.5">
                <div className="flex items-center gap-2 mb-2">
                  <Pencil className="w-3 h-3 text-blue-400 shrink-0" />
                  <span className="text-[11px] font-semibold text-foreground-secondary flex-1">
                    Edited {doneFiles.length} file{doneFiles.length !== 1 ? 's' : ''}
                  </span>
                  <Check className="w-3.5 h-3.5 text-success shrink-0" />
                </div>
                <div className="space-y-1.5 ml-5">
                  {fileActions.map(fa => (
                    <div key={fa.path} className="flex items-center gap-2 text-[11px]">
                      <FileCode className="w-3 h-3 shrink-0 text-foreground-tertiary" />
                      <span className="font-mono flex-1 truncate text-foreground-secondary" title={fa.path}>
                        {fa.path}
                      </span>
                      <Check className="w-3 h-3 text-success shrink-0" />
                    </div>
                  ))}
                </div>
              </div>
            )}


            {/* Duration */}
            {duration && (
              <div className={cn(
                'flex items-center gap-2 px-3 py-2 text-[10px] font-black uppercase tracking-widest text-foreground-tertiary',
                fileActions.length > 0 && 'border-t border-border/50'
              )}>
                <Clock className="w-3 h-3" />
                <span>Completed in {duration}</span>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default GenerationMessage;
