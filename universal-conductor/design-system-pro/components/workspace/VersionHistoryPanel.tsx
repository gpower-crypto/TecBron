import React, { useState, useEffect, useCallback } from 'react';
import { Clock, RotateCcw, Loader2, X, GitBranch } from 'lucide-react';
import { cn } from '../../lib/utils';
import { supabase } from '../../lib/supabase';
import { SandpackFileMap } from '../../hooks/useGenerateStream';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

interface GenerationSummary {
  id: string;
  version: number;
  prompt: string | null;
  pipeline: 'quick' | 'full';
  status: string;
  file_count: number;
  duration_ms: number;
  created_at: string;
}

interface VersionHistoryPanelProps {
  projectId: string;
  isOpen: boolean;
  onClose: () => void;
  onRestore: (sandpackFiles: SandpackFileMap, filesCreated: string[], version: number) => void;
}

function relativeTime(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins  = Math.floor(diff / 60_000);
  const hours = Math.floor(diff / 3_600_000);
  const days  = Math.floor(diff / 86_400_000);
  if (mins < 1)   return 'just now';
  if (mins < 60)  return `${mins}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days < 30)  return `${days}d ago`;
  return new Date(dateStr).toLocaleDateString();
}

const VersionHistoryPanel: React.FC<VersionHistoryPanelProps> = ({
  projectId,
  isOpen,
  onClose,
  onRestore
}) => {
  const [generations, setGenerations] = useState<GenerationSummary[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [restoringId, setRestoringId] = useState<string | null>(null);

  const fetchGenerations = useCallback(async () => {
    if (!projectId || !/^[0-9a-f-]{36}$/.test(projectId)) return;
    setIsLoading(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const token = session?.access_token;
      const res = await fetch(`${API_URL}/api/projects/${projectId}/generations`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });
      if (!res.ok) throw new Error('Failed to fetch generations');
      const { generations: list } = await res.json();
      setGenerations(list ?? []);
    } catch (err) {
      console.error('Version history fetch failed:', err);
    } finally {
      setIsLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    if (isOpen) fetchGenerations();
  }, [isOpen, fetchGenerations]);

  const handleRestore = async (gen: GenerationSummary) => {
    setRestoringId(gen.id);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const token = session?.access_token;
      const res = await fetch(`${API_URL}/api/projects/${projectId}/generations/${gen.id}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });
      if (!res.ok) throw new Error('Failed to fetch generation');
      const { generation } = await res.json();
      if (generation?.sandpack_files) {
        onRestore(generation.sandpack_files, generation.files_created ?? [], gen.version);
        onClose();
      }
    } catch (err) {
      console.error('Restore failed:', err);
    } finally {
      setRestoringId(null);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="absolute bottom-0 left-0 right-0 z-20 bg-background border-t border-border shadow-2xl flex flex-col"
         style={{ height: '340px' }}>
      {/* Header */}
      <div className="h-10 flex items-center justify-between px-4 border-b border-border shrink-0">
        <div className="flex items-center gap-2 text-foreground-primary">
          <Clock className="w-3.5 h-3.5 text-primary" />
          <span className="text-[10px] font-black uppercase tracking-widest">Version History</span>
          {generations.length > 0 && (
            <span className="text-[9px] font-bold bg-primary/10 text-primary px-1.5 py-0.5 rounded-full">
              {generations.length}
            </span>
          )}
        </div>
        <button onClick={onClose} className="p-1 hover:bg-background-elevated rounded text-foreground-tertiary">
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto scrollbar-thin">
        {isLoading ? (
          <div className="flex items-center justify-center h-full gap-2 text-foreground-tertiary text-xs">
            <Loader2 className="w-4 h-4 animate-spin" /> Loading history…
          </div>
        ) : generations.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full gap-2 text-foreground-tertiary text-xs">
            <Clock className="w-8 h-8 opacity-30" />
            <span>No generations saved yet</span>
          </div>
        ) : (
          <div className="divide-y divide-border">
            {generations.map(gen => (
              <div key={gen.id} className="flex items-center gap-3 px-4 py-3 hover:bg-background-elevated/50 group">
                {/* Version badge */}
                <div className="w-8 h-8 flex items-center justify-center bg-primary/10 rounded-lg shrink-0">
                  <span className="text-[10px] font-black text-primary">v{gen.version}</span>
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-medium text-foreground-primary truncate">
                    {gen.prompt ? gen.prompt.slice(0, 60) + (gen.prompt.length > 60 ? '…' : '') : '(no prompt)'}
                  </p>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className={cn(
                      'text-[9px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded-full',
                      gen.pipeline === 'quick' ? 'bg-blue-500/10 text-blue-400' : 'bg-purple-500/10 text-purple-400'
                    )}>
                      {gen.pipeline}
                    </span>
                    <span className="text-[10px] text-foreground-tertiary">
                      {gen.file_count} file{gen.file_count !== 1 ? 's' : ''}
                    </span>
                    {gen.duration_ms > 0 && (
                      <span className="text-[10px] text-foreground-tertiary">
                        {(gen.duration_ms / 1000).toFixed(1)}s
                      </span>
                    )}
                    <span className="text-[10px] text-foreground-tertiary ml-auto">
                      {relativeTime(gen.created_at)}
                    </span>
                  </div>
                </div>

                {/* Restore button */}
                <button
                  onClick={() => handleRestore(gen)}
                  disabled={restoringId === gen.id}
                  className={cn(
                    'flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all',
                    'opacity-0 group-hover:opacity-100',
                    'bg-primary/10 text-primary hover:bg-primary/20 border border-primary/20',
                    restoringId === gen.id && 'opacity-100'
                  )}
                >
                  {restoringId === gen.id
                    ? <Loader2 className="w-3 h-3 animate-spin" />
                    : <RotateCcw className="w-3 h-3" />
                  }
                  Restore
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default VersionHistoryPanel;
