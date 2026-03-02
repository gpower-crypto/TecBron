
import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Figma, ChevronRight, X, Layout } from 'lucide-react';
import Button from '../ui/Button';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';
import FigmaImportModal from './FigmaImportModal';
import { cn } from '../../lib/utils';

interface HeroInputProps {
  onGenerate: (prompt: string, figmaData?: { frames: string[]; fileKey: string }) => void;
  placeholder?: string;
  className?: string;
  initialValue?: string;
}

const HeroInput: React.FC<HeroInputProps> = ({
  onGenerate,
  placeholder = "Describe what you want to build...",
  className,
  initialValue = ""
}) => {
  const [prompt, setPrompt] = useState(initialValue);
  const [isFigmaModalOpen, setIsFigmaModalOpen] = useState(false);
  const [selectedFrames, setSelectedFrames] = useState<string[]>([]);
  const [figmaFileKey, setFigmaFileKey] = useState<string>('');
  const { addToast } = useToast();
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    setPrompt(initialValue);
  }, [initialValue]);

  // Auto-grow textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(Math.max(textareaRef.current.scrollHeight, 80), 240)}px`;
    }
  }, [prompt]);

  const handleFigmaClick = () => {
    if (!isAuthenticated) {
      navigate('/login', { state: { initialPrompt: prompt } });
      addToast('info', 'Sign in required', 'Please sign in to import from Figma.');
      return;
    }
    setIsFigmaModalOpen(true);
  };

  const handleGenerate = () => {
    if (!isAuthenticated) {
      navigate('/login', { state: { initialPrompt: prompt } });
      return;
    }

    // Text prompt is ALWAYS required (even with Figma)
    if (!prompt.trim()) {
      addToast('error', 'Text Required', 'Please describe what you want to build. Figma imports require a text description.');
      return;
    }

    const figmaData = selectedFrames.length > 0 && figmaFileKey
      ? { frames: selectedFrames, fileKey: figmaFileKey }
      : undefined;
    onGenerate(prompt, figmaData);
  };

  const removeFrame = (id: string) => {
    setSelectedFrames(prev => prev.filter(f => f !== id));
  };

  const handleFigmaFinalize = (frameIds: string[], fileKey: string) => {
    setSelectedFrames(frameIds);
    setFigmaFileKey(fileKey);
  };

  return (
    <div className={className}>
      <div className="bg-background-card border border-border rounded-2xl shadow-2xl overflow-hidden focus-within:border-primary/50 transition-all duration-300">
        <textarea
          ref={textareaRef}
          className="w-full bg-transparent px-6 pt-8 pb-4 text-lg text-foreground-primary placeholder:text-foreground-tertiary focus:outline-none resize-none min-h-[100px]"
          placeholder={placeholder}
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault(); // Prevent default newline
              handleGenerate();
            }
            // Shift+Enter creates a new line (default textarea behavior)
          }}
        />

        {/* Selected Frames Display */}
        {selectedFrames.length > 0 && (
          <div className="px-6 pb-4 flex flex-wrap gap-2 animate-in fade-in zoom-in-95">
            {selectedFrames.map(id => (
              <div 
                key={id} 
                className="flex items-center gap-2 bg-primary/10 border border-primary/20 text-primary text-[10px] font-black uppercase tracking-widest px-2 py-1 rounded-md"
              >
                <Layout className="w-3 h-3" />
                Frame_{id}
                <button 
                  onClick={() => removeFrame(id)}
                  className="p-0.5 hover:bg-primary/20 rounded transition-colors"
                >
                  <X className="w-2.5 h-2.5" />
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="px-4 py-3 bg-background-elevated/50 border-t border-border/50 flex items-center justify-between">
          <button 
            onClick={handleFigmaClick}
            className={cn(
              "flex items-center gap-2 text-xs font-bold px-3 py-1.5 rounded-lg transition-all",
              selectedFrames.length > 0 
                ? "bg-primary/20 text-primary border border-primary/30" 
                : "text-foreground-tertiary hover:text-foreground-secondary"
            )}
          >
            <Figma className="w-4 h-4" /> 
            {selectedFrames.length > 0 ? `${selectedFrames.length} Frames Linked` : 'Import Figma'}
          </button>
          
          <Button
            size="sm"
            className="font-bold px-5"
            disabled={!prompt.trim()}
            onClick={handleGenerate}
          >
            Generate <ChevronRight className="w-4 h-4 ml-1" />
          </Button>
        </div>
      </div>

      <FigmaImportModal
        isOpen={isFigmaModalOpen}
        onClose={() => setIsFigmaModalOpen(false)}
        onFinalize={handleFigmaFinalize}
        initialSelection={selectedFrames}
        initialFileKey={figmaFileKey}
      />
    </div>
  );
};

export default HeroInput;
