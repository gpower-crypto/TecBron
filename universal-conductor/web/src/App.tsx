import React, { useState, useEffect } from 'react';
import { InputHub } from './components/InputHub';
import { ChatInterface } from './components/ChatInterface';
import type { AppPhase, FigmaNode, Message } from './types';
import { Activity } from 'lucide-react';

// Mock Figma Skeleton Data
const MOCK_NODES: FigmaNode[] = [
  {
    id: 'root',
    name: 'E-Commerce Dashboard V2',
    type: 'FRAME',
    status: 'analyzed',
    children: [
      { id: '1', name: 'Sidebar Navigation', type: 'COMPONENT', status: 'analyzed' },
      {
        id: '2',
        name: 'Analytics Overview',
        type: 'FRAME',
        children: [
          { id: '2a', name: 'Revenue Chart', type: 'INSTANCE' },
          { id: '2b', name: 'User Growth', type: 'INSTANCE' }
        ]
      },
      { id: '3', name: 'Settings Modal', type: 'GROUP' }
    ]
  }
];

const App: React.FC = () => {
  const [phase, setPhase] = useState<AppPhase>('landing');
  const [messages, setMessages] = useState<Message[]>([]);
  const [fileKey, setFileKey] = useState<string | undefined>();
  const [initialPrompt, setInitialPrompt] = useState<string>('');

  // Transition Logic
  const handleInputComplete = async (prompt: string, figmaUrl?: string) => {
    setPhase('analyzing');

    // Create initial user message from prompt
    const initialUserMsg: Message = {
      id: 'init-user',
      role: 'user',
      content: prompt + (figmaUrl ? `\n\n**Attached Source:** \`${figmaUrl}\`` : ''),
      type: 'text',
      timestamp: Date.now()
    };

    setMessages([initialUserMsg]);

    // Extract File Key if present
    let fileKey: string | undefined;
    if (figmaUrl) {
      // Handle potential multiple URLs or single URL
      const firstUrl = figmaUrl.split('\n')[0];
      const match = firstUrl.match(/(?:file|design)\/([a-zA-Z0-9]+)/);
      if (match) fileKey = match[1];
    }

    try {
      if (fileKey) {
        // Trigger Ingestion
        await fetch('http://localhost:3001/api/ingest', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ fileKey })

        });
      }

      // Simulate analysis delay (or wait for ingestion to finish above)
      // In a real scenario, we'd wait for the 'ingest' call which we await above.
      // We add a small artificial delay for UX smoothness if ingestion was instant (cached).
      await new Promise(resolve => setTimeout(resolve, 1500));

      setPhase('interview');

      // Determine response based on input type - Ask first interview question directly
      const responseContent = fileKey
        ? "Analysis complete. I've ingested the design topology. I see a structure resembling a dashboard application.\n\n**Question 1:** What type of application are you building?"
        : `I've analyzed your request for: "${prompt}".\n\n**Question 1:** What scope are you targeting?`;

      // Initial Agent Message with clickable options
      const initialAgentMsg: Message = {
        id: 'init-agent',
        role: 'agent',
        type: 'text',
        content: responseContent,
        options: fileKey ? [
          { id: 'ecom', label: 'E-commerce Store', value: 'ecommerce' },
          { id: 'dash', label: 'Dashboard/Admin Panel', value: 'dashboard' },
          { id: 'blog', label: 'Blog/Content Site', value: 'blog' },
          { id: 'saas', label: 'SaaS Application', value: 'saas' },
        ] : [
          { id: 'frontend', label: 'Frontend Only', value: 'frontend' },
          { id: 'fullstack', label: 'Full-stack', value: 'fullstack' },
          { id: 'backend', label: 'Backend API Only', value: 'backend' }
        ],
        timestamp: Date.now()
      };

      setMessages(prev => [...prev, initialAgentMsg]);

    } catch (error) {
      console.error("Analysis failed", error);
      // Fallback to error state or retry
    }
  };

  const handlePlanAction = (action: 'approve' | 'reject') => {
    if (action === 'approve') {
      const confirmMsg: Message = {
        id: Date.now().toString(),
        role: 'agent',
        type: 'text',
        content: "Excellent. Initializing the engine. Generating boilerplate, configuring Next.js environment, and syncing assets...",
        timestamp: Date.now()
      }
      setMessages(prev => [...prev, confirmMsg]);
    } else {
      const rejectMsg: Message = {
        id: Date.now().toString(),
        role: 'agent',
        type: 'text',
        content: "Understood. Please describe the specific changes you'd like to make to the stack or flow.",
        timestamp: Date.now()
      }
      setMessages(prev => [...prev, rejectMsg]);
    }
  }

  return (
    <div className="relative w-full h-screen font-sans selection:bg-indigo-500/30 selection:text-white">
      {/* Background Mesh */}
      <div className="mesh-bg" />

      {/* Header (Icon Only) */}
      <header className="fixed top-0 left-0 p-4 z-50 flex items-center gap-3">
        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg shadow-indigo-500/20 cursor-pointer hover:scale-105 transition-transform duration-300">
          <Activity size={16} className="text-white" />
        </div>
      </header>

      {/* Main Content Area */}
      <main className="w-full h-full flex flex-col items-center justify-center relative z-10">

        {/* Phase 0: Input Hub */}
        {phase === 'landing' && (
          <InputHub onComplete={handleInputComplete} />
        )}

        {/* Phase 0.5: Analysis Loader */}
        {phase === 'analyzing' && (
          <div className="flex flex-col items-center gap-6 animate-fade-in-up">
            <div className="relative w-24 h-24">
              <div className="absolute inset-0 border-4 border-indigo-500/20 rounded-full"></div>
              <div className="absolute inset-0 border-t-4 border-indigo-500 rounded-full animate-spin"></div>
              <div className="absolute inset-0 flex items-center justify-center">
                <Activity size={32} className="text-white animate-pulse" />
              </div>
            </div>
            <div className="text-center space-y-2">
              <h2 className="text-2xl font-display font-semibold text-white">
                {messages[0]?.content.includes('Attached Source') ? 'Ingesting Design Topology' : 'Architecting Solution'}
              </h2>
              <p className="text-slate-500 font-mono text-sm">
                {messages[0]?.content.includes('Attached Source') ? 'Parsing node hierarchy...' : 'Analyzing requirements...'}
              </p>
            </div>
          </div>
        )}

        {/* Phase 1 & 2: Chat Interface */}
        {(phase === 'interview' || phase === 'planning') && (
          <div className="w-full h-full pt-16 pb-0 md:px-20 transition-all duration-700 flex">
            <div className="w-full h-full max-w-4xl mx-auto">
              <ChatInterface
                initialMessages={messages}
                className="h-full"
                onPlanAction={handlePlanAction}
              />
            </div>
          </div>
        )}

      </main>

      {/* Connecting Animation Stream (Visual Cue during analyzing) */}
      {phase === 'analyzing' && (
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          <div className="absolute top-1/2 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-indigo-500 to-transparent animate-stream opacity-50" />
        </div>
      )}

    </div>
  );
};

export default App;
