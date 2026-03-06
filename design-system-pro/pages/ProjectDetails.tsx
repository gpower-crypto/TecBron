
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft, Eye, Code2, Monitor, Smartphone, Tablet,
  Download, ExternalLink, FileCode, Folder, FolderOpen,
  Figma, Send, Sparkles, Copy, Layout, X,
  Terminal as TerminalIcon, Square, Clock, GitBranch, Loader2,
  ChevronRight, ChevronDown, Check, Search, ChevronsUpDown,
  Maximize2, Minimize2, AlertCircle
} from 'lucide-react';
import { cn } from '../lib/utils';
import { useToast } from '../context/ToastContext';
import { ChatMessageData, BuildStep, FileAction } from '../components/chat/types';
import TextMessage from '../components/chat/TextMessage';
import QuestionMessage from '../components/chat/QuestionMessage';
import PlanMessage from '../components/chat/PlanMessage';
import GenerationMessage from '../components/chat/GenerationMessage';
import { Skeleton } from '../components/ui/Skeleton';
import FigmaImportModal from '../components/shared/FigmaImportModal';
import Badge from '../components/ui/Badge';
import Terminal from '../components/workspace/Terminal';
import { useGenerateStream, SSEEvent, SandpackFileMap } from '../hooks/useGenerateStream';
import { useUserBalance } from '../hooks/useUserBalance';
import InsufficientCreditsMessage from '../components/chat/InsufficientCreditsMessage';
import LowBalanceWarning from '../components/shared/LowBalanceWarning';
import JSZip from 'jszip';
import SandpackPreview, { SandpackEmptyState } from '../components/workspace/SandpackPreview';
import VersionHistoryPanel from '../components/workspace/VersionHistoryPanel';

// ─── Types ────────────────────────────────────────────────────────────────────

interface FileItem {
  name: string;
  type: 'file' | 'folder';
  children?: FileItem[];
  content?: string;
  isOpen?: boolean;
  fullPath?: string; // normalized absolute path for sandpackFiles lookup (e.g. /src/App.tsx)
}

interface LogEntry {
  id: string;
  timestamp: Date;
  level: 'info' | 'warn' | 'error' | 'success';
  message: string;
}

// ─── File tree helpers ─────────────────────────────────────────────────────────

/** Files/paths to exclude from the code explorer */
const EXCLUDED_FILE_PATTERNS = [
  /^package(-lock)?\.json$/,
  /^tsconfig.*\.json$/,
  /^vite\.config\./,
  /^index\.html$/,
  /^\.env/,
  /^node_modules\//,
  /^public\//,
  /^dist\//,
];

function shouldShowFile(normalizedPath: string): boolean {
  const p = normalizedPath.replace(/^\//, '');
  return !EXCLUDED_FILE_PATTERNS.some(re => re.test(p));
}

/**
 * Insert a file at `path` into the mutable `tree` array.
 * Normalizes backslashes, strips leading slash, creates intermediate folders.
 * All top-level folders are auto-opened; deeper folders start closed.
 */
function insertFile(path: string, content: string, tree: FileItem[]): void {
  // Normalize Windows backslashes and leading slash
  const normalized = path.replace(/\\/g, '/').replace(/^\//, '');
  const fullPath = '/' + normalized;
  const parts = normalized.split('/');
  let current = tree;

  for (let i = 0; i < parts.length - 1; i++) {
    let folder = current.find(n => n.name === parts[i] && n.type === 'folder');
    if (!folder) {
      const folderPath = '/' + parts.slice(0, i + 1).join('/');
      folder = { name: parts[i], type: 'folder', isOpen: true, children: [], fullPath: folderPath };
      current.push(folder);
    }
    current = folder.children!;
  }

  const filename = parts[parts.length - 1];
  const idx = current.findIndex(n => n.name === filename && n.type === 'file');
  if (idx >= 0) {
    current[idx] = { name: filename, type: 'file', content, fullPath };
  } else {
    current.push({ name: filename, type: 'file', content, fullPath });
  }
}

/** Sort tree: folders before files, each group alphabetically */
function sortTree(tree: FileItem[]): FileItem[] {
  return [...tree]
    .sort((a, b) => {
      if (a.type !== b.type) return a.type === 'folder' ? -1 : 1;
      return a.name.localeCompare(b.name);
    })
    .map(node =>
      node.type === 'folder' && node.children
        ? { ...node, children: sortTree(node.children) }
        : node
    );
}

function findFirstFile(tree: FileItem[]): FileItem | null {
  // Sort a copy so we find the first file in a predictable order
  const sorted = sortTree(tree);
  for (const node of sorted) {
    if (node.type === 'file') return node;
    if (node.children) {
      const found = findFirstFile(node.children);
      if (found) return found;
    }
  }
  return null;
}

/** Toggle isOpen for a folder node by its fullPath (mutates in-place) */
function toggleNodeOpen(tree: FileItem[], fullPath: string): boolean {
  for (const node of tree) {
    if (node.type === 'folder' && node.fullPath === fullPath) {
      node.isOpen = !node.isOpen;
      return true;
    }
    if (node.children && toggleNodeOpen(node.children, fullPath)) return true;
  }
  return false;
}

/** Collapse all folders recursively (mutates in-place) */
function collapseAllFolders(tree: FileItem[]): void {
  for (const node of tree) {
    if (node.type === 'folder') {
      node.isOpen = false;
      if (node.children) collapseAllFolders(node.children);
    }
  }
}

/** Search file content (from sandpackFiles map) for the query string.
 *  Returns FileItem stubs with fullPath set so openFile() works. */
function searchFileContent(
  sandpackFiles: Record<string, { code: string }> | null,
  query: string
): FileItem[] {
  if (!sandpackFiles || !query) return [];
  const q = query.toLowerCase();
  const results: FileItem[] = [];
  for (const [filePath, { code }] of Object.entries(sandpackFiles)) {
    if (code.toLowerCase().includes(q)) {
      const name = filePath.split('/').filter(Boolean).pop() ?? filePath;
      results.push({ name, type: 'file', fullPath: filePath.startsWith('/') ? filePath : `/${filePath}`, content: code });
    }
  }
  return results.sort((a, b) => a.name.localeCompare(b.name));
}

/** Pick the right icon for a file based on its extension */
function fileExtIcon(name: string): string {
  const ext = name.split('.').pop()?.toLowerCase() ?? '';
  if (['tsx', 'jsx'].includes(ext)) return 'component';
  if (['ts', 'js', 'mjs'].includes(ext)) return 'script';
  if (['css', 'scss', 'sass'].includes(ext)) return 'style';
  if (ext === 'json') return 'json';
  return 'file';
}

// ─── Component ────────────────────────────────────────────────────────────────

const API_URL = import.meta.env.VITE_API_URL ?? '';

const ProjectDetails: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { addToast } = useToast();
  const { start, abort, isGenerating } = useGenerateStream();
  const { balance, tier, sufficient, isLoading: isBalanceLoading, refresh: refreshBalance } = useUserBalance();

  // ── UI layout ──
  const [splitWidth, setSplitWidth] = useState(40);
  const [isResizing, setIsResizing] = useState(false);
  const [activeTab, setActiveTab] = useState<'chat' | 'editor'>('chat');
  const [activeEditorTab, setActiveEditorTab] = useState<'preview' | 'code'>('preview');
  const [viewportSize, setViewportSize] = useState<'mobile' | 'tablet' | 'desktop'>('desktop');
  const [isPageLoading, setIsPageLoading] = useState(true);
  const [isTerminalOpen, setIsTerminalOpen] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [isPreviewFullscreen, setIsPreviewFullscreen] = useState(false);
  const [isAutoSynced, setIsAutoSynced] = useState(false);
  const [isGithubPushing, setIsGithubPushing] = useState(false);

  // ── Project metadata ──
  const [projectName, setProjectName] = useState('Project Workspace');
  const [projectStatus, setProjectStatus] = useState<'idle' | 'generating' | 'complete' | 'failed' | 'partial'>('idle');

  // ── Chat ──
  const [messages, setMessages] = useState<ChatMessageData[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isFigmaModalOpen, setIsFigmaModalOpen] = useState(false);
  const [attachedFigmaFrames, setAttachedFigmaFrames] = useState<string[]>([]);
  const [attachedFigmaFileKey, setAttachedFigmaFileKey] = useState<string | null>(null);

  // ── Code / file explorer ──
  const [fileTree, setFileTree] = useState<FileItem[]>([]);
  // sandpackFiles is the complete project snapshot delivered in the `complete` SSE event
  const [sandpackFiles, setSandpackFiles] = useState<SandpackFileMap | null>(null);
  // Open file tabs (multiple files can be open at once)
  const [openFiles, setOpenFiles] = useState<FileItem[]>([]);
  const [activeFilePath, setActiveFilePath] = useState<string | null>(null);
  // Explorer search/collapse
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  // Copy button state
  const [codeCopied, setCodeCopied] = useState(false);
  // Low balance warning dismissal
  const [showLowBalanceWarning, setShowLowBalanceWarning] = useState(true);

  // ── Terminal logs ──
  const [terminalLogs, setTerminalLogs] = useState<LogEntry[]>([]);

  // ── Preview Errors ──
  const [previewError, setPreviewError] = useState<{ message: string; stack?: string; type: string } | null>(null);

  // ── Refs ──
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messagesRef = useRef<ChatMessageData[]>([]);
  const fileTreeRef = useRef<FileItem[]>([]);
  const stepCounterRef = useRef(0);
  const containerRef = useRef<HTMLDivElement>(null);
  // Ref so the auto-send fires only once on mount
  const autoSentRef = useRef(false);
  // Store ALL build steps (not sliced) for database persistence
  const allStepsRef = useRef<BuildStep[]>([]);
  // Store current generation ID for incremental updates
  const currentGenerationIdRef = useRef<string | null>(null);
  // Store generation start time for duration calculation
  const generationStartTimeRef = useRef<number | null>(null);
  // Chat input textarea ref for auto-grow
  const chatInputRef = useRef<HTMLTextAreaElement>(null);

  // ── Derived ──
  const hasCode = fileTree.length > 0;
  // Active tab file (derived from openFiles + activeFilePath)
  const selectedFile = openFiles.find(f => f.fullPath === activeFilePath) ?? null;

  // ── Save a message to DB (fire-and-forget, non-fatal) ───────────────────────
  const saveMessageToDB = useCallback(async (role: 'user' | 'assistant', content: string) => {
    const isUUID = /^[0-9a-f-]{36}$/.test(id ?? '');
    if (!isUUID) return;
    try {
      const { supabase } = await import('../lib/supabase');
      const { data: { session } } = await supabase.auth.getSession();
      const token = session?.access_token;
      if (!token) return;
      await fetch(`${API_URL}/api/projects/${id}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ role, content })
      });
    } catch { /* non-fatal */ }
  }, [id]);

  // ── Add Credits / Checkout ────────────────────────────────────────────────────
  const handleAddCredits = useCallback(async () => {
    try {
      const { supabase } = await import('../lib/supabase');
      const { data: { session } } = await supabase.auth.getSession();

      if (!session) {
        navigate('/login');
        return;
      }

      // Route to correct checkout based on subscription tier
      // Builder tier: One-time credit top-up ($5)
      // Free tier: Subscription upgrade ($12/month)
      const endpoint = tier === 'builder'
        ? '/api/payment/checkout/credits'
        : '/api/payment/checkout';

      // Return to current project page after checkout cancel
      const returnUrl = window.location.pathname; // e.g., /project/abc123

      const response = await fetch(`${API_URL}${endpoint}`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${session.access_token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          amount: 5, // $5 credit pack
          returnUrl // Pass current page URL for cancel_url
        })
      });

      const data = await response.json();
      if (data.url) {
        window.location.href = data.url;
      } else {
        addToast('error', 'Checkout Failed', 'Unable to create checkout session. Please try again.');
      }
    } catch (err) {
      console.error('Checkout error:', err);
      addToast('error', 'Checkout Error', 'Failed to start checkout process. Please try again.');
    }
  }, [navigate, addToast, tier]);

  // ── Tab/file management ──────────────────────────────────────────────────────

  const openFile = useCallback((item: FileItem) => {
    if (item.type !== 'file') return;
    setOpenFiles(prev => {
      if (prev.some(f => f.fullPath === item.fullPath)) return prev;
      return [...prev, item];
    });
    setActiveFilePath(item.fullPath ?? null);
  }, []);

  const closeFile = useCallback((fullPath: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setOpenFiles(prev => {
      const idx = prev.findIndex(f => f.fullPath === fullPath);
      const next = prev.filter(f => f.fullPath !== fullPath);
      setActiveFilePath(current => {
        if (current !== fullPath) return current;
        if (next.length === 0) return null;
        return next[Math.max(0, idx - 1)]?.fullPath ?? null;
      });
      return next;
    });
  }, []);

  const updateFileContent = useCallback((fullPath: string, newContent: string) => {
    setSandpackFiles(prev => {
      if (!prev) return prev;
      const key = prev[fullPath] !== undefined ? fullPath : fullPath.replace(/^\//, '');
      return { ...prev, [key]: { ...(prev[key] ?? {}), code: newContent } };
    });
    setOpenFiles(prev => prev.map(f =>
      f.fullPath === fullPath ? { ...f, content: newContent } : f
    ));
  }, []);

  const handleCollapseAll = useCallback(() => {
    collapseAllFolders(fileTreeRef.current);
    setFileTree([...fileTreeRef.current]);
  }, []);

  // ── Auto-grow chat input textarea ──────────────────────────────────────────
  useEffect(() => {
    if (chatInputRef.current) {
      chatInputRef.current.style.height = 'auto';
      chatInputRef.current.style.height = `${Math.min(chatInputRef.current.scrollHeight, 160)}px`;
    }
  }, [inputValue]);

  // ── Load project + optional initial prompt ──────────────────────────────────
  useEffect(() => {
    const load = async () => {
      const welcomeMsg: ChatMessageData = {
        id: 'welcome',
        role: 'assistant',
        type: 'text',
        content: 'Ready to build. Describe what you want, or attach Figma frames to get started.',
        timestamp: new Date()
      };

      try {
        const { supabase } = await import('../lib/supabase');
        const { data: { session } } = await supabase.auth.getSession();
        const token = session?.access_token;

        // Only fetch from DB when the id looks like a real UUID
        const isUUID = /^[0-9a-f-]{36}$/.test(id ?? '');

        if (isUUID && token) {
          const res = await fetch(`${API_URL}/api/projects/${id}`, {
            headers: { Authorization: `Bearer ${token}` }
          });

          // Project was deleted — redirect to dashboard
          if (res.status === 404) {
            navigate('/dashboard', { replace: true });
            return;
          }

          if (res.ok) {
            const { project, latestGeneration } = await res.json();
            setProjectName(project.name ?? 'Project Workspace');
            setProjectStatus(project.status ?? 'idle');

            // Check if project is already synced to GitHub
            if (project.github_repo) {
              setIsAutoSynced(true);
            }

            // Restore file preview — prefer live disk state over Supabase snapshot.
            // The disk may have files from a more recent generation (e.g. one that
            // succeeded on disk but hadn't been saved to Supabase yet).
            let sp: SandpackFileMap | null = null;

            // 1. Try live workspace endpoint first
            try {
              const wsRes = await fetch(`${API_URL}/api/projects/${id}/workspace-files`, {
                headers: { Authorization: `Bearer ${token}` }
              });
              if (wsRes.ok) {
                const { sandpackFiles: wsFiles } = await wsRes.json();
                if (wsFiles && Object.keys(wsFiles).length > 0) {
                  sp = wsFiles as SandpackFileMap;
                }
              }
            } catch { /* non-fatal — fall through to Supabase */ }

            // 2. Fall back to last saved Supabase snapshot
            if (!sp && latestGeneration?.sandpack_files) {
              sp = latestGeneration.sandpack_files as SandpackFileMap;
            }

            if (sp) {
              setSandpackFiles(sp);
              const tree: FileItem[] = [];
              for (const [filePath, fileData] of Object.entries(sp)) {
                if (shouldShowFile(filePath)) {
                  insertFile(filePath, (fileData as { code: string }).code, tree);
                }
              }
              const sorted = sortTree(tree);
              fileTreeRef.current = sorted;
              setFileTree([...sorted]);
              const first = findFirstFile(sorted);
              if (first) {
                setOpenFiles([first]);
                setActiveFilePath(first.fullPath ?? null);
              }
            }

            const [msgRes, genRes] = await Promise.all([
              fetch(`${API_URL}/api/projects/${id}/messages`, {
                headers: { Authorization: `Bearer ${token}` }
              }),
              fetch(`${API_URL}/api/projects/${id}/generations`, {
                headers: { Authorization: `Bearer ${token}` }
              })
            ]);

            const chatMessages: any[] = msgRes.ok ? (await msgRes.json()).messages ?? [] : [];
            const generations: any[] = genRes.ok ? (await genRes.json()).generations ?? [] : [];

            const chatMsgs: ChatMessageData[] = chatMessages.map((m: any) => ({
              id: m.id,
              role: m.role as 'user' | 'assistant',
              type: 'text' as const,
              content: m.content,
              timestamp: new Date(m.created_at)
            }));

            const genMsgs: ChatMessageData[] = [];
            for (const gen of generations) {
              if (gen.plan_data) {
                genMsgs.push({
                  id: `plan-restored-${gen.id}`,
                  role: 'assistant',
                  type: 'plan',
                  content: '',
                  timestamp: new Date(gen.created_at),
                  plan: gen.plan_data
                });
              }

              const secs = Math.round((gen.duration_ms ?? 0) / 1000);
              const filesCreated = gen.files_created ?? [];
              const rawActions = gen.file_actions ?? [];
              const fileActions = rawActions.length > 0
                ? rawActions.map((fa: any) => ({ ...fa, status: 'done' as const }))
                : filesCreated.map((p: string) => ({ path: p.replace(/^\//, ''), status: 'done' as const }));

              genMsgs.push({
                id: `gen-restored-${gen.id}`,
                role: 'assistant',
                type: 'generation',
                content: '',
                timestamp: new Date(gen.created_at),
                filesCreated,
                fileActions,
                durationMs: gen.duration_ms ?? 0,
                isComplete: true, // Always true for restored generations (either complete or stopped)
                status: gen.status as 'incomplete' | 'complete', // Pass through the actual status
                progress: gen.status === 'complete' ? 100 : (gen.status === 'generating' ? 50 : 0)
                // Don't show build steps on reload - only show file actions
              });
            }

            const allItems = [...chatMsgs, ...genMsgs].sort(
              (a, b) => a.timestamp.getTime() - b.timestamp.getTime()
            );

            if (allItems.length > 0) {
              setMessages(allItems);
            } else {
              // Don't overwrite messages if they already exist (prevents race condition with auto-send)
              setMessages(prev => prev.length > 0 ? prev : []);
            }
            setIsPageLoading(false);
            return;
          }
        }
      } catch (err) {
        console.warn('Could not load project from DB:', err);
      }

      setMessages([]);
      setIsPageLoading(false);
    };

    load();
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Auto-send initial prompt from Home ──────────────────────────────────────
  // Fires once after the page finishes loading, using the prompt passed via
  // React Router navigate() state.
  const { initialPrompt, initialFigmaFileKey, initialFigmaFrameIds } = (location.state as { initialPrompt?: string; initialFigmaFileKey?: string; initialFigmaFrameIds?: string[] }) ?? {};

  // We use a ref-guarded effect so it only fires once even in strict mode.
  // navigate() is called AFTER triggerSend (inside the inner timeout) so that
  // clearing the router state doesn't run the effect cleanup (clearTimeout)
  // before the generation has been triggered.
  useEffect(() => {
    if (!initialPrompt || isPageLoading || autoSentRef.current) return;
    autoSentRef.current = true;

    const capturedPrompt = initialPrompt;
    const capturedFigmaFileKey = initialFigmaFileKey;
    const capturedFrames = initialFigmaFrameIds ?? [];

    // Small delay so the welcome message is visible before generation starts
    const t = setTimeout(() => {
      setInputValue(capturedPrompt);
      setTimeout(() => {
        setInputValue('');
        triggerSend(capturedPrompt, capturedFrames, capturedFigmaFileKey);
        // Clear router state AFTER sending so reload/back-nav can't re-trigger
        navigate(location.pathname, { replace: true, state: {} });
      }, 50);
    }, 600);

    return () => clearTimeout(t);
  }, [initialPrompt, isPageLoading]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Keep messagesRef in sync for non-render reads ──
  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  // ── Auto-scroll ──
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // ── Handle payment cancelled (when returning from checkout) ──
  useEffect(() => {
    const paymentStatus = searchParams.get('payment');
    const processedPaymentKey = `payment_cancelled_${id}`;
    const alreadyProcessed = sessionStorage.getItem(processedPaymentKey) === 'true';

    if (paymentStatus === 'cancelled') {
      if (!alreadyProcessed) {
        sessionStorage.setItem(processedPaymentKey, 'true');
        addToast('info', 'Payment Cancelled', 'Your upgrade was cancelled. No charges were made.');

        // Clear URL params and cleanup sessionStorage after a delay to prevent duplicate toasts
        setSearchParams({});
        setTimeout(() => {
          sessionStorage.removeItem(processedPaymentKey);
        }, 1000);
      } else {
        // Already processed, just clear the params silently
        setSearchParams({});
      }
    }
  }, [searchParams, setSearchParams, addToast, id]);

  // ── Resize handle ──
  const handleMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    setIsResizing(true);
  };

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      if (!isResizing || !containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const w = ((e.clientX - rect.left) / rect.width) * 100;
      // Min 25% for chat panel, max 55% so right panel always has at least 45%
      if (w >= 25 && w <= 55) setSplitWidth(w);
    };
    const onUp = () => setIsResizing(false);
    if (isResizing) {
      window.addEventListener('mousemove', onMove);
      window.addEventListener('mouseup', onUp);
      document.body.style.cursor = 'col-resize';
      document.body.style.userSelect = 'none';
    } else {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    }
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
  }, [isResizing]);

  // ── SSE event handler ──────────────────────────────────────────────────────

  const handleSSEEvent = useCallback(
    (genMsgId: string, event: SSEEvent) => {
      switch (event.type) {
        // ── Start ─────────────────────────────────────────────────────────────
        case 'start': {
          const { pipeline, prompt } = event.data ?? {};

          // Track generation start time for duration calculation
          generationStartTimeRef.current = Date.now();

          // Create incomplete DB entry (only for generation tasks, not chat)
          if (pipeline !== 'chat') {
            (async () => {
              try {
                const { supabase } = await import('../lib/supabase');
                const { data: { session } } = await supabase.auth.getSession();
                const token = session?.access_token;
                const isUUID = /^[0-9a-f-]{36}$/.test(id ?? '');

                if (!isUUID || !token) return;

                const response = await fetch(`${API_URL}/api/projects/${id}/generations`, {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                  body: JSON.stringify({
                    prompt: prompt ?? '',
                    pipeline: pipeline ?? 'quick',
                    status: 'incomplete',
                    files_created: [],
                    sandpack_files: null,
                    duration_ms: 0
                  })
                });

                if (response.ok) {
                  const { generation } = await response.json();
                  currentGenerationIdRef.current = generation.id;
                } else {
                  console.error('Failed to create generation:', response.status);
                }
              } catch (err) {
                console.error('Failed to create incomplete generation:', err);
              }
            })();
          }
          break;
        }

        // ── Progress ──────────────────────────────────────────────────────────
        case 'progress': {
          const msg = event.message ?? '';

          // Internal messages hidden from users — implementation details they don't need to see
          // Use trimmed for startsWith checks — logger often adds leading spaces to messages
          const t = msg.trim();
          const isHiddenLog =
            // Routing / pipeline internals
            msg.includes('Universal Conductor') ||
            msg.includes('Pipeline Router') ||
            msg.includes('Route Decision:') ||
            t.startsWith('Complexity:') ||
            t.startsWith('→ Using') ||
            t.startsWith('Confidence:') ||
            t.startsWith('Reason:') ||
            msg.includes('pipeline selected but no Figma') ||
            msg.includes('Executing Quick') ||
            msg.includes('Executing Full') ||
            msg.includes('Quick Builder') ||
            // Request echo (user knows what they asked — especially noisy for error fix prompts)
            t.startsWith('Request:') ||
            // Workspace / DB ops
            msg.includes('checking Supabase') ||
            msg.includes('Supabase') ||
            msg.includes('Workspace exists') ||
            // Internal workspace setup steps
            msg.includes('Setting up base project') ||
            msg.includes('Copying base project') ||
            msg.includes('Installing dependencies') ||
            msg.includes('Junction created') ||
            msg.includes('Junction to shared') ||
            msg.includes('Linking to shared') ||
            // Internal shell commands (Running: mkdir, etc.)
            t.startsWith('Running: ') ||
            // Internal file sync
            msg.includes('Emitting base files') ||
            msg.includes('Emitted base files') ||
            // Internal output paths (Windows or Linux)
            t.startsWith('Output:') ||
            // GitHub sync noise
            msg.includes('GitHub auto-push skipped') ||
            // Rate-limit / model switching internals
            msg.includes('Rate limited') ||
            msg.includes('retrying in') ||
            // Billing (shown elsewhere in UI)
            t.startsWith('Billed $');

          if (isHiddenLog) break;

          // Push to terminal (only non-hidden messages)
          setTerminalLogs(prev => [
            ...prev,
            {
              id: `log-${Date.now()}-${Math.random()}`,
              timestamp: new Date(),
              level: 'info',
              message: msg
            }
          ]);

          const isGenerationSignal =
            msg.includes('Executing Quick') ||
            msg.includes('Executing Full') ||
            msg.includes('Quick Builder') ||
            msg.includes('Setting up base') ||
            msg.includes('npm install') ||
            msg.includes('🔨') ||
            msg.includes('Generating') ||
            msg.includes('Creating') ||
            msg.includes('Phase 1') ||
            msg.includes('Phase 2') ||
            msg.includes('Phase 3') ||
            msg.includes('Flow Mapping') ||
            msg.includes('Build Orchestration') ||
            msg.includes('Foundation') ||
            msg.includes('Building Frame') ||
            msg.includes('Tool:') ||
            msg.includes('Mapped') ||
            msg.includes('Wiring');

          setMessages(prev =>
            prev.map(m => {
              if (m.id !== genMsgId) return m;

              // Still a loading text bubble — upgrade to GenerationMessage on first real build event
              if (m.type === 'text' && m.isLoading) {
                if (!isGenerationSignal) return m; // stay as dots for chat/routing noise
                // Open terminal only now that we know it's a real generation
                setIsTerminalOpen(true);
                const firstStep = { id: `s-${++stepCounterRef.current}`, label: msg, status: 'loading' as const };
                // Initialize complete steps ref (for database persistence)
                allStepsRef.current = [{ ...firstStep, status: 'completed' as const }];
                return {
                  ...m,
                  type: 'generation' as const,
                  isStreaming: false,
                  isLoading: false,
                  progress: 4,
                  steps: [firstStep],
                  isComplete: false
                };
              }

              // Already a GenerationMessage — update rolling steps (keep last 6)
              if (m.type === 'generation') {
                const steps = (m.steps ?? []).map(s =>
                  s.status === 'loading' ? { ...s, status: 'completed' as const } : s
                );
                const newStep = { id: `s-${++stepCounterRef.current}`, label: msg, status: 'loading' as const };
                const newSteps: BuildStep[] = [
                  ...steps,
                  newStep
                ].slice(-6);
                // Also append to complete steps ref (for database persistence)
                allStepsRef.current.push({ ...newStep, status: 'completed' as const });
                return { ...m, progress: Math.min((m.progress ?? 0) + 4, 90), steps: newSteps };
              }

              return m;
            })
          );
          break;
        }

        // ── Plan ─────────────────────────────────────────────────────────────
        case 'plan': {
          const p = event.data;
          const planMsg: ChatMessageData = {
            id: `plan-${Date.now()}`,
            role: 'assistant',
            type: 'plan',
            content: '',
            timestamp: new Date(),
            plan: {
              summary: `Building ${p.totalFrames ?? 0} frame(s) across ${p.flows?.length ?? 1} flow(s). Estimated ${p.estimatedMinutes ?? '?'} min.`,
              techStack: ['React', 'TypeScript', 'Tailwind CSS'],
              components: (p.flows ?? []).flatMap((f: any) =>
                (f.frames ?? []).map((frame: string) => ({
                  name: frame,
                  type: 'page' as const,
                  group: f.name ?? 'Flow'
                }))
              ),
              steps: (p.flows ?? []).map((f: any) => `Build "${f.name}"`),
              estimatedTime: `${p.estimatedMinutes ?? '?'} min`
            }
          };
          // Insert plan just before the GenerationMessage
          setMessages(prev => {
            const idx = prev.findIndex(m => m.id === genMsgId);
            if (idx === -1) return [...prev, planMsg];
            return [...prev.slice(0, idx), planMsg, ...prev.slice(idx)];
          });
          break;
        }

        // ── File generated ────────────────────────────────────────────────────
        case 'file': {
          const { path, content, hidden } = event.data as { path: string; content: string; hidden?: boolean };

          // Always update file tree and sandpackFiles regardless of visibility
          insertFile(path, content, fileTreeRef.current);
          const snapshot = [...fileTreeRef.current];
          setFileTree(snapshot);

          // Auto-open the first user-visible file that arrives in a tab
          if (!hidden) {
            setOpenFiles(prev => {
              if (prev.length > 0) return prev;
              const first = findFirstFile(snapshot);
              if (!first) return prev;
              setActiveFilePath(first.fullPath ?? null);
              return [first];
            });
          }

          // Always update sandpackFiles — Sandpack needs all files (including config)
          if (content !== undefined) {
            const key = path.startsWith('/') ? path : `/${path}`;
            setSandpackFiles(prev => ({ ...(prev ?? {}), [key]: { code: content } }));
          }

          // Only show user-authored files (pages, components) in the "Editing files" list.
          // Hidden = shadcn ui, lib utilities, config files — they update the panel silently.
          if (!hidden) {
            const displayPath = path.replace(/^\//, '');
            setMessages(prev =>
              prev.map(m => {
                if (m.id !== genMsgId) return m;
                const prevActions = (m.fileActions ?? []).map(fa => ({ ...fa, status: 'done' as const }));
                return {
                  ...m,
                  progress: Math.min((m.progress ?? 0) + 3, 95),
                  fileActions: [...prevActions, { path: displayPath, status: 'writing' as const }],
                };
              })
            );
          }
          break;
        }

        // ── Complete ──────────────────────────────────────────────────────────
        case 'complete': {
          const { filesCreated = [], duration = 0, pipeline = 'quick', sandpackFiles: sp, chatResponse, repoUrl, journey } = event.data ?? {};

          // ── Chat response (conversational mode) — no generation card needed ──
          if (pipeline === 'chat' && chatResponse) {
            // Update the loading text bubble in-place — keeps isStreaming: true so
            // TextMessage's typewriter effect animates the response naturally.
            // This avoids any flash or remove+add that causes a visible card swap.
            setMessages(prev =>
              prev.map(m =>
                m.id === genMsgId
                  ? { ...m, content: chatResponse, isLoading: false }
                  : m
              )
            );
            // Persist to DB
            saveMessageToDB('assistant', chatResponse);
            setIsTerminalOpen(false);
            break;
          }

          const secs = Math.round(duration / 1000);

          // Store the full Sandpack file map for the live preview
          if (sp && Object.keys(sp).length > 0) {
            setSandpackFiles(sp);

            // Quick-builder doesn't emit incremental 'file' SSE events —
            // files are only available in the final 'complete' payload.
            // Rebuild the file tree now (always, to apply filter + sort correctly).
            {
              const tree: FileItem[] = [];
              for (const [filePath, fileData] of Object.entries(sp)) {
                if (shouldShowFile(filePath)) {
                  insertFile(filePath, (fileData as { code: string }).code, tree);
                }
              }
              const sorted = sortTree(tree);
              fileTreeRef.current = sorted;
              setFileTree([...sorted]);
              // Auto-open first file in tabs if nothing is open yet
              setOpenFiles(prev => {
                if (prev.length > 0) return prev;
                const first = findFirstFile(sorted);
                if (!first) return prev;
                setActiveFilePath(first.fullPath ?? null);
                return [first];
              });
            }
          }

          // Finalise the GenerationMessage — stamp real stats, mark all files done.
          // Quick pipeline has no incremental 'file' events so fileActions may be empty;
          // backfill from filesCreated in that case.

          // Compute finalActions FIRST so both UI and DB save can use it
          const currentGenMsg = messagesRef.current.find(m => m.id === genMsgId);
          const existingActions = currentGenMsg?.fileActions ?? [];
          const finalActions: FileAction[] = existingActions.length > 0
            ? existingActions.map(fa => ({ ...fa, status: 'done' as const }))
            : filesCreated.map(p => ({ path: p.replace(/^\//, ''), status: 'done' as const }));

          setMessages(prev =>
            prev.map(m => {
              if (m.id !== genMsgId) return m;
              return {
                ...m,
                progress: 100,
                steps: (m.steps ?? []).map(s => ({ ...s, status: 'completed' as const })),
                isComplete: true,
                filesCreated,
                durationMs: duration,
                fileActions: finalActions,
              };
            })
          );

          // GenerationMessage IS the record - no separate text bubble needed

          // Auto-switch to preview so the user sees the live rendered component
          setActiveEditorTab('preview');
          setIsTerminalOpen(false);

          // Clear any preview errors since generation completed successfully
          setPreviewError(null);

          addToast('success', 'Generation Complete', `${filesCreated.length} files created in ${secs}s`);

          if (repoUrl) {
            setIsAutoSynced(true);
            addToast('success', 'Auto-Synced to GitHub', `Pushed to ${repoUrl.replace('https://github.com/', '')}`);
          }

          if (filesCreated.length > 0) {
            (async () => {
              try {
                const { supabase } = await import('../lib/supabase');
                const { data: { session } } = await supabase.auth.getSession();
                const token = session?.access_token;
                const isUUID = /^[0-9a-f-]{36}$/.test(id ?? '');
                if (!isUUID || !token) return;

                const currentMessages = messagesRef.current;
                const lastUser = [...currentMessages].reverse().find(m => m.role === 'user');
                const prompt = lastUser?.content ?? '';

                const planMsg = currentMessages.find(m => m.type === 'plan');
                const planData = planMsg?.plan ? {
                  summary: planMsg.plan.summary,
                  techStack: planMsg.plan.techStack,
                  components: planMsg.plan.components,
                  steps: planMsg.plan.steps,
                  estimatedTime: planMsg.plan.estimatedTime
                } : null;

                // Finalize all steps to 'completed' status and deduplicate by label
                const completedSteps = allStepsRef.current
                  .map(s => ({ ...s, status: 'completed' as const }))
                  .filter((step, index, arr) =>
                    arr.findIndex(s => s.label === step.label) === index
                  );

                // Update existing generation (if created on start) or create new one (fallback)
                const genId = currentGenerationIdRef.current;
                const method = genId ? 'PATCH' : 'POST';
                const url = genId
                  ? `${API_URL}/api/projects/${id}/generations/${genId}`
                  : `${API_URL}/api/projects/${id}/generations`;

                fetch(url, {
                  method,
                  headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                  body: JSON.stringify({
                    prompt,
                    pipeline,
                    status: 'complete',
                    files_created: filesCreated,
                    sandpack_files: sp ?? null,
                    duration_ms: duration,
                    plan_data: planData,
                    file_actions: finalActions,
                    build_steps: completedSteps,
                    journey: journey ?? null
                  })
                }).then(() => {
                  // Clear generation tracking refs after successful save
                  currentGenerationIdRef.current = null;
                  generationStartTimeRef.current = null;
                  // Workspace intentionally kept on disk — source files are tiny (~100KB),
                  // node_modules is a shared symlink. Keeping it avoids Supabase restore
                  // overhead and shadcn reinstalls on every follow-up / error fix request.
                  // Railway's ephemeral filesystem handles cleanup on restart (Supabase
                  // restore covers that recovery path).
                }).catch(err => {
                  console.error('Failed to save generation to database:', err);
                });

                fetch(`${API_URL}/api/projects/${id}`, {
                  method: 'PATCH',
                  headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                  body: JSON.stringify({ status: 'complete' })
                }).then(() => {
                  setProjectStatus('complete');
                }).catch(err => {
                  console.error('Failed to update project status:', err);
                });
              } catch (err) {
                console.error('Error in generation save handler:', err);
              }
            })();
          }

          break;
        }

        // ── Error ─────────────────────────────────────────────────────────────
        case 'error': {
          // Handle insufficient credits specially with upgrade CTA
          if (event.errorType === 'insufficient_credits') {
            setMessages(prev =>
              prev.map(m => {
                if (m.id !== genMsgId) return m;
                // Remove the loading placeholder
                return m;
              }).filter(m => m.id !== genMsgId)
            );

            // Add InsufficientCreditsMessage component
            setMessages(prev => [
              ...prev,
              {
                id: `credit-${Date.now()}`,
                role: 'assistant' as const,
                type: 'credit_error' as const,
                content: '', // Will render InsufficientCreditsMessage
                balance: event.balance ?? 0,
                required: event.required ?? 0.40,
                timestamp: new Date()
              }
            ]);

            // Refresh balance so warning shows up if dismissed
            refreshBalance();
            setShowLowBalanceWarning(true);
          } else {
            // Generic error handling
            const errMsg = `❌ Generation failed: ${event.message ?? 'Unknown error'}`;
            setMessages(prev =>
              prev.map(m => {
                if (m.id !== genMsgId) return m;
                // If it's still the loading text bubble, convert it to an error message directly
                if (m.type === 'text' && m.isLoading) {
                  return { ...m, content: errMsg, isStreaming: false, isLoading: false };
                }
                // Otherwise it's a GenerationMessage — mark as failed
                return { ...m, isComplete: true, progress: 0 };
              })
            );
            // Only append a separate error bubble if the placeholder was already a generation card
            setMessages(prev => {
              const placeholder = prev.find(m => m.id === genMsgId);
              if (placeholder?.type === 'generation') {
                return [
                  ...prev,
                  {
                    id: `err-${Date.now()}`,
                    role: 'assistant' as const,
                    type: 'text' as const,
                    content: errMsg,
                    timestamp: new Date()
                  }
                ];
              }
              return prev;
            });
            addToast('error', 'Generation Failed', event.message ?? 'Unknown error');
          }
          break;
        }

        // ── Abort ─────────────────────────────────────────────────────────────
        case 'abort': {
          // Calculate duration
          const duration = generationStartTimeRef.current
            ? Date.now() - generationStartTimeRef.current
            : 0;

          // Get current generation message to extract fileActions
          const currentGenMsg = messagesRef.current.find(m => m.id === genMsgId);
          const currentFileActions = currentGenMsg?.fileActions ?? [];
          const currentSandpackFiles = sandpackFiles;

          // Update UI to show generation was stopped
          setMessages(prev =>
            prev.map(m => {
              if (m.id !== genMsgId) return m;
              // Mark generation as incomplete
              return {
                ...m,
                isComplete: true,
                status: 'incomplete' as const,
                durationMs: duration
              };
            })
          );

          // Save current state to database
          let genId = currentGenerationIdRef.current;
          (async () => {
            try {
              const { supabase } = await import('../lib/supabase');
              const { data: { session } } = await supabase.auth.getSession();
              const token = session?.access_token;
              const isUUID = /^[0-9a-f-]{36}$/.test(id ?? '');
              if (!isUUID || !token) return;

              // Deduplicate build steps by label
              const stoppedSteps = allStepsRef.current
                .filter((step, index, arr) =>
                  arr.findIndex(s => s.label === step.label) === index
                );

              // Use only the files that actually had file events (currentFileActions)
              // If no file events were received yet, save with empty arrays
              const filesCreated = currentFileActions.map((fa: any) => fa.path);

              // Get the last user message to use as prompt
              const lastUser = messagesRef.current.slice().reverse().find(m => m.role === 'user');
              const prompt = lastUser?.content ?? '';

              // If genId is null, create the generation entry first (race condition - stopped before 'start' handler completed)
              if (!genId) {
                const createResponse = await fetch(`${API_URL}/api/projects/${id}/generations`, {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                  body: JSON.stringify({
                    prompt,
                    pipeline: 'quick',
                    status: 'incomplete',
                    files_created: filesCreated,
                    file_actions: currentFileActions,
                    sandpack_files: currentSandpackFiles,
                    build_steps: stoppedSteps,
                    duration_ms: duration
                  })
                });

                if (!createResponse.ok) {
                  throw new Error(`HTTP ${createResponse.status}: ${await createResponse.text()}`);
                }

                const { generation } = await createResponse.json();
                genId = generation.id;
                currentGenerationIdRef.current = genId;
              } else {
                // Update existing generation
                await fetch(`${API_URL}/api/projects/${id}/generations/${genId}`, {
                  method: 'PATCH',
                  headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                  body: JSON.stringify({
                    status: 'incomplete',
                    files_created: filesCreated,
                    file_actions: currentFileActions,
                    sandpack_files: currentSandpackFiles,
                    build_steps: stoppedSteps,
                    duration_ms: duration
                  })
                });
              }
            } catch (err) {
              console.error('Failed to save stopped generation:', err);
            }
          })();

          // Clear generation tracking refs
          currentGenerationIdRef.current = null;
          generationStartTimeRef.current = null;

          addToast('info', 'Generation Stopped', 'Your progress has been saved.');
          break;
        }
      }
    },
    [addToast, saveMessageToDB]
  );

  // ── Core send logic (shared by manual send + auto-send) ───────────────────

  const triggerSend = useCallback(async (prompt: string, frames: string[], overrideFigmaFileKey?: string, forcePipeline?: 'quick' | 'full', silent?: boolean) => {
    if (!prompt && frames.length === 0) return;

    const userContent = frames.length > 0 ? `${prompt}\n[Figma: ${frames.length} frame(s) attached]` : prompt;

    // Reset auto-sync state for new generation
    setIsAutoSynced(false);

    // Clear any preview errors (starting fresh generation)
    setPreviewError(null);

    // 1. Append user bubble (skip for silent/programmatic actions like Fix Error button)
    if (!silent) {
      setMessages(prev => [
        ...prev,
        {
          id: `u-${Date.now()}`,
          role: 'user',
          type: 'text',
          content: userContent,
          timestamp: new Date()
        }
      ]);

      // Save user message to DB
      saveMessageToDB('user', userContent);
    }

    // 2. Loading text bubble — stays as dots until we know if it's chat or generation.
    //    This avoids flashing a GenerationMessage card for chat (conversational) replies.
    const genMsgId = `gen-${Date.now()}`;
    setMessages(prev => [
      ...prev,
      {
        id: genMsgId,
        role: 'assistant',
        type: 'text',
        content: '',
        timestamp: new Date(),
        isStreaming: true,
        isLoading: true
      }
    ]);

    // 3. On follow-up generations keep the existing file tree visible so the user
    //    can see what was previously generated. Only the open editor tabs are reset
    //    so newly written files get auto-opened cleanly.
    //    (The complete event will do a full tree rebuild from sandpackFiles.)
    setOpenFiles([]);
    setActiveFilePath(null);

    // 5. Mark project as generating
    try {
      const { supabase } = await import('../lib/supabase');
      const { data: { session } } = await supabase.auth.getSession();
      const token = session?.access_token;
      const isUUID = /^[0-9a-f-]{36}$/.test(id ?? '');
      if (isUUID && token) {
        await fetch(`${API_URL}/api/projects/${id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ status: 'generating' })
        });
        setProjectStatus('generating');
      }
    } catch { /* non-fatal */ }

    // 6. Stream — sessionId = project UUID, server derives workspace path automatically
    await start(
      {
        prompt,
        sessionId: id,
        ...((overrideFigmaFileKey || attachedFigmaFileKey) ? { figmaFileKey: overrideFigmaFileKey ?? attachedFigmaFileKey } : {}),
        ...(frames.length > 0 ? { figmaFrameIds: frames } : {}),
        ...(forcePipeline ? { forcePipeline } : {})
      },
      (event) => handleSSEEvent(genMsgId, event)
    );
  }, [id, start, handleSSEEvent, saveMessageToDB, attachedFigmaFileKey]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Restore a previous generation version ────────────────────────────────────

  const handleRestoreVersion = useCallback((
    restoredFiles: SandpackFileMap,
    filesCreated: string[],
    version: number
  ) => {
    setSandpackFiles(restoredFiles);
    const tree: FileItem[] = [];
    for (const [filePath, fileData] of Object.entries(restoredFiles)) {
      if (shouldShowFile(filePath)) {
        insertFile(filePath, (fileData as { code: string }).code, tree);
      }
    }
    const sorted = sortTree(tree);
    fileTreeRef.current = sorted;
    setFileTree([...sorted]);
    // Reset tabs and open first file
    const first = findFirstFile(sorted);
    setOpenFiles(first ? [first] : []);
    setActiveFilePath(first?.fullPath ?? null);
    setMessages(prev => [
      ...prev,
      {
        id: `restored-v${version}-${Date.now()}`,
        role: 'assistant' as const,
        type: 'text' as const,
        content: `✅ Restored to version ${version} (${filesCreated.length} files). You can continue from here or generate something new.`,
        timestamp: new Date()
      }
    ]);
    setActiveEditorTab('preview');
  }, []);

  // ── Preview fullscreen toggle ────────────────────────────────────────────────
  const togglePreviewFullscreen = useCallback(() => {
    if (!isPreviewFullscreen) {
      // Enter fullscreen
      setActiveEditorTab('preview');
      setIsPreviewFullscreen(true);
      // Use browser's native fullscreen API
      if (containerRef.current) {
        containerRef.current.requestFullscreen?.();
      }
    } else {
      // Exit fullscreen
      setIsPreviewFullscreen(false);
      if (document.fullscreenElement) {
        document.exitFullscreen();
      }
    }
  }, [isPreviewFullscreen]);

  // ── GitHub push ──────────────────────────────────────────────────────────────

  const handleGithubPush = useCallback(async () => {
    if (isGithubPushing) return; // Prevent multiple simultaneous pushes

    const isUUID = /^[0-9a-f-]{36}$/.test(id ?? '');
    if (!isUUID) { addToast('error', 'Not saved', 'Save the project first.'); return; }

    // Check subscription tier - GitHub sync is only available for Builder tier
    if (tier === 'free') {
      addToast('error', 'Builder Tier Required', 'GitHub integration is only available for Builder subscribers. Upgrade to sync your projects.');
      return;
    }

    setIsGithubPushing(true);
    try {
      const { supabase: sb } = await import('../lib/supabase');
      const { data: { session } } = await sb.auth.getSession();
      const token = session?.access_token;

      // Check GitHub connection
      const statusRes = await fetch(`${API_URL}/api/auth/github/status`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });
      const statusData = await statusRes.json();
      if (!statusData.connected) {
        addToast('error', 'GitHub Not Connected', 'Connect GitHub in Settings first.');
        setIsGithubPushing(false);
        return;
      }

      addToast('info', 'Pushing to GitHub…', 'Creating repository and pushing files.');
      const pushRes = await fetch(`${API_URL}/api/projects/${id}/github/push`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify({})
      });
      const pushData = await pushRes.json();
      if (!pushRes.ok) throw new Error(pushData.error ?? 'Push failed');

      // Mark as synced and enable auto-sync for future generations
      setIsAutoSynced(true);

      // Enable auto-sync for this project so future generations automatically push
      try {
        await fetch(`${API_URL}/api/projects/${id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
          body: JSON.stringify({ auto_sync_github: true })
        });
      } catch (err) {
        console.warn('Failed to enable auto-sync flag:', err);
      }

      addToast('success', 'Pushed to GitHub!', `Repository: ${pushData.repoUrl}. Auto-sync enabled.`);
    } catch (err: any) {
      addToast('error', 'GitHub Push Failed', err.message ?? 'Could not push to GitHub');
    } finally {
      setIsGithubPushing(false);
    }
  }, [id, addToast, isGithubPushing, tier]);

  // ── Manual send message ─────────────────────────────────────────────────────

  const handleSendMessage = async () => {
    const prompt = inputValue.trim();
    const frames = [...attachedFigmaFrames];
    if (!prompt && frames.length === 0) return;

    // Check balance before sending (Pro users always have sufficient balance)
    if (!sufficient && tier !== 'pro') {
      // Show insufficient credits message in chat (not a toast)
      setMessages(prev => [
        ...prev,
        {
          id: `credit-${Date.now()}`,
          role: 'assistant' as const,
          type: 'credit_error' as const,
          content: '',
          balance: balance,
          required: 0.40,
          timestamp: new Date()
        }
      ]);

      // DON'T clear input - preserve user's typed message (better UX)
      // User can see the error and then add credits without retyping

      // Hide banner when chat message appears (Option A - no duplicate warnings)
      setShowLowBalanceWarning(false);
      return;
    }

    setInputValue('');
    setAttachedFigmaFrames([]);
    setAttachedFigmaFileKey(null);
    await triggerSend(prompt, frames);
  };

  // ── Fix preview errors ──────────────────────────────────────────────────────

  const handleFixErrors = async () => {
    if (!previewError) return;

    // Build error-focused prompt
    const errorPrompt = `Fix this ${previewError.type} error in the preview:

**Error Message:**
${previewError.message}

${previewError.stack ? `**Stack Trace:**
${previewError.stack}
` : ''}

Please:
1. Read the relevant file(s) mentioned in the error
2. Identify the root cause of the error
3. Use edit_file to make the minimal fix needed
4. Ensure the fix doesn't break other functionality

Focus on fixing ONLY this specific error.`;

    // Clear error state and trigger generation with FORCED quick pipeline (bypass routing)
    // Use silent mode so error message doesn't appear as user input in chat
    setPreviewError(null);
    await triggerSend(errorPrompt, [], undefined, 'quick', true);
  };

  // ── File tree renderer ─────────────────────────────────────────────────────

  const getFileIconColor = (name: string): string => {
    const kind = fileExtIcon(name);
    if (kind === 'component') return 'text-blue-400';
    if (kind === 'script') return 'text-yellow-400';
    if (kind === 'style') return 'text-pink-400';
    if (kind === 'json') return 'text-orange-400';
    return 'text-foreground-tertiary';
  };

  const renderFileTree = (items: FileItem[], level = 0): React.ReactNode =>
    items.map((item, idx) => {
      const isActive = item.type === 'file' && activeFilePath === item.fullPath;
      const isOpen = item.type === 'file' && openFiles.some(f => f.fullPath === item.fullPath);
      return (
        <div key={`${item.fullPath ?? item.name}-${level}-${idx}`} className="select-none">
          <div
            className={cn(
              'group flex items-center gap-1.5 py-1 pr-2 cursor-pointer rounded-md text-xs transition-colors',
              isActive
                ? 'bg-primary/15 text-primary font-semibold'
                : isOpen
                  ? 'bg-background-elevated/60 text-foreground-primary'
                  : 'text-foreground-secondary hover:bg-background-elevated hover:text-foreground-primary'
            )}
            style={{ paddingLeft: `${8 + level * 16}px` }}
            onClick={() => {
              if (item.type === 'file') {
                openFile(item);
              } else if (item.fullPath) {
                toggleNodeOpen(fileTreeRef.current, item.fullPath);
                setFileTree([...fileTreeRef.current]);
              }
            }}
          >
            {item.type === 'folder' ? (
              <>
                {item.isOpen
                  ? <ChevronDown className="w-3 h-3 shrink-0 text-foreground-tertiary" />
                  : <ChevronRight className="w-3 h-3 shrink-0 text-foreground-tertiary" />
                }
                {item.isOpen
                  ? <FolderOpen className="w-3.5 h-3.5 shrink-0 text-primary/70" />
                  : <Folder className="w-3.5 h-3.5 shrink-0 text-foreground-tertiary" />
                }
              </>
            ) : (
              <>
                <span className="w-3 shrink-0" />
                <FileCode className={cn('w-3.5 h-3.5 shrink-0', getFileIconColor(item.name))} />
              </>
            )}
            <span className="truncate flex-1 font-mono" title={item.name}>{item.name}</span>
          </div>
          {item.type === 'folder' && item.isOpen && item.children && item.children.length > 0 && (
            <div>{renderFileTree(sortTree(item.children), level + 1)}</div>
          )}
        </div>
      );
    });

  // ── Loading skeleton ───────────────────────────────────────────────────────

  if (isPageLoading) {
    return (
      <div className="flex flex-col h-full bg-background">
        <div className="h-14 border-b border-border flex items-center px-4 gap-4">
          <Skeleton className="h-6 w-32" />
          <Skeleton className="h-4 w-48" />
        </div>
        <div className="flex-1 flex overflow-hidden">
          <div className="hidden md:flex w-1/3 p-4 flex-col gap-4 border-r border-border">
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-24 w-full" />
          </div>
          <div className="flex-1 p-8">
            <Skeleton className="h-full w-full" />
          </div>
        </div>
      </div>
    );
  }

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <div ref={containerRef} className={cn(
      "flex flex-col md:flex-row h-full w-full overflow-hidden bg-background text-foreground-primary",
      isPreviewFullscreen && "fixed inset-0 z-50"
    )} style={{ '--split-left': `${splitWidth}%` } as React.CSSProperties}>

      {/* Mobile Tab Switcher */}
      <div className={cn(
        "md:hidden flex h-12 border-b border-border bg-background-card shrink-0",
        isPreviewFullscreen && "hidden"
      )}>
        {(['chat', 'editor'] as const).map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={cn(
              'flex-1 flex items-center justify-center gap-2 text-xs font-black uppercase tracking-widest transition-all relative',
              activeTab === tab ? 'text-primary bg-primary/5' : 'text-foreground-tertiary'
            )}
          >
            {tab === 'chat' ? 'Workspace' : 'Preview & Code'}
            {activeTab === tab && <div className="absolute bottom-0 left-0 w-full h-0.5 bg-primary" />}
          </button>
        ))}
      </div>

      {/* ── Chat Panel ── */}
      <div
        style={{ display: isPreviewFullscreen ? 'none' : undefined }}
        className={cn(
          'flex flex-col border-r border-border bg-background relative z-10 min-h-0 shrink-0',
          'w-full md:w-[var(--split-left)]',
          activeTab === 'chat' ? 'flex' : 'hidden md:flex'
        )}
      >
        {/* Header */}
        <div className="h-14 flex items-center justify-between px-4 border-b border-border bg-background shrink-0">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <Link to="/dashboard" className="p-1.5 hover:bg-background-elevated rounded-lg text-foreground-tertiary shrink-0">
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div className="flex flex-col min-w-0 flex-1">
              <span className="text-sm font-bold truncate">{projectName}</span>
              <div className="flex items-center gap-1.5">
                <Badge
                  variant={
                    isGenerating || projectStatus === 'generating' ? 'pulse' :
                    projectStatus === 'complete' ? 'success' :
                    projectStatus === 'failed' ? 'error' :
                    'info'
                  }
                  className="scale-75 origin-left"
                >
                  {isGenerating || projectStatus === 'generating' ? 'Generating' :
                   projectStatus === 'complete' ? 'Ready' :
                   projectStatus === 'failed' ? 'Failed' :
                   projectStatus === 'partial' ? 'Partial' :
                   'Idle'}
                </Badge>
              </div>
            </div>
          </div>
        </div>

        {/* Messages */}
        <div className="chat-messages flex-1 min-h-0 overflow-y-auto p-4 space-y-8 bg-background/50">
          {messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-8 space-y-4 animate-in fade-in duration-700">
              <div className="p-4 bg-primary/10 rounded-full text-primary">
                <Sparkles className="w-8 h-8" />
              </div>
              <div>
                <h3 className="text-lg font-bold">New Workspace</h3>
                <p className="text-sm text-foreground-tertiary max-w-xs">
                  Start a conversation with our agent to build your software.
                </p>
              </div>
            </div>
          ) : (
            <>
              {messages.map(msg => {
                if (msg.type === 'text')       return <TextMessage       key={msg.id} message={msg} />;
                if (msg.type === 'question')   return <QuestionMessage   key={msg.id} message={msg} onAnswer={() => {}} />;
                if (msg.type === 'plan')       return <PlanMessage       key={msg.id} message={msg} onApprove={() => {}} />;
                if (msg.type === 'generation') return <GenerationMessage key={msg.id} message={msg} />;
                if (msg.type === 'credit_error') {
                  return (
                    <InsufficientCreditsMessage
                      key={msg.id}
                      balance={msg.balance ?? 0}
                      required={msg.required ?? 0.40}
                      tier={tier}
                      onAddCredits={handleAddCredits}
                    />
                  );
                }
                return null;
              })}
              <div ref={messagesEndRef} />
            </>
          )}
        </div>

        {/* Input */}
        <div className="p-4 bg-background border-t border-border">
          {/* Low Balance Warning */}
          {!isBalanceLoading && !sufficient && showLowBalanceWarning && (
            <LowBalanceWarning
              balance={balance}
              required={0.40}
              tier={tier}
              onAddCredits={handleAddCredits}
              onDismiss={() => setShowLowBalanceWarning(false)}
            />
          )}

          <div className="relative bg-background-card border border-border rounded-xl focus-within:border-primary/50 transition-all p-2 shadow-sm">
            {attachedFigmaFrames.length > 0 && (
              <div className="px-2 pt-1 pb-2 flex flex-wrap gap-2 animate-in fade-in slide-in-from-top-1">
                {attachedFigmaFrames.map(fid => (
                  <div
                    key={fid}
                    className="flex items-center gap-1.5 bg-primary/10 border border-primary/20 text-primary text-[10px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded-md"
                  >
                    <Layout className="w-2.5 h-2.5" /> Frame_{fid}
                    <button
                      onClick={() => setAttachedFigmaFrames(prev => prev.filter(f => f !== fid))}
                      className="p-0.5 hover:bg-primary/20 rounded"
                    >
                      <X className="w-2 h-2" />
                    </button>
                  </div>
                ))}
              </div>
            )}
            <textarea
              ref={chatInputRef}
              className="w-full bg-transparent border-none outline-none focus:outline-none focus:ring-0 text-sm p-2 resize-none max-h-40 min-h-[44px] overflow-y-auto"
              placeholder={isGenerating ? 'Generating…' : 'What would you like to build?'}
              value={inputValue}
              disabled={isGenerating}
              onChange={e => setInputValue(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSendMessage();
                }
              }}
            />
            <div className="flex items-center justify-between mt-2 px-1">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setIsFigmaModalOpen(true)}
                  disabled={isGenerating}
                  className={cn(
                    'flex items-center gap-1.5 text-[10px] font-black uppercase text-foreground-tertiary hover:text-foreground-primary transition-colors bg-background px-2 py-1 rounded border border-border disabled:opacity-40',
                    attachedFigmaFrames.length > 0 && 'text-primary border-primary/30 bg-primary/5'
                  )}
                >
                  <Figma className="w-3 h-3" />
                  {attachedFigmaFrames.length > 0 ? `${attachedFigmaFrames.length} Linked` : 'Figma'}
                </button>

                {previewError && !isGenerating && (
                  <button
                    onClick={handleFixErrors}
                    className="flex items-center gap-1.5 text-[10px] font-black uppercase text-red-500 hover:text-red-600 transition-colors bg-red-500/5 hover:bg-red-500/10 px-2 py-1 rounded border border-red-500/30"
                  >
                    <AlertCircle className="w-3 h-3" />
                    Fix Error
                  </button>
                )}
              </div>

              {isGenerating ? (
                <button
                  onClick={async () => {
                    // Abort the generation
                    abort();

                    // Calculate duration
                    const duration = generationStartTimeRef.current
                      ? Date.now() - generationStartTimeRef.current
                      : 0;

                    // Get current generation message to extract fileActions
                    const currentGenMsg = messagesRef.current.find(m => m.type === 'generation' && !m.isComplete);
                    const currentFileActions = currentGenMsg?.fileActions ?? [];
                    const currentSandpackFiles = sandpackFiles;

                    // Update UI
                    setMessages(prev => {
                      // Mark the in-progress generation message as incomplete (not complete!)
                      return prev.map(m =>
                        m.type === 'generation' && !m.isComplete
                          ? { ...m, isComplete: true, status: 'incomplete' as const, durationMs: duration }
                          : m
                      );
                    });

                    // Save current state to database
                    let genId = currentGenerationIdRef.current;

                    try {
                      const { supabase } = await import('../lib/supabase');
                      const { data: { session } } = await supabase.auth.getSession();
                      const token = session?.access_token;
                      const isUUID = /^[0-9a-f-]{36}$/.test(id ?? '');
                      if (isUUID && token) {
                        // Deduplicate build steps by label
                        const stoppedSteps = allStepsRef.current
                          .filter((step, index, arr) =>
                            arr.findIndex(s => s.label === step.label) === index
                          );

                        // Use only the files that actually had file events (currentFileActions)
                        // If no file events were received yet, save with empty arrays
                        const filesCreated = currentFileActions.map((fa: any) => fa.path);

                        // Get the last user message to use as prompt
                        const lastUser = messagesRef.current.slice().reverse().find(m => m.role === 'user');
                        const prompt = lastUser?.content ?? '';

                        // If genId is null, create the generation entry first (race condition - stopped before 'start' handler completed)
                        if (!genId) {
                          const createResponse = await fetch(`${API_URL}/api/projects/${id}/generations`, {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                            body: JSON.stringify({
                              prompt,
                              pipeline: 'quick',
                              status: 'incomplete',
                              files_created: filesCreated,
                              file_actions: currentFileActions,
                              sandpack_files: currentSandpackFiles,
                              build_steps: stoppedSteps,
                              duration_ms: duration
                            })
                          });

                          if (!createResponse.ok) {
                            throw new Error(`HTTP ${createResponse.status}: ${await createResponse.text()}`);
                          }

                          const { generation } = await createResponse.json();
                          genId = generation.id;
                          currentGenerationIdRef.current = genId;
                        } else {
                          // Update existing generation
                          const response = await fetch(`${API_URL}/api/projects/${id}/generations/${genId}`, {
                            method: 'PATCH',
                            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                            body: JSON.stringify({
                              status: 'incomplete',
                              files_created: filesCreated,
                              file_actions: currentFileActions,
                              sandpack_files: currentSandpackFiles,
                              build_steps: stoppedSteps,
                              duration_ms: duration
                            })
                          });

                          if (!response.ok) {
                            throw new Error(`HTTP ${response.status}: ${await response.text()}`);
                          }
                        }

                        addToast('info', 'Generation Stopped', 'Your progress has been saved.');
                      }
                    } catch (err) {
                      console.error('Failed to save stopped generation:', err);
                      addToast('warning', 'Generation Stopped', 'Progress may not have been saved.');
                    }

                    // Clear generation tracking refs
                    currentGenerationIdRef.current = null;
                    generationStartTimeRef.current = null;
                  }}
                  className="flex items-center gap-1 bg-red-500/10 hover:bg-red-500/20 text-red-500 border border-red-500/30 text-[10px] font-black uppercase px-2 py-1.5 rounded-lg transition-all"
                >
                  <Square className="w-3 h-3" /> Stop
                </button>
              ) : (
                <button
                  disabled={!inputValue.trim() && attachedFigmaFrames.length === 0}
                  onClick={handleSendMessage}
                  className="bg-primary hover:bg-primary-hover disabled:opacity-50 text-white p-1.5 rounded-lg transition-all"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ── Resizer (Desktop) ── */}
      <div
        style={{ display: isPreviewFullscreen ? 'none' : undefined }}
        className={cn(
          'hidden md:flex items-center justify-center w-2 shrink-0 cursor-col-resize group z-50',
          'bg-border hover:bg-primary/40 transition-colors duration-150',
          isResizing && 'bg-primary/40'
        )}
        onMouseDown={handleMouseDown}
      >
        <div className={cn(
          'w-0.5 h-12 rounded-full transition-all duration-150',
          'bg-border group-hover:bg-primary',
          isResizing && 'bg-primary h-16'
        )} />
      </div>

      {/* ── Editor / Preview Panel ── */}
      <div
        className={cn(
          'flex-1 min-h-0 flex flex-col bg-background-elevated/5 relative overflow-hidden',
          activeTab === 'editor' ? 'flex' : 'hidden md:flex',
          isResizing && 'pointer-events-none select-none',
          isPreviewFullscreen && 'flex w-full'
        )}
      >
        {/* Panel Header */}
        <div className="h-14 flex items-center justify-between px-4 border-b border-border bg-background shrink-0">
          <div className={cn("flex h-full", isPreviewFullscreen && "hidden")}>
            {(['preview', 'code'] as const).map(tab => (
              <button
                key={tab}
                onClick={() => setActiveEditorTab(tab)}
                className={cn(
                  'px-4 md:px-6 flex items-center gap-2 text-[10px] font-black uppercase tracking-widest transition-all relative',
                  activeEditorTab === tab ? 'text-primary' : 'text-foreground-secondary hover:text-foreground-primary'
                )}
              >
                {tab === 'preview' ? <Eye className="w-4 h-4" /> : <Code2 className="w-4 h-4" />}
                <span className="hidden sm:inline">{tab}</span>
                {activeEditorTab === tab && <div className="absolute bottom-0 left-0 w-full h-0.5 bg-primary" />}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3 ml-auto">
            {!isPreviewFullscreen && (
              <>
                <button
                  onClick={() => setIsHistoryOpen(v => !v)}
                  title="Version history"
                  className={cn(
                    'p-2 rounded-lg transition-colors border',
                    isHistoryOpen ? 'bg-primary/10 border-primary text-primary' : 'text-foreground-tertiary border-transparent hover:bg-background-card'
                  )}
                >
                  <Clock className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setIsTerminalOpen(v => !v)}
                  className={cn(
                    'p-2 rounded-lg transition-colors border',
                    isTerminalOpen ? 'bg-primary/10 border-primary text-primary' : 'text-foreground-tertiary border-transparent hover:bg-background-card'
                  )}
                >
                  <TerminalIcon className="w-4 h-4" />
                </button>
              </>
            )}

            {activeEditorTab === 'preview' && (
              <div className="hidden sm:flex items-center gap-1 bg-background-card p-1 rounded-lg border border-border">
                {(['mobile', 'tablet', 'desktop'] as const).map(v => (
                  <button
                    key={v}
                    onClick={() => setViewportSize(v)}
                    className={cn(
                      'p-1.5 rounded transition-colors',
                      viewportSize === v ? 'bg-primary text-white shadow-md' : 'hover:bg-background text-foreground-tertiary'
                    )}
                  >
                    {v === 'mobile' ? <Smartphone className="w-3.5 h-3.5" /> : v === 'tablet' ? <Tablet className="w-3.5 h-3.5" /> : <Monitor className="w-3.5 h-3.5" />}
                  </button>
                ))}
              </div>
            )}

            {!isPreviewFullscreen && (
              <>
                <button
                  disabled={!sandpackFiles}
                  title="Download all files as zip"
                  onClick={async () => {
                    if (!sandpackFiles) return;
                    const zip = new JSZip();
                    for (const [filePath, { code }] of Object.entries(sandpackFiles)) {
                      zip.file(filePath.replace(/^\//, ''), code);
                    }
                    const blob = await zip.generateAsync({ type: 'blob' });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = `${projectName.replace(/\s+/g, '-').toLowerCase()}.zip`;
                    a.click();
                    URL.revokeObjectURL(url);
                  }}
                  className="p-2 hover:bg-background-card rounded-lg text-foreground-tertiary disabled:opacity-40"
                >
                  <Download className="w-4 h-4" />
                </button>
                {isAutoSynced ? (
                  <div
                    title="Auto-synced to GitHub"
                    className="flex items-center gap-1.5 px-2 py-1.5 rounded-lg bg-success/10 text-success border border-success/20"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span className="text-[10px] font-black uppercase tracking-wider">Synced</span>
                  </div>
                ) : (
                  <button
                    disabled={!sandpackFiles || isGithubPushing}
                    onClick={handleGithubPush}
                    title={isGithubPushing ? 'Pushing to GitHub...' : 'Push to GitHub'}
                    className="p-2 hover:bg-background-card rounded-lg text-foreground-tertiary disabled:opacity-40"
                  >
                    {isGithubPushing ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <GitBranch className="w-4 h-4" />
                    )}
                  </button>
                )}
              </>
            )}

            <button
              disabled={!sandpackFiles}
              onClick={togglePreviewFullscreen}
              title={isPreviewFullscreen ? 'Exit fullscreen' : 'Fullscreen preview'}
              className="p-2 hover:bg-background-card rounded-lg disabled:opacity-40 text-foreground-tertiary"
            >
              {isPreviewFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Panel Content */}
        <div className="flex-1 min-h-0 relative flex flex-col overflow-hidden">

          {/* ── Preview (always mounted — prevents Sandpack restart on tab toggle) ── */}
          <div className={cn('flex-1 min-h-0 flex flex-col overflow-hidden', activeEditorTab !== 'preview' && 'hidden')}>
            {sandpackFiles ? (
              <SandpackPreview
                files={sandpackFiles}
                viewportSize={viewportSize}
                showEditor={false}
                className="flex-1"
                onError={(error) => setPreviewError(error)}
              />
            ) : (
              <SandpackEmptyState />
            )}
          </div>

          {/* ── Code / file explorer (always mounted) ── */}
          <div className={cn('flex-1 min-h-0 flex flex-col overflow-hidden', activeEditorTab !== 'code' && 'hidden')}>
            <div className="flex-1 flex flex-col overflow-hidden">
              {!hasCode ? (
                <div className="flex-1 flex flex-col items-center justify-center text-center p-12">
                  <div className="p-6 bg-foreground-tertiary/5 rounded-3xl text-foreground-tertiary/30 mb-6">
                    <FileCode className="w-20 h-20" />
                  </div>
                  <h3 className="text-xl font-bold mb-2">Generated code will appear here</h3>
                  <p className="text-sm text-foreground-tertiary max-w-sm">
                    Clean, production-ready TSX code follows your design instructions automatically.
                  </p>
                </div>
              ) : (
                <div className="flex-1 min-h-0 flex overflow-hidden">
                  {/* File explorer sidebar */}
                  <div className="w-52 sm:w-60 border-r border-border bg-background flex flex-col shrink-0 min-h-0">
                    {/* Explorer header */}
                    <div className="px-3 py-2 flex items-center justify-between text-[10px] font-black uppercase tracking-widest text-foreground-tertiary">
                      <span>Explorer</span>
                      <div className="flex items-center gap-0.5">
                        <button
                          onClick={() => { setIsSearchOpen(v => !v); if (isSearchOpen) setSearchQuery(''); }}
                          title="Search files"
                          className={cn(
                            'p-1 rounded hover:bg-background-elevated transition-colors',
                            isSearchOpen && 'text-primary bg-primary/10'
                          )}
                        >
                          <Search className="w-3 h-3" />
                        </button>
                        <button
                          onClick={handleCollapseAll}
                          title="Collapse all folders"
                          className="p-1 rounded hover:bg-background-elevated transition-colors"
                        >
                          <ChevronsUpDown className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                    {/* Search input */}
                    {isSearchOpen && (
                      <div className="px-3 pb-2">
                        <input
                          type="text"
                          value={searchQuery}
                          onChange={e => setSearchQuery(e.target.value)}
                          placeholder="Search in files…"
                          autoFocus
                          className="w-full bg-background border border-border rounded px-2 py-1 text-xs font-mono focus:outline-none focus:border-primary/50 text-foreground-primary placeholder:text-foreground-tertiary"
                        />
                      </div>
                    )}
                    <div className="flex-1 min-h-0 overflow-y-auto py-1 scrollbar-thin">
                      {searchQuery.trim()
                        ? renderFileTree(searchFileContent(sandpackFiles, searchQuery.trim()))
                        : renderFileTree(sortTree(fileTree))
                      }
                    </div>
                  </div>

                  {/* Code viewer (tabs + editable textarea) */}
                  {(() => {
                    // Look up actual content from sandpackFiles first (source of truth)
                    const fileContent = selectedFile
                      ? (selectedFile.fullPath && sandpackFiles
                          ? (sandpackFiles[selectedFile.fullPath]?.code
                              ?? sandpackFiles[selectedFile.fullPath.replace(/^\//, '')]?.code
                              ?? selectedFile.content
                              ?? '')
                          : selectedFile.content ?? '')
                      : '';
                    return (
                      <div className="flex-1 flex flex-col bg-background overflow-hidden">
                        {/* File tabs bar */}
                        <div className="flex items-center overflow-x-auto scrollbar-none border-b border-border bg-background shrink-0 min-h-[36px]">
                          {openFiles.length === 0 ? (
                            <span className="px-4 text-[10px] text-foreground-tertiary italic">Select a file to open</span>
                          ) : openFiles.map(file => (
                            <button
                              key={file.fullPath}
                              onClick={() => setActiveFilePath(file.fullPath ?? null)}
                              className={cn(
                                'flex items-center gap-1.5 px-3 h-9 border-r border-border shrink-0 group/tab text-xs font-mono transition-colors',
                                activeFilePath === file.fullPath
                                  ? 'bg-background-elevated text-foreground-primary border-b-2 border-b-primary'
                                  : 'text-foreground-tertiary hover:text-foreground-primary hover:bg-background-elevated/50'
                              )}
                            >
                              <span className="truncate max-w-[120px]">{file.name}</span>
                              <span
                                role="button"
                                onClick={(e) => closeFile(file.fullPath!, e as any)}
                                className={cn(
                                  'p-0.5 rounded transition-all',
                                  'opacity-0 group-hover/tab:opacity-100',
                                  'hover:bg-error/20 hover:text-error text-foreground-tertiary'
                                )}
                              >
                                <X className="w-2.5 h-2.5" />
                              </span>
                            </button>
                          ))}
                          {/* Copy button (right-aligned) */}
                          {selectedFile && (
                            <div className="ml-auto pr-2 shrink-0">
                              <button
                                onClick={() => {
                                  if (fileContent) {
                                    navigator.clipboard.writeText(fileContent);
                                    setCodeCopied(true);
                                    setTimeout(() => setCodeCopied(false), 2000);
                                  }
                                }}
                                title="Copy file content"
                                className="p-1.5 hover:bg-background-elevated rounded-md transition-colors text-foreground-tertiary hover:text-foreground-primary"
                              >
                                {codeCopied
                                  ? <Check className="w-3.5 h-3.5 text-success" />
                                  : <Copy className="w-3.5 h-3.5" />
                                }
                              </button>
                            </div>
                          )}
                        </div>
                        {/* Editable code area */}
                        <textarea
                          className="flex-1 overflow-auto p-4 md:p-6 font-mono text-xs md:text-sm leading-relaxed text-foreground-primary bg-transparent resize-none outline-none selection:bg-primary/30 scrollbar-thin"
                          value={fileContent || (selectedFile ? '' : '// Select a file from the explorer')}
                          placeholder={selectedFile ? '' : '// Select a file from the explorer'}
                          spellCheck={false}
                          readOnly={!selectedFile}
                          onChange={e => {
                            if (selectedFile?.fullPath) {
                              updateFileContent(selectedFile.fullPath, e.target.value);
                            }
                          }}
                        />
                      </div>
                    );
                  })()}
                </div>
              )}
            </div>
          </div>

          {/* Terminal */}
          <Terminal
            isOpen={isTerminalOpen}
            onClose={() => setIsTerminalOpen(false)}
            logs={terminalLogs}
          />

          {/* Version History */}
          <VersionHistoryPanel
            projectId={id ?? ''}
            isOpen={isHistoryOpen}
            onClose={() => setIsHistoryOpen(false)}
            onRestore={handleRestoreVersion}
          />
        </div>
      </div>

      <FigmaImportModal
        isOpen={isFigmaModalOpen}
        onClose={() => setIsFigmaModalOpen(false)}
        onFinalize={(ids, fileKey) => { setAttachedFigmaFrames(ids); setAttachedFigmaFileKey(fileKey); }}
        initialSelection={attachedFigmaFrames}
        initialFileKey={attachedFigmaFileKey}
      />
    </div>
  );
};

export default ProjectDetails;
