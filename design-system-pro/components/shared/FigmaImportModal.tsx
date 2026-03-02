
import React, { useState, useEffect } from 'react';
import { Figma, Search, Check, Globe, Layout, Layers, ArrowRight, ExternalLink, AlertCircle, Settings } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import Modal from '../ui/Modal';
import Button from '../ui/Button';
import Input from '../ui/Input';
import { cn } from '../../lib/utils';
import { useToast } from '../../context/ToastContext';
import { supabase } from '../../lib/supabase';

interface FigmaFrame {
  id: string;
  name: string;
  page: string;
  thumbnail?: string;
}

interface FigmaImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onFinalize: (selectedFrameIds: string[], fileKey: string) => void;
  initialSelection?: string[];
  initialFileKey?: string | null;
}

const FigmaImportModal: React.FC<FigmaImportModalProps> = ({
  isOpen,
  onClose,
  onFinalize,
  initialSelection = [],
  initialFileKey = null
}) => {
  const { addToast } = useToast();
  const navigate = useNavigate();
  const [step, setStep] = useState<'auth-check' | 'url' | 'selection'>('auth-check');
  const [url, setUrl] = useState('');
  const [fileKey, setFileKey] = useState('');
  const [isConnecting, setIsConnecting] = useState(false);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [figmaConnected, setFigmaConnected] = useState(false);
  const [frames, setFrames] = useState<FigmaFrame[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>(initialSelection);
  const [searchQuery, setSearchQuery] = useState('');

  // Check Figma connection status when modal opens
  useEffect(() => {
    if (isOpen) {
      // If reopening with existing selection, restore state and fetch frames
      if (initialSelection.length > 0 && initialFileKey) {
        setFileKey(initialFileKey);
        setUrl(`https://www.figma.com/file/${initialFileKey}`);
        setSelectedIds(initialSelection);
        setStep('selection');
        // Fetch frames for the saved fileKey
        fetchFramesForFile(initialFileKey);
      } else {
        checkFigmaConnection();
      }
    } else {
      // Reset modal state when closed (only if starting fresh)
      if (initialSelection.length === 0) {
        setStep('auth-check');
        setUrl('');
        setFileKey('');
        setFrames([]);
      }
      setSearchQuery('');
      setIsCheckingAuth(true);
    }
  }, [isOpen]); // Only run when modal opens/closes, not when selections change

  const checkFigmaConnection = async () => {
    setIsCheckingAuth(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        setFigmaConnected(false);
        setStep('auth-check');
        setIsCheckingAuth(false);
        return;
      }

      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/auth/figma/status`, {
        headers: {
          Authorization: `Bearer ${session.access_token}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        setFigmaConnected(data.connected);
        setStep(data.connected ? 'url' : 'auth-check');
      } else {
        setFigmaConnected(false);
        setStep('auth-check');
      }
    } catch (error) {
      console.error('Failed to check Figma status:', error);
      setFigmaConnected(false);
      setStep('auth-check');
    } finally {
      setIsCheckingAuth(false);
    }
  };

  const handleFigmaConnect = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      addToast('error', 'Authentication Required', 'Please log in first.');
      return;
    }

    try {
      // Get OAuth URL from backend
      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/auth/figma/init-oauth`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${session.access_token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          returnUrl: window.location.pathname // Return to current page (e.g., / for home)
        })
      });

      if (!response.ok) {
        throw new Error('Failed to initialize OAuth');
      }

      const { authUrl } = await response.json();

      // Open Figma OAuth in new tab
      const authWindow = window.open(authUrl, '_blank');

      // Poll for OAuth completion
      const checkWindow = setInterval(() => {
        if (authWindow?.closed) {
          clearInterval(checkWindow);
          // Recheck connection status
          setTimeout(async () => {
            await checkFigmaConnection();
            if (figmaConnected) {
              addToast('success', 'Figma Connected', 'Your Figma account has been linked successfully.');
            }
          }, 500);
        }
      }, 500);
    } catch (error) {
      console.error('OAuth initialization failed:', error);
      addToast('error', 'Connection Failed', 'Unable to start Figma OAuth flow.');
    }
  };

  const extractFileKey = (figmaUrl: string): string | null => {
    // Extract file key from Figma URL
    // Format: https://www.figma.com/file/{file_key}/...
    // or: https://www.figma.com/design/{file_key}/...
    const match = figmaUrl.match(/figma\.com\/(file|design)\/([a-zA-Z0-9]+)/);
    return match ? match[2] : null;
  };

  const fetchFramesForFile = async (key: string) => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        addToast('error', 'Authentication Required', 'Please log in first.');
        return;
      }

      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/figma/frames/${key}`, {
        headers: {
          Authorization: `Bearer ${session.access_token}`
        }
      });

      if (!response.ok) {
        throw new Error('Failed to fetch Figma file');
      }

      const data = await response.json();
      setFrames(data.frames || []);
    } catch (error: any) {
      addToast('error', 'Failed to Load File', error.message || 'Unable to fetch frames from Figma.');
      // If fetch fails, reset to URL step so user can try again
      setStep('url');
    }
  };

  const handleConnect = async () => {
    if (!url.includes('figma.com')) {
      addToast('error', 'Invalid URL', 'Please provide a valid Figma file URL.');
      return;
    }

    const key = extractFileKey(url);
    if (!key) {
      addToast('error', 'Invalid URL', 'Could not extract file key from URL.');
      return;
    }

    setFileKey(key);
    setIsConnecting(true);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        addToast('error', 'Authentication Required', 'Please log in first.');
        setIsConnecting(false);
        return;
      }

      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/figma/frames/${key}`, {
        headers: {
          Authorization: `Bearer ${session.access_token}`
        }
      });

      if (!response.ok) {
        throw new Error('Failed to fetch Figma file');
      }

      const data = await response.json();
      setFrames(data.frames || []);
      setStep('selection');
      addToast('success', 'File Loaded', `Found ${data.frames?.length || 0} frames to import.`);
    } catch (error: any) {
      addToast('error', 'Failed to Load File', error.message || 'Unable to fetch frames from Figma.');
    } finally {
      setIsConnecting(false);
    }
  };

  const toggleFrame = (id: string) => {
    setSelectedIds(prev => 
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  const handleFinalize = () => {
    onFinalize(selectedIds, fileKey);
    onClose();
  };

  const filteredFrames = frames.filter(f => 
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
        {/* Step 0: Auth Check / Not Connected */}
        {step === 'auth-check' && (
          <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2">
            {isCheckingAuth ? (
              <div className="py-12 flex flex-col items-center justify-center">
                <div className="w-12 h-12 border-4 border-primary/30 border-t-primary rounded-full animate-spin mb-4" />
                <p className="text-sm text-foreground-secondary font-medium">Checking Figma connection...</p>
              </div>
            ) : (
              <>
                <div className="p-6 bg-warning/5 border border-warning/20 rounded-xl flex items-start gap-4">
                  <div className="p-3 bg-warning/10 rounded-lg text-warning shrink-0">
                    <AlertCircle className="w-6 h-6" />
                  </div>
                  <div className="flex-1">
                    <h4 className="font-bold text-sm mb-2">Figma Account Not Connected</h4>
                    <p className="text-xs text-foreground-secondary font-medium leading-relaxed mb-4">
                      To import designs from Figma, you need to connect your Figma account first. This gives us permission to read your files.
                    </p>
                    <div className="flex flex-col sm:flex-row gap-3">
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={handleFigmaConnect}
                        className="font-bold"
                      >
                        <Figma className="w-4 h-4 mr-2" />
                        Connect Figma Now
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          onClose();
                          navigate('/settings');
                        }}
                        className="font-bold"
                      >
                        <Settings className="w-4 h-4 mr-2" />
                        Go to Settings
                      </Button>
                    </div>
                  </div>
                </div>

                <div className="space-y-3 text-xs text-foreground-tertiary font-medium">
                  <p className="flex items-start gap-2">
                    <span className="text-primary mt-0.5">•</span>
                    <span>Quick and secure OAuth connection</span>
                  </p>
                  <p className="flex items-start gap-2">
                    <span className="text-primary mt-0.5">•</span>
                    <span>Read-only access to your Figma files</span>
                  </p>
                  <p className="flex items-start gap-2">
                    <span className="text-primary mt-0.5">•</span>
                    <span>You can disconnect anytime from Settings</span>
                  </p>
                </div>
              </>
            )}
          </div>
        )}

        {/* Step 1: URL Entry */}
        {step === 'url' && (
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
        )}

        {/* Step 2: Frame Selection */}
        {step === 'selection' && (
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
              {filteredFrames.length === 0 ? (
                <div className="col-span-3 py-12 text-center text-foreground-tertiary">
                  <Layout className="w-12 h-12 mx-auto mb-3 opacity-50" />
                  <p className="text-sm font-medium">No frames found</p>
                </div>
              ) : (
                filteredFrames.map((frame) => (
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
                    {frame.thumbnail ? (
                      <>
                        <img src={frame.thumbnail} alt={frame.name} className="w-full h-full object-cover grayscale-[0.5] group-hover:grayscale-0 transition-all" />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                      </>
                    ) : (
                      <div className="w-full h-full bg-background-elevated flex items-center justify-center">
                        <Layout className="w-8 h-8 text-foreground-tertiary" />
                      </div>
                    )}

                    <div className="absolute top-2 right-2">
                      <div className={cn(
                        "w-5 h-5 rounded-full border flex items-center justify-center transition-all",
                        selectedIds.includes(frame.id)
                          ? "bg-primary border-primary scale-110"
                          : frame.thumbnail
                            ? "bg-black/20 border-white/50 group-hover:bg-black/40"
                            : "bg-background border-border group-hover:bg-background-elevated"
                      )}>
                        {selectedIds.includes(frame.id) && <Check className="w-3 h-3 text-white" />}
                      </div>
                    </div>

                    <div className={cn(
                      "absolute bottom-3 left-3 right-3",
                      frame.thumbnail && "text-white"
                    )}>
                      <p className={cn(
                        "text-[10px] font-black uppercase tracking-tighter mb-0.5",
                        frame.thumbnail ? "text-white/60" : "text-foreground-tertiary"
                      )}>
                        {frame.page}
                      </p>
                      <p className={cn(
                        "text-xs font-bold truncate",
                        frame.thumbnail ? "text-white" : "text-foreground-primary"
                      )}>
                        {frame.name}
                      </p>
                    </div>
                  </button>
                ))
              )}
            </div>

            <div className="flex items-center justify-between pt-4 border-t border-border">
              <div className="flex gap-2">
                <Button variant="ghost" size="sm" onClick={() => setStep('url')} className="text-xs font-bold uppercase tracking-widest">
                  Change File
                </Button>
                {selectedIds.length > 0 && (
                  <Button variant="ghost" size="sm" onClick={() => setSelectedIds([])} className="text-xs font-bold uppercase tracking-widest text-destructive hover:text-destructive">
                    Clear All
                  </Button>
                )}
              </div>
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
