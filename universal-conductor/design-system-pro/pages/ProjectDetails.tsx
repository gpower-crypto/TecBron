
import React, { useState, useEffect, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import { 
  ArrowLeft, MoreHorizontal, Eye, Code2, Monitor, Smartphone, Tablet, 
  Download, ExternalLink, FileCode, Folder, 
  Figma, Send, Sparkles, Copy, Layout, Database, MonitorPlay, X,
  Terminal as TerminalIcon, Box
} from 'lucide-react';
import { cn } from '../lib/utils';
import { useToast } from '../context/ToastContext';
import { ChatMessageData } from '../components/chat/types';
import TextMessage from '../components/chat/TextMessage';
import QuestionMessage from '../components/chat/QuestionMessage';
import PlanMessage from '../components/chat/PlanMessage';
import GenerationMessage from '../components/chat/GenerationMessage';
import { Skeleton } from '../components/ui/Skeleton';
import FigmaImportModal from '../components/shared/FigmaImportModal';
import Badge from '../components/ui/Badge';
import Terminal from '../components/workspace/Terminal';

// --- Types for mock data ---
interface FileItem {
  name: string;
  type: 'file' | 'folder';
  children?: FileItem[];
  content?: string;
  isOpen?: boolean;
}

const mockFileTree: FileItem[] = [
  {
    name: 'src',
    type: 'folder',
    isOpen: true,
    children: [
      {
        name: 'components',
        type: 'folder',
        isOpen: true,
        children: [
          { name: 'Dashboard.tsx', type: 'file', content: 'import React from "react";\nimport { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from "recharts";\n\nexport const Dashboard = () => {\n  const data = [\n    { name: "Page A", uv: 4000, pv: 2400 },\n    { name: "Page B", uv: 3000, pv: 1398 },\n  ];\n\n  return (\n    <div className="p-8 space-y-8">\n      <h1 className="text-3xl font-black">E-commerce Analytics</h1>\n      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">\n        <StatCard title="Total Revenue" value="$45,231.89" trend="+20.1%" />\n        <StatCard title="Subscriptions" value="+2,350" trend="+180.1%" />\n        <StatCard title="Active Now" value="+573" trend="+201" />\n      </div>\n      <div className="bg-background-card p-6 rounded-2xl border border-border shadow-sm">\n        <BarChart width={600} height={300} data={data}>\n          <CartesianGrid strokeDasharray="3 3" />\n          <XAxis dataKey="name" />\n          <YAxis />\n          <Tooltip />\n          <Legend />\n          <Bar dataKey="pv" fill="#3B82F6" />\n          <Bar dataKey="uv" fill="#22C55E" />\n        </BarChart>\n      </div>\n    </div>\n  );\n};' },
          { name: 'Sidebar.tsx', type: 'file', content: 'export const Sidebar = () => {\n  return <aside className="w-64 border-r border-border bg-background-card">Sidebar Content</aside>;\n};' }
        ]
      },
      { name: 'App.tsx', type: 'file', content: 'import { Dashboard } from "./components/Dashboard";\n\nfunction App() {\n  return <Dashboard />;\n}' }
    ]
  },
  { name: 'tailwind.config.js', type: 'file', content: 'module.exports = { theme: { extend: { colors: { primary: "#3B82F6" } } } };' },
  { name: 'package.json', type: 'file', content: '{\n  "dependencies": {\n    "recharts": "^2.1.12",\n    "lucide-react": "^0.263.1"\n  }\n}' }
];

const ProjectDetails: React.FC = () => {
  const { id } = useParams();
  const { addToast } = useToast();

  // --- UI Layout State ---
  const [splitWidth, setSplitWidth] = useState(40);
  const [isResizing, setIsResizing] = useState(false);
  const [activeTab, setActiveTab] = useState<'chat' | 'editor'>('chat'); // Mobile only
  const [activeEditorTab, setActiveEditorTab] = useState<'preview' | 'code'>('preview');
  const [viewportSize, setViewportSize] = useState<'mobile' | 'tablet' | 'desktop'>('desktop');
  const [isPageLoading, setIsPageLoading] = useState(true);
  const [isTerminalOpen, setIsTerminalOpen] = useState(false);
  
  // --- Chat Conversation State ---
  const [messages, setMessages] = useState<ChatMessageData[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [selectedFile, setSelectedFile] = useState<FileItem | null>(null);
  const [isFigmaModalOpen, setIsFigmaModalOpen] = useState(false);
  const [attachedFigmaFrames, setAttachedFigmaFrames] = useState<string[]>([]);

  // --- Mock Logs ---
  const [logs] = useState([
    { id: '1', timestamp: new Date(), level: 'info' as const, message: 'Project initialized with React 19 template' },
    { id: '2', timestamp: new Date(), level: 'info' as const, message: 'Tailwind JIT engine started' },
    { id: '3', timestamp: new Date(), level: 'success' as const, message: 'App.tsx compilation successful' },
  ]);

  // --- Refs ---
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Initial loading
    const timer = setTimeout(() => {
      setMessages([
        {
          id: '1',
          role: 'user',
          type: 'text',
          content: "Build an e-commerce dashboard with product management and analytics",
          timestamp: new Date(Date.now() - 1000 * 60 * 5)
        },
        {
          id: '2',
          role: 'assistant',
          type: 'text',
          content: "I'll help you build this. Let me understand your requirements better to create the perfect design system and architecture.",
          timestamp: new Date(Date.now() - 1000 * 60 * 4)
        },
        {
          id: '3',
          role: 'assistant',
          type: 'question',
          content: "What type of project is this?",
          timestamp: new Date(Date.now() - 1000 * 60 * 3),
          questionType: 'single-select',
          options: [
            { id: 'frontend', label: 'Frontend Only', description: 'React + UI components', icon: Layout },
            { id: 'fullstack', label: 'Full-Stack', description: 'React + Node.js API', icon: Database },
            { id: 'landing', label: 'Landing Page', description: 'Static marketing site', icon: MonitorPlay }
          ],
          selectedValue: 'frontend',
          isSubmitted: true
        },
        {
          id: '4',
          role: 'assistant',
          type: 'generation',
          content: '',
          timestamp: new Date(Date.now() - 20000),
          isComplete: true,
          progress: 100,
          steps: [
            { id: 's1', label: 'Analyzing design tokens...', status: 'completed' },
            { id: 's2', label: 'Creating component structure...', status: 'completed' },
            { id: 's3', label: 'Building Dashboard components...', status: 'completed' }
          ]
        },
        {
          id: '5',
          role: 'assistant',
          type: 'text',
          content: "Project generated! Explore code or preview.",
          timestamp: new Date()
        }
      ]);
      setSelectedFile(mockFileTree[0].children?.[0].children?.[0] || null);
      setIsPageLoading(false);
    }, 1000);
    return () => clearTimeout(timer);
  }, []);

  // --- Resizing Logic ---
  const handleMouseDown = () => setIsResizing(true);
  
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isResizing) return;
      const newWidth = (e.clientX / window.innerWidth) * 100;
      if (newWidth > 20 && newWidth < 80) setSplitWidth(newWidth);
    };
    const handleMouseUp = () => setIsResizing(false);
    if (isResizing) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
      document.body.style.cursor = 'col-resize';
    } else {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      document.body.style.cursor = '';
    }
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isResizing]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSendMessage = () => {
    if (!inputValue.trim() && attachedFigmaFrames.length === 0) return;
    
    let content = inputValue;
    if (attachedFigmaFrames.length > 0) {
      content += `\n[Figma Context: ${attachedFigmaFrames.length} frames attached]`;
    }

    const newMessage: ChatMessageData = {
      id: Date.now().toString(),
      role: 'user',
      type: 'text',
      content,
      timestamp: new Date()
    };
    setMessages(prev => [...prev, newMessage]);
    setInputValue('');
    setAttachedFigmaFrames([]);
  };

  const renderFileTree = (items: FileItem[], level = 0) => {
    return items.map((item, idx) => (
      <div key={`${item.name}-${idx}`} className="select-none">
        <div 
          className={cn(
            "flex items-center gap-2 py-1.5 px-2 cursor-pointer hover:bg-background-elevated rounded text-xs transition-colors group",
            selectedFile?.name === item.name && item.type === 'file' && "bg-primary/10 text-primary"
          )}
          style={{ paddingLeft: `${(level + 1) * 12}px` }}
          onClick={() => {
            if (item.type === 'file') setSelectedFile(item);
            else {
              item.isOpen = !item.isOpen;
              setMessages([...messages]); // Force re-render
            }
          }}
        >
          {item.type === 'folder' ? (
            <Folder className={cn("w-3.5 h-3.5", item.isOpen ? "text-primary" : "text-foreground-tertiary")} />
          ) : (
            <FileCode className="w-3.5 h-3.5 text-foreground-tertiary" />
          )}
          <span className="truncate flex-1 font-medium">{item.name}</span>
        </div>
        {item.type === 'folder' && item.isOpen && item.children && (
          <div>{renderFileTree(item.children, level + 1)}</div>
        )}
      </div>
    ));
  };

  const hasCode = messages.some(m => m.type === 'generation' && m.isComplete);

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
             <Skeleton className="h-24 w-full" />
          </div>
          <div className="flex-1 p-8 bg-background-elevated/5">
            <Skeleton className="h-full w-full" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col md:flex-row h-[calc(100vh-64px)] md:h-screen w-full overflow-hidden bg-background text-foreground-primary">
      
      {/* Mobile Tab Switcher */}
      <div className="md:hidden flex h-12 border-b border-border bg-background-card shrink-0">
        <button 
          onClick={() => setActiveTab('chat')}
          className={cn(
            "flex-1 flex items-center justify-center gap-2 text-xs font-black uppercase tracking-widest transition-all relative",
            activeTab === 'chat' ? "text-primary bg-primary/5" : "text-foreground-tertiary"
          )}
        >
          Workspace
          {activeTab === 'chat' && <div className="absolute bottom-0 left-0 w-full h-0.5 bg-primary" />}
        </button>
        <button 
          onClick={() => setActiveTab('editor')}
          className={cn(
            "flex-1 flex items-center justify-center gap-2 text-xs font-black uppercase tracking-widest transition-all relative",
            activeTab === 'editor' ? "text-primary bg-primary/5" : "text-foreground-tertiary"
          )}
        >
          Preview & Code
          {activeTab === 'editor' && <div className="absolute bottom-0 left-0 w-full h-0.5 bg-primary" />}
        </button>
      </div>

      {/* --- Chat Panel --- */}
      <div 
        className={cn(
          "flex flex-col border-r border-border bg-background transition-all duration-300 relative z-10",
          "w-full h-full", // mobile
          "md:h-screen", // desktop
          activeTab === 'chat' ? "block" : "hidden md:flex"
        )}
        style={{ width: viewportSize === 'desktop' ? `${splitWidth}%` : 'auto', minWidth: '350px' }}
      >
        <div className="h-14 flex items-center justify-between px-4 border-b border-border bg-background shrink-0">
          <div className="flex items-center gap-3">
            <Link to="/dashboard" className="p-1.5 hover:bg-background-elevated rounded-lg text-foreground-tertiary">
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div className="flex flex-col">
              <span className="text-sm font-bold truncate">E-commerce Admin</span>
              <div className="flex items-center gap-1.5">
                <Badge variant={hasCode ? "success" : "pulse"} className="scale-75 origin-left">
                  {hasCode ? "Ready" : "Idle"}
                </Badge>
              </div>
            </div>
          </div>
          <button className="p-2 hover:bg-background-elevated rounded-lg text-foreground-tertiary">
            <MoreHorizontal className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-8 scrollbar-thin bg-background/50">
          {messages.length === 0 ? (
             <div className="h-full flex flex-col items-center justify-center text-center p-8 space-y-4 animate-in fade-in duration-700">
                <div className="p-4 bg-primary/10 rounded-full text-primary">
                  <Sparkles className="w-8 h-8" />
                </div>
                <div>
                  <h3 className="text-lg font-bold">New Workspace</h3>
                  <p className="text-sm text-foreground-tertiary max-w-xs">Start a conversation with our agent to build your software infrastructure.</p>
                </div>
             </div>
          ) : (
            <>
              {messages.map((msg) => {
                if (msg.type === 'text') return <TextMessage key={msg.id} message={msg} />;
                if (msg.type === 'question') return <QuestionMessage key={msg.id} message={msg} onAnswer={() => {}} />;
                if (msg.type === 'plan') return <PlanMessage key={msg.id} message={msg} onApprove={() => {}} />;
                if (msg.type === 'generation') return <GenerationMessage key={msg.id} message={msg} />;
                return null;
              })}
              <div ref={messagesEndRef} />
            </>
          )}
        </div>

        <div className="p-4 bg-background border-t border-border">
          <div className="relative bg-background-card border border-border rounded-xl focus-within:border-primary/50 transition-all p-2 shadow-sm">
            {attachedFigmaFrames.length > 0 && (
              <div className="px-2 pt-1 pb-2 flex flex-wrap gap-2 animate-in fade-in slide-in-from-top-1">
                {attachedFigmaFrames.map(id => (
                  <div key={id} className="flex items-center gap-1.5 bg-primary/10 border border-primary/20 text-primary text-[10px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded-md">
                    <Layout className="w-2.5 h-2.5" /> Frame_{id}
                    <button onClick={() => setAttachedFigmaFrames(prev => prev.filter(f => f !== id))} className="p-0.5 hover:bg-primary/20 rounded">
                      <X className="w-2 h-2" />
                    </button>
                  </div>
                ))}
              </div>
            )}
            <textarea
              className="w-full bg-transparent border-none focus:ring-0 text-sm p-2 resize-none max-h-40 min-h-[44px]"
              placeholder="What would you like to build?"
              rows={1}
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && (e.preventDefault(), handleSendMessage())}
            />
            <div className="flex items-center justify-between mt-2 px-1">
              <button 
                 onClick={() => setIsFigmaModalOpen(true)}
                 className={cn(
                   "flex items-center gap-1.5 text-[10px] font-black uppercase text-foreground-tertiary hover:text-foreground-primary transition-colors bg-background px-2 py-1 rounded border border-border",
                   attachedFigmaFrames.length > 0 && "text-primary border-primary/30 bg-primary/5"
                 )}
              >
                <Figma className="w-3 h-3" /> {attachedFigmaFrames.length > 0 ? `${attachedFigmaFrames.length} Linked` : 'Figma'}
              </button>
              <button 
                disabled={!inputValue.trim() && attachedFigmaFrames.length === 0}
                onClick={handleSendMessage}
                className="bg-primary hover:bg-primary-hover disabled:opacity-50 text-white p-1.5 rounded-lg transition-all"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* --- Resizer Handle (Desktop Only) --- */}
      <div 
        className="hidden md:block w-1 cursor-col-resize hover:bg-primary/30 transition-colors bg-border relative z-50" 
        onMouseDown={handleMouseDown}
      >
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-1.5 h-10 bg-border rounded-full border border-background shadow-sm" />
      </div>

      {/* --- Editor/Preview Panel --- */}
      <div className={cn(
        "flex-1 flex flex-col bg-background-elevated/5 relative transition-all duration-300 overflow-hidden",
        activeTab === 'editor' ? "block" : "hidden md:flex"
      )}>
        <div className="h-14 flex items-center justify-between px-4 border-b border-border bg-background shrink-0">
          <div className="flex h-full">
            {['preview', 'code'].map((tab) => (
              <button 
                key={tab}
                onClick={() => setActiveEditorTab(tab as any)}
                className={cn(
                  "px-4 md:px-6 flex items-center gap-2 text-[10px] font-black uppercase tracking-widest transition-all relative group",
                  activeEditorTab === tab ? "text-primary" : "text-foreground-secondary hover:text-foreground-primary"
                )}
              >
                {tab === 'preview' ? <Eye className="w-4 h-4" /> : <Code2 className="w-4 h-4" />} 
                <span className="hidden sm:inline">{tab}</span>
                {activeEditorTab === tab && <div className="absolute bottom-0 left-0 w-full h-0.5 bg-primary" />}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3">
            <button 
              onClick={() => setIsTerminalOpen(!isTerminalOpen)}
              className={cn(
                "p-2 rounded-lg transition-colors border",
                isTerminalOpen ? "bg-primary/10 border-primary text-primary" : "text-foreground-tertiary border-transparent hover:bg-background-card"
              )}
            >
              <TerminalIcon className="w-4 h-4" />
            </button>
            {activeEditorTab === 'preview' && (
              <div className="hidden sm:flex items-center gap-1 bg-background-card p-1 rounded-lg border border-border">
                {['mobile', 'tablet', 'desktop'].map((v) => (
                  <button 
                    key={v}
                    onClick={() => setViewportSize(v as any)}
                    className={cn("p-1.5 rounded transition-colors", viewportSize === v ? "bg-primary text-white shadow-md" : "hover:bg-background text-foreground-tertiary")}
                  >
                    {v === 'mobile' ? <Smartphone className="w-3.5 h-3.5" /> : v === 'tablet' ? <Tablet className="w-3.5 h-3.5" /> : <Monitor className="w-3.5 h-3.5" />}
                  </button>
                ))}
              </div>
            )}
            <button className="p-2 hover:bg-background-card rounded-lg text-foreground-tertiary" disabled={!hasCode}><Download className="w-4 h-4" /></button>
            <button className="p-2 hover:bg-background-card rounded-lg text-foreground-tertiary" disabled={!hasCode}><ExternalLink className="w-4 h-4" /></button>
          </div>
        </div>

        <div className="flex-1 relative flex flex-col overflow-hidden">
          {activeEditorTab === 'preview' ? (
            <div className="flex-1 bg-background-elevated/20 p-4 md:p-8 flex items-center justify-center overflow-auto scrollbar-thin">
              {!hasCode ? (
                <div className="flex flex-col items-center justify-center text-center p-12 space-y-6 border border-dashed border-border rounded-3xl max-w-md bg-background-card animate-in zoom-in-95">
                  <div className="p-6 bg-primary/5 rounded-3xl text-primary/30">
                    <MonitorPlay className="w-20 h-20" />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold mb-2 tracking-tight">Preview will appear here</h3>
                    <p className="text-sm text-foreground-secondary leading-relaxed">
                      Start building via chat to see your interactive UI components come to life in real-time.
                    </p>
                  </div>
                </div>
              ) : (
                <div className={cn(
                  "bg-white shadow-2xl rounded-xl overflow-hidden flex flex-col transition-all duration-300 h-full",
                  viewportSize === 'mobile' ? "w-[375px]" : viewportSize === 'tablet' ? "w-[768px]" : "w-full"
                )}>
                  <div className="bg-gray-100 border-b border-gray-200 px-4 py-2 flex items-center gap-4 shrink-0">
                    <div className="flex gap-1.5"><div className="w-2.5 h-2.5 rounded-full bg-red-400" /><div className="w-2.5 h-2.5 rounded-full bg-yellow-400" /><div className="w-2.5 h-2.5 rounded-full bg-green-400" /></div>
                    <div className="flex-1 bg-white rounded-md border border-gray-200 px-3 py-1 text-[10px] text-gray-400 font-mono">localhost:3000</div>
                  </div>
                  {/* PREVIEW CONTENT */}
                  <div className="flex-1 flex flex-col bg-gray-50 overflow-auto">
                    <header className="h-16 bg-white border-b border-gray-200 px-8 flex items-center justify-between shrink-0">
                      <div className="font-bold text-gray-900 flex items-center gap-2 tracking-tight"><div className="w-8 h-8 bg-blue-600 rounded-lg" /> Dashboard</div>
                      <div className="flex gap-4"><div className="w-10 h-10 bg-gray-200 rounded-full" /></div>
                    </header>
                    <main className="p-8 space-y-8 flex-1">
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                        {[1,2,3].map(i => <div key={i} className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm space-y-2"><div className="w-12 h-4 bg-gray-100 rounded" /><div className="w-24 h-8 bg-gray-200 rounded font-black text-gray-900">$24,500</div></div>)}
                      </div>
                      <div className="bg-white p-8 rounded-2xl border border-gray-200 shadow-sm h-64 flex items-center justify-center text-gray-300 font-black uppercase tracking-widest text-sm text-center">Data Visualization Canvas</div>
                    </main>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="flex-1 flex flex-col overflow-hidden">
              {!hasCode ? (
                <div className="flex-1 flex flex-col items-center justify-center text-center p-12 bg-background-elevated/5">
                  <div className="p-6 bg-foreground-tertiary/5 rounded-3xl text-foreground-tertiary/30 mb-6">
                    <FileCode className="w-20 h-20" />
                  </div>
                  <h3 className="text-xl font-bold mb-2">Generated code will appear here</h3>
                  <p className="text-sm text-foreground-tertiary max-w-sm">Clean, production-ready TSX code follows your design instructions automatically.</p>
                </div>
              ) : (
                <div className="flex-1 flex overflow-hidden">
                  <div className="w-48 sm:w-56 border-r border-border bg-background flex flex-col shrink-0">
                    <div className="p-3 border-b border-border text-[10px] font-black uppercase tracking-widest text-foreground-tertiary">File Explorer</div>
                    <div className="flex-1 overflow-y-auto p-2 scrollbar-thin">{renderFileTree(mockFileTree)}</div>
                  </div>
                  <div className="flex-1 flex flex-col bg-background">
                    <div className="h-10 flex items-center justify-between px-4 border-b border-border shrink-0">
                      <span className="text-[11px] font-mono text-foreground-secondary truncate max-w-[200px]">{selectedFile?.name}</span>
                      <button onClick={() => selectedFile && (navigator.clipboard.writeText(selectedFile.content || ''), addToast('success', 'Copied', 'Code copied to clipboard'))} className="text-[10px] font-black uppercase tracking-widest text-foreground-tertiary hover:text-foreground-primary transition-colors flex items-center gap-1.5"><Copy className="w-3 h-3" /> Copy</button>
                    </div>
                    <pre className="flex-1 overflow-auto p-4 md:p-6 font-mono text-xs md:text-sm leading-relaxed text-foreground-primary selection:bg-primary/30 scrollbar-thin">
                      <code>{selectedFile?.content || '// Select a file from the explorer'}</code>
                    </pre>
                  </div>
                </div>
              )}
            </div>
          )}
          
          {/* Terminal Integration */}
          <Terminal 
            isOpen={isTerminalOpen} 
            onClose={() => setIsTerminalOpen(false)} 
            logs={logs}
          />
        </div>
      </div>

      <FigmaImportModal 
        isOpen={isFigmaModalOpen}
        onClose={() => setIsFigmaModalOpen(false)}
        onFinalize={(ids) => setAttachedFigmaFrames(ids)}
        initialSelection={attachedFigmaFrames}
      />
    </div>
  );
};

export default ProjectDetails;
