
import React from 'react';
import { Loader2, Check, Circle, Sparkles, Clock } from 'lucide-react';
import { cn } from '../../lib/utils';
import { ChatMessageData } from './types';

interface GenerationMessageProps {
  message: ChatMessageData;
}

const GenerationMessage: React.FC<GenerationMessageProps> = ({ message }) => {
  // PLUGIN POINT: Progress updates come from SSE stream.
  return (
    <div className="w-full flex flex-col gap-4 animate-in fade-in slide-in-from-bottom-4">
      <div className="flex items-center gap-2 mb-2">
        <div className="p-2 bg-primary/10 rounded-lg text-primary">
          <Sparkles className="w-4 h-4" />
        </div>
        <span className="text-[10px] font-black uppercase tracking-widest text-foreground-tertiary">Agent Generation Environment</span>
      </div>

      <div className="bg-background-card border border-border rounded-2xl shadow-xl overflow-hidden p-6 space-y-6">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-lg flex items-center gap-2">
            {message.isComplete ? "Generation Complete" : "Generating Software..."}
            {message.isComplete && <Check className="w-5 h-5 text-success" />}
          </h3>
          {!message.isComplete && (
            <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-primary">
              <Loader2 className="w-3.5 h-3.5 animate-spin" /> Live Building
            </div>
          )}
        </div>

        {/* Progress Bar */}
        <div className="space-y-2">
          <div className="flex justify-between text-[10px] font-black uppercase tracking-widest text-foreground-tertiary">
            <span>Progress</span>
            <span>{message.progress}%</span>
          </div>
          <div className="h-1.5 w-full bg-background rounded-full overflow-hidden">
            <div 
              className={cn(
                "h-full transition-all duration-1000 ease-out",
                message.isComplete ? "bg-success" : "bg-primary"
              )} 
              style={{ width: `${message.progress}%` }}
            />
          </div>
        </div>

        {/* Steps List */}
        <div className="space-y-3">
          {message.steps?.map((step) => (
            <div key={step.id} className="flex items-center justify-between text-xs py-1">
              <div className="flex items-center gap-3">
                {step.status === 'completed' ? (
                  <div className="p-0.5 bg-success/10 rounded-full"><Check className="w-3 h-3 text-success" /></div>
                ) : step.status === 'loading' ? (
                  <Loader2 className="w-3.5 h-3.5 text-primary animate-spin" />
                ) : (
                  <Circle className="w-3.5 h-3.5 text-foreground-tertiary" />
                )}
                <span className={cn(
                  "font-medium",
                  step.status === 'completed' ? "text-foreground-secondary" :
                  step.status === 'loading' ? "text-foreground-primary font-bold" : "text-foreground-tertiary"
                )}>
                  {step.label}
                </span>
              </div>
            </div>
          ))}
        </div>

        {message.isComplete && (
          <div className="pt-4 border-t border-border flex items-center justify-between">
            <div className="flex items-center gap-4 text-[10px] font-black uppercase tracking-widest text-foreground-tertiary">
              <span className="flex items-center gap-1.5"><Check className="w-3.5 h-3.5 text-success" /> 24 Files Created</span>
              <span className="flex items-center gap-1.5"><Clock className="w-3.5 h-3.5" /> 1.2m Elapsed</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default GenerationMessage;
