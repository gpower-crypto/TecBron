
import React, { useState } from 'react';
import { Check, ArrowRight } from 'lucide-react';
import { cn } from '../../lib/utils';
import { ChatMessageData } from './types';
import Button from '../ui/Button';

interface QuestionMessageProps {
  message: ChatMessageData;
  onAnswer: (value: string | string[]) => void;
}

const QuestionMessage: React.FC<QuestionMessageProps> = ({ message, onAnswer }) => {
  const [localSelection, setLocalSelection] = useState<string | string[]>(
    message.questionType === 'multi-select' ? [] : ''
  );
  const [textInput, setTextInput] = useState('');

  const isSubmitted = message.isSubmitted;

  const handleToggle = (id: string) => {
    if (isSubmitted) return;
    if (message.questionType === 'single-select') {
      setLocalSelection(id);
    } else if (message.questionType === 'multi-select') {
      const current = localSelection as string[];
      if (current.includes(id)) {
        setLocalSelection(current.filter(i => i !== id));
      } else {
        setLocalSelection([...current, id]);
      }
    }
  };

  const handleSubmit = () => {
    if (message.questionType === 'text-input') {
      onAnswer(textInput);
    } else {
      onAnswer(localSelection);
    }
  };

  return (
    <div className="flex flex-col gap-4 mr-auto max-w-[95%]">
      <div className="flex flex-col gap-2 mr-auto max-w-[90%]">
        <div className="p-4 rounded-2xl text-sm bg-background-elevated text-foreground-secondary border border-border rounded-tl-none shadow-sm">
          {message.content}
        </div>
      </div>

      <div className={cn(
        "space-y-4 ml-2 pl-4 border-l-2 border-primary/20",
        isSubmitted && "opacity-75"
      )}>
        {/* Render interactive components based on type */}
        {message.questionType === 'single-select' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {message.options?.map(opt => (
              <button
                key={opt.id}
                disabled={isSubmitted}
                onClick={() => handleToggle(opt.id)}
                className={cn(
                  "flex items-center gap-3 p-3 rounded-xl border text-left transition-all",
                  (isSubmitted ? message.selectedValue === opt.id : localSelection === opt.id)
                    ? "bg-primary/10 border-primary ring-1 ring-primary shadow-sm"
                    : "bg-background-card border-border hover:border-foreground-tertiary"
                )}
              >
                {opt.icon && <opt.icon className={cn("w-5 h-5", (isSubmitted ? message.selectedValue === opt.id : localSelection === opt.id) ? "text-primary" : "text-foreground-tertiary")} />}
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-bold truncate">{opt.label}</p>
                  {opt.description && <p className="text-[10px] text-foreground-tertiary truncate">{opt.description}</p>}
                </div>
                {(isSubmitted ? message.selectedValue === opt.id : localSelection === opt.id) && <Check className="w-4 h-4 text-primary shrink-0" />}
              </button>
            ))}
          </div>
        )}

        {message.questionType === 'multi-select' && (
          <div className="space-y-2">
            {message.options?.map(opt => (
              <button
                key={opt.id}
                disabled={isSubmitted}
                onClick={() => handleToggle(opt.id)}
                className={cn(
                  "flex items-center gap-3 w-full p-3 rounded-xl border text-left transition-all",
                  (isSubmitted ? (message.selectedValue as string[]).includes(opt.id) : (localSelection as string[]).includes(opt.id))
                    ? "bg-primary/10 border-primary"
                    : "bg-background-card border-border hover:border-foreground-tertiary"
                )}
              >
                <div className={cn(
                  "w-4 h-4 rounded border flex items-center justify-center transition-colors",
                  (isSubmitted ? (message.selectedValue as string[]).includes(opt.id) : (localSelection as string[]).includes(opt.id))
                    ? "bg-primary border-primary"
                    : "bg-background border-border"
                )}>
                  {(isSubmitted ? (message.selectedValue as string[]).includes(opt.id) : (localSelection as string[]).includes(opt.id)) && <Check className="w-3 h-3 text-white" />}
                </div>
                <span className="text-xs font-bold">{opt.label}</span>
              </button>
            ))}
          </div>
        )}

        {message.questionType === 'choice-chips' && (
          <div className="flex flex-wrap gap-2">
            {message.options?.map(opt => (
              <button
                key={opt.id}
                disabled={isSubmitted}
                onClick={() => handleToggle(opt.id)}
                className={cn(
                  "px-4 py-2 rounded-full border text-[10px] font-black uppercase tracking-widest transition-all",
                  (isSubmitted ? (message.selectedValue as string[]).includes(opt.id) : (localSelection as string[]).includes(opt.id))
                    ? "bg-primary border-primary text-white"
                    : "bg-background-card border-border text-foreground-tertiary hover:border-primary/50"
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
        )}

        {message.questionType === 'text-input' && !isSubmitted && (
          <div className="flex gap-2">
            <input 
              type="text" 
              className="flex-1 bg-background-card border border-border rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
              placeholder="Type your response..."
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
            />
            <Button size="sm" onClick={handleSubmit}>Submit</Button>
          </div>
        )}

        {!isSubmitted && message.questionType !== 'text-input' && (
          <Button 
            size="sm" 
            className="px-6 h-9 font-bold" 
            disabled={(message.questionType === 'single-select' && !localSelection) || (message.questionType === 'multi-select' && (localSelection as string[]).length === 0)}
            onClick={handleSubmit}
          >
            Continue <ArrowRight className="w-3.5 h-3.5 ml-2" />
          </Button>
        )}
      </div>

      {isSubmitted && (
        <div className="ml-auto items-end flex flex-col gap-1 max-w-[80%] animate-in fade-in slide-in-from-right-2">
          <div className="p-3 bg-primary/10 border border-primary/20 text-primary text-sm rounded-2xl rounded-tr-none font-bold">
            {Array.isArray(message.selectedValue) ? message.selectedValue.map(v => message.options?.find(o => o.id === v)?.label).join(', ') : message.selectedValue}
          </div>
        </div>
      )}
    </div>
  );
};

export default QuestionMessage;
