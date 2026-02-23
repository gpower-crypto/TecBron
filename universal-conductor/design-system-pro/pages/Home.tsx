
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import HeroInput from '../components/shared/HeroInput';
import { useToast } from '../context/ToastContext';
import { supabase } from '../lib/supabase';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

const Home: React.FC = () => {
  const navigate = useNavigate();
  const { addToast } = useToast();
  const [initialPrompt, setInitialPrompt] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  const handleGenerate = async (prompt: string, figmaData?: { frames: string[]; fileKey: string }) => {
    if (isCreating) return;
    setIsCreating(true);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      const token = session?.access_token;

      // Derive a short project name from the first sentence / 60 chars
      const name = prompt.split(/[.\n]/)[0].trim().slice(0, 60) || 'New Project';

      const response = await fetch(`${API_URL}/api/projects`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({
          name,
          description: prompt,
          ...(figmaData ? {
            figma_file_key: figmaData.fileKey,
            figma_frames: figmaData.frames
          } : {})
        })
      });

      if (!response.ok) throw new Error('Failed to create project');

      const { project } = await response.json();
      addToast('success', 'Project Created', 'Opening your workspace…');

      // Pass the initial prompt via route state so the workspace auto-sends it
      navigate(`/project/${project.id}`, { state: {
        initialPrompt: prompt,
        ...(figmaData ? { initialFigmaFileKey: figmaData.fileKey, initialFigmaFrameIds: figmaData.frames } : {})
      } });
    } catch (err) {
      console.error('Create project failed:', err);
      addToast('error', 'Could not create project', 'Check that the server is running and try again.');
    } finally {
      setIsCreating(false);
    }
  };

  const examplePrompts = [
    "E-commerce product page from Figma",
    "Dashboard with authentication",
    "Landing page with animations",
    "Design system from Figma components"
  ];

  return (
    <div className="bg-background relative min-h-[calc(100vh-64px)] flex flex-col items-center justify-center overflow-hidden">
      <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
        <div className="absolute top-[-10%] left-[-10%] w-[60%] h-[60%] bg-primary/10 blur-[120px] rounded-full animate-mesh opacity-60" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-blue-600/5 blur-[100px] rounded-full animate-mesh-reverse opacity-40" />
        <div className="absolute top-[20%] right-[10%] w-[30%] h-[30%] bg-purple-600/5 blur-[120px] rounded-full animate-mesh opacity-30" />
      </div>

      <div className="w-full max-w-4xl px-4 relative z-10 flex flex-col items-center">
        <div className="text-center mb-12">
          <h1 className="text-4xl md:text-7xl font-black tracking-tight mb-4 bg-clip-text text-transparent bg-gradient-to-b from-foreground-primary to-foreground-primary/40">
            Build software with AI
          </h1>
        </div>

        <div className="w-full max-w-2xl">
          <HeroInput
            onGenerate={handleGenerate}
            initialValue={initialPrompt}
            placeholder={isCreating ? 'Creating project…' : 'What would you like to build today?'}
          />
        </div>

        <div className="mt-8 flex flex-wrap justify-center gap-2 max-w-2xl">
          {examplePrompts.map((ex, i) => (
            <button
              key={i}
              onClick={() => setInitialPrompt(ex)}
              className="px-4 py-1.5 border border-border rounded-full text-xs font-medium text-foreground-tertiary hover:border-primary/50 hover:text-foreground-primary hover:bg-background-elevated transition-all"
            >
              {ex}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Home;
