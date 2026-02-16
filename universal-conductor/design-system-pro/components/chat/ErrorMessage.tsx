
import React from 'react';
import { AlertCircle, RefreshCw, ChevronDown } from 'lucide-react';
import { ChatMessageData } from './types';
import Button from '../ui/Button';
// Fix: Import cn utility from the utils library
import { cn } from '../../lib/utils';

interface ErrorMessageProps {
  message: ChatMessageData;
  onRetry: () => void;
}

const ErrorMessage: React.FC<ErrorMessageProps> = ({ message, onRetry }) => {
  const [expanded, setExpanded] = React.useState(false);

  return (
    <div className="w-full flex flex-col gap-2 animate-in shake duration-500">
       <div className="bg-error/5 border border-error/20 rounded-2xl overflow-hidden shadow-sm">
        <div className="p-4 flex items-start gap-4">
          <div className="p-2 bg-error/10 rounded-xl text-error shrink-0">
            <AlertCircle className="w-5 h-5" />
          </div>
          <div className="flex-1 space-y-1">
            <h3 className="text-sm font-black uppercase tracking-widest text-error">System Error Occurred</h3>
            <p className="text-xs font-medium text-foreground-secondary leading-relaxed">
              We encountered an issue during the process. This might be due to a connection timeout or service limit.
            </p>
          </div>
        </div>

        {message.errorDetails && (
          <div className="px-4 pb-4">
            <button 
              onClick={() => setExpanded(!expanded)}
              className="flex items-center gap-1 text-[10px] font-black uppercase tracking-widest text-foreground-tertiary hover:text-foreground-secondary"
            >
              <ChevronDown className={cn("w-3 h-3 transition-transform", expanded && "rotate-180")} />
              {expanded ? "Hide Details" : "View Technical Log"}
            </button>
            {expanded && (
              <pre className="mt-2 p-3 bg-black/50 rounded-lg text-[9px] font-mono text-error/80 overflow-x-auto">
                {message.errorDetails}
              </pre>
            )}
          </div>
        )}

        <div className="p-2 bg-error/10 border-t border-error/10 flex justify-end">
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={onRetry}
            className="text-error hover:bg-error/10 font-black uppercase tracking-widest text-[10px]"
          >
            <RefreshCw className="w-3 h-3 mr-2" /> Attempt Recovery
          </Button>
        </div>
       </div>
    </div>
  );
};

export default ErrorMessage;