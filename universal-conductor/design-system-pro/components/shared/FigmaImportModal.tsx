
import React, { useState } from 'react';
import { Figma, Search, Check, Globe, Layout, Layers, ArrowRight, ExternalLink } from 'lucide-react';
import Modal from '../ui/Modal';
import Button from '../ui/Button';
import Input from '../ui/Input';
import { cn } from '../../lib/utils';
import { useToast } from '../../context/ToastContext';

interface FigmaFrame {
  id: string;
  name: string;
  page: string;
  thumbnail: string;
}

const MOCK_FRAMES: FigmaFrame[] = [
  { id: 'f1', name: 'Sign In Screen', page: 'Authentication', thumbnail: 'https://images.unsplash.com/photo-1614332287897-cdc485fa562d?w=300&h=200&fit=crop' },
  { id: 'f2', name: 'User Dashboard', page: 'Core UI', thumbnail: 'https://images.unsplash.com/photo-1551288049-bbbda5366a71?w=300&h=200&fit=crop' },
  { id: 'f3', name: 'Product Grid', page: 'E-commerce', thumbnail: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=300&h=200&fit=crop' },
  { id: 'f4', name: 'Settings Menu', page: 'Core UI', thumbnail: 'https://images.unsplash.com/photo-1581291518633-83b4ebd1d83e?w=300&h=200&fit=crop' },
  { id: 'f5', name: 'Checkout Flow', page: 'E-commerce', thumbnail: 'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?w=300&h=200&fit=crop' },
  { id: 'f6', name: 'Analytics Page', page: 'Marketing', thumbnail: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=300&h=200&fit=crop' },
];

interface FigmaImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onFinalize: (selectedFrameIds: string[]) => void;
  initialSelection?: string[];
}

const FigmaImportModal: React.FC<FigmaImportModalProps> = ({ 
  isOpen, 
  onClose, 
  onFinalize, 
  initialSelection = [] 
}) => {
  const { addToast } = useToast();
  const [step, setStep] = useState<'url' | 'selection'>(initialSelection.length > 0 ? 'selection' : 'url');
  const [url, setUrl] = useState('');
  const [isConnecting, setIsConnecting] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>(initialSelection);
  const [searchQuery, setSearchQuery] = useState('');

  const handleConnect = () => {
    if (!url.includes('figma.com')) {
      addToast('error', 'Invalid URL', 'Please provide a valid Figma file URL.');
      return;
    }
    setIsConnecting(true);
    // Simulate API fetch delay
    setTimeout(() => {
      setIsConnecting(false);
      setStep('selection');
      addToast('success', 'Connected to Figma', 'File successfully parsed. Select the frames you want to build.');
    }, 1500);
  };

  const toggleFrame = (id: string) => {
    setSelectedIds(prev => 
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  const handleFinalize = () => {
    onFinalize(selectedIds);
    onClose();
  };

  const filteredFrames = MOCK_FRAMES.filter(f => 
    f.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
    f.page.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <Modal 
      isOpen={isOpen} 
      onClose={onClose} 
      title="Import from Figma" 
      className="max-w-2xl"
    >
      <div className="space-y-6">
        {step === 'url' ? (
          <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2">
            <div className="p-4 bg-primary/5 border border-primary/20 rounded-xl flex items-center gap-4">
              <div className="p-3 bg-primary/10 rounded-lg text-primary">
                <Globe className="w-6 h-6" />
              </div>
              <div>
                <h4 className="font-bold text-sm">Direct Figma Connection</h4>
                <p className="text-xs text-foreground-secondary font-medium">Paste your file URL to extract tokens, styles, and layouts automatically.</p>
              </div>
            </div>

            <div className="space-y-4">
              <Input 
                label="Figma File URL"
                placeholder="https://www.figma.com/file/..."
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                className="h-12"
              />
              <p className="text-[10px] text-foreground-tertiary font-medium flex items-center gap-1">
                <ExternalLink className="w-3 h-3" /> 
                Make sure your file is shared with "Anyone with the link can view" or authorize our agent.
              </p>
            </div>

            <div className="flex justify-end pt-4">
              <Button 
                className="w-full sm:w-auto px-8 font-black uppercase tracking-widest h-11"
                onClick={handleConnect}
                isLoading={isConnecting}
              >
                Connect File <ArrowRight className="ml-2 w-4 h-4" />
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-foreground-tertiary" />
                <input 
                  type="text" 
                  placeholder="Search frames..." 
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 bg-background border border-border rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-primary transition-all"
                />
              </div>
              <div className="text-xs font-black uppercase tracking-widest text-foreground-tertiary">
                {selectedIds.length} Frames Selected
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-h-[400px] overflow-y-auto p-1 scrollbar-thin">
              {filteredFrames.map((frame) => (
                <button
                  key={frame.id}
                  onClick={() => toggleFrame(frame.id)}
                  className={cn(
                    "group relative aspect-[4/3] rounded-xl overflow-hidden border transition-all text-left",
                    selectedIds.includes(frame.id) 
                      ? "border-primary ring-2 ring-primary/50" 
                      : "border-border hover:border-foreground-tertiary"
                  )}
                >
                  <img src={frame.thumbnail} alt={frame.name} className="w-full h-full object-cover grayscale-[0.5] group-hover:grayscale-0 transition-all" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                  
                  <div className="absolute top-2 right-2">
                    <div className={cn(
                      "w-5 h-5 rounded-full border flex items-center justify-center transition-all",
                      selectedIds.includes(frame.id) 
                        ? "bg-primary border-primary scale-110" 
                        : "bg-black/20 border-white/50 group-hover:bg-black/40"
                    )}>
                      {selectedIds.includes(frame.id) && <Check className="w-3 h-3 text-white" />}
                    </div>
                  </div>

                  <div className="absolute bottom-3 left-3 right-3">
                    <p className="text-[10px] font-black uppercase text-white/60 tracking-tighter mb-0.5">{frame.page}</p>
                    <p className="text-xs font-bold text-white truncate">{frame.name}</p>
                  </div>
                </button>
              ))}
            </div>

            <div className="flex items-center justify-between pt-4 border-t border-border">
              <Button variant="ghost" size="sm" onClick={() => setStep('url')} className="text-xs font-bold uppercase tracking-widest">
                Change File
              </Button>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={onClose} className="px-6 font-bold">Cancel</Button>
                <Button size="sm" onClick={handleFinalize} className="px-6 font-bold" disabled={selectedIds.length === 0}>
                  Finalize Selection
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
};

export default FigmaImportModal;
