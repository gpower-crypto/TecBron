
import React, { useState, useEffect, useCallback } from 'react';
import { Search, Plus, FolderSearch, Trash2, Loader2, AlertTriangle } from 'lucide-react';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import { CardSkeleton } from '../components/ui/Skeleton';
import EmptyState from '../components/ui/EmptyState';
import Modal from '../components/ui/Modal';
import { useNavigate } from 'react-router-dom';
import { cn } from '../lib/utils';
import { supabase } from '../lib/supabase';

const API_URL = import.meta.env.VITE_API_URL ?? '';

interface Project {
  id: string;
  name: string;
  description: string | null;
  status: 'idle' | 'generating' | 'complete' | 'failed' | 'partial';
  figma_file_key: string | null;
  output_dir: string | null;
  created_at: string;
  updated_at: string;
}

const STATUS_CONFIG: Record<Project['status'], { label: string; className: string }> = {
  idle:       { label: 'Idle',       className: 'bg-background-elevated text-foreground-tertiary border border-border' },
  generating: { label: 'Generating', className: 'bg-primary/10 text-primary border border-primary/30' },
  complete:   { label: 'Complete',   className: 'bg-green-500/10 text-green-400 border border-green-500/30' },
  failed:     { label: 'Failed',     className: 'bg-red-500/10 text-red-400 border border-red-500/30' },
  partial:    { label: 'Partial',    className: 'bg-yellow-500/10 text-yellow-400 border border-yellow-500/30' },
};

function relativeTime(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins  = Math.floor(diff / 60_000);
  const hours = Math.floor(diff / 3_600_000);
  const days  = Math.floor(diff / 86_400_000);
  if (mins < 1)    return 'just now';
  if (mins < 60)   return `${mins}m ago`;
  if (hours < 24)  return `${hours}h ago`;
  if (days < 30)   return `${days}d ago`;
  return new Date(dateStr).toLocaleDateString();
}

const Dashboard: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'updated_at' | 'name' | 'status'>('updated_at');
  const [projects, setProjects] = useState<Project[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [projectToDelete, setProjectToDelete] = useState<{ id: string; name: string } | null>(null);
  const navigate = useNavigate();

  const fetchProjects = useCallback(async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const token = session?.access_token;
      const res = await fetch(`${API_URL}/api/projects`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });
      if (!res.ok) throw new Error('Failed to fetch projects');
      const { projects: list } = await res.json();
      setProjects(list ?? []);
    } catch (err) {
      console.error('Failed to load projects:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => { fetchProjects(); }, [fetchProjects]);

  const handleDeleteClick = (e: React.MouseEvent, project: Project) => {
    e.stopPropagation();
    setProjectToDelete({ id: project.id, name: project.name });
    setShowDeleteModal(true);
  };

  const confirmDelete = async () => {
    if (!projectToDelete) return;
    setDeletingId(projectToDelete.id);
    setShowDeleteModal(false);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const token = session?.access_token;
      await fetch(`${API_URL}/api/projects/${projectToDelete.id}`, {
        method: 'DELETE',
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });
      setProjects(prev => prev.filter(p => p.id !== projectToDelete.id));
    } catch (err) {
      console.error('Delete failed:', err);
    } finally {
      setDeletingId(null);
      setProjectToDelete(null);
    }
  };

  const sorted = [...projects].sort((a, b) => {
    if (sortBy === 'name')       return a.name.localeCompare(b.name);
    if (sortBy === 'status')     return a.status.localeCompare(b.status);
    return new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime();
  });

  const filtered = sorted.filter(p =>
    p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (p.description ?? '').toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-8 pb-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div>
          <h1 className="text-3xl font-black tracking-tight">Project Dashboard</h1>
          <p className="text-foreground-secondary font-medium">Manage and access your AI-powered builds.</p>
        </div>
        <Button className="font-bold h-11 px-6 shadow-xl shadow-primary/20" onClick={() => navigate('/home')}>
          <Plus className="w-5 h-5 mr-2" /> New Project
        </Button>
      </div>

      {/* Filters Bar */}
      <div className="flex flex-col md:flex-row items-center gap-4 bg-background-card/50 p-4 rounded-xl border border-border">
        <div className="relative w-full md:max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-foreground-tertiary" />
          <input
            type="text"
            placeholder="Search projects..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="pl-9 w-full bg-background border-border border rounded-lg py-2.5 text-sm focus:outline-none focus:ring-1 focus:ring-primary transition-all placeholder:font-medium"
          />
        </div>
        <div className="hidden md:flex items-center gap-2 ml-auto">
          <span className="text-xs font-black uppercase tracking-widest text-foreground-tertiary mr-2">Sort by</span>
          <select
            value={sortBy}
            onChange={e => setSortBy(e.target.value as typeof sortBy)}
            className="bg-background border border-border rounded-lg px-3 py-2 text-xs font-bold outline-none focus:ring-1 focus:ring-primary"
          >
            <option value="updated_at">Recent Activity</option>
            <option value="name">Name (A-Z)</option>
            <option value="status">Status</option>
          </select>
        </div>
      </div>

      {/* Projects Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map(i => <CardSkeleton key={i} />)}
        </div>
      ) : filtered.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map(project => {
            const statusCfg = STATUS_CONFIG[project.status] ?? STATUS_CONFIG.idle;
            const isDeleting = deletingId === project.id;
            return (
              <Card
                key={project.id}
                className="group cursor-pointer"
                onClick={() => navigate(`/project/${project.id}`)}
                header={
                  <div className="flex items-center justify-between">
                    <div className="p-2 bg-primary/10 rounded-lg text-primary">
                      <FolderSearch className="w-4 h-4" />
                    </div>
                    <button
                      onClick={e => handleDeleteClick(e, project)}
                      disabled={isDeleting}
                      className={cn(
                        'p-1.5 rounded-lg transition-colors text-foreground-tertiary',
                        'opacity-0 group-hover:opacity-100',
                        'hover:bg-red-500/10 hover:text-red-400',
                        isDeleting && 'opacity-100'
                      )}
                      title="Delete project"
                    >
                      {isDeleting
                        ? <Loader2 className="w-4 h-4 animate-spin" />
                        : <Trash2 className="w-4 h-4" />
                      }
                    </button>
                  </div>
                }
              >
                <div className="space-y-3">
                  <div>
                    <h3 className="text-lg font-bold mb-1 group-hover:text-primary transition-colors line-clamp-1">
                      {project.name}
                    </h3>
                    {project.description && (
                      <p className="text-sm text-foreground-secondary font-medium line-clamp-2">
                        {project.description}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center justify-between pt-1">
                    <span className={cn('text-xs font-bold px-2.5 py-1 rounded-full', statusCfg.className)}>
                      {statusCfg.label}
                    </span>
                    <span className="text-xs text-foreground-tertiary font-medium">
                      {relativeTime(project.updated_at)}
                    </span>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      ) : (
        <EmptyState
          icon={FolderSearch}
          title={searchQuery ? 'No projects found' : 'No projects yet'}
          description={
            searchQuery
              ? `No projects matching "${searchQuery}" found.`
              : "You haven't created any projects yet. Start by describing what you want to build."
          }
          actionLabel={searchQuery ? 'Clear Search' : 'Create First Project'}
          onAction={searchQuery ? () => setSearchQuery('') : () => navigate('/home')}
        />
      )}

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={showDeleteModal}
        onClose={() => {
          setShowDeleteModal(false);
          setProjectToDelete(null);
        }}
        title="Delete Project"
      >
        <div className="space-y-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-full bg-red-500/10 flex items-center justify-center flex-shrink-0">
              <AlertTriangle className="w-5 h-5 text-red-500" />
            </div>
            <div className="flex-1">
              <p className="text-sm text-foreground-secondary mb-2">
                Are you sure you want to delete <strong className="text-foreground-primary">"{projectToDelete?.name}"</strong>?
              </p>
              <p className="text-xs text-foreground-tertiary">
                This action cannot be undone. All project data will be permanently removed.
              </p>
            </div>
          </div>

          <div className="flex gap-3 justify-end pt-2">
            <Button
              variant="outline"
              onClick={() => {
                setShowDeleteModal(false);
                setProjectToDelete(null);
              }}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              className="bg-red-500 hover:bg-red-600 text-white"
              onClick={confirmDelete}
            >
              <Trash2 className="w-4 h-4 mr-2" />
              Delete Project
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default Dashboard;
