
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import HeroInput from '../components/shared/HeroInput';
import { useToast } from '../context/ToastContext';

const Home: React.FC = () => {
  const navigate = useNavigate();
  const { addToast } = useToast();
  const [initialPrompt, setInitialPrompt] = useState('');

  const handleGenerate = (prompt: string) => {
    const projectId = Math.random().toString(36).substring(7);
    addToast('success', 'Creating Project', 'Setting up your workspace...');
    navigate(`/project/${projectId}`);
  };

  const examplePrompts = [
    "E-commerce product page from Figma",
    "Dashboard with authentication",
    "Landing page with animations",
    "Design system from Figma components"
  ];

  return (
    <div className="bg-background relative min-h-[calc(100vh-64px)] flex flex-col items-center justify-center overflow-hidden">
      {/* Animated Mesh Gradient Background - Consistent with Landing */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
        <div className="absolute top-[-10%] left-[-10%] w-[60%] h-[60%] bg-primary/10 blur-[120px] rounded-full animate-mesh opacity-60" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-blue-600/5 blur-[100px] rounded-full animate-mesh-reverse opacity-40" />
        <div className="absolute top-[20%] right-[10%] w-[30%] h-[30%] bg-purple-600/5 blur-[120px] rounded-full animate-mesh opacity-30" />
      </div>

      <div className="w-full max-w-4xl px-4 relative z-10 flex flex-col items-center">
        {/* Title Section - Styled exactly like Landing Hero */}
        <div className="text-center mb-12 animate-in fade-in slide-in-from-bottom-4 duration-700">
          <h1 className="text-4xl md:text-7xl font-black tracking-tight mb-4 bg-clip-text text-transparent bg-gradient-to-b from-foreground-primary to-foreground-primary/40">
            Build software with AI
          </h1>
          <p className="text-foreground-secondary text-lg md:text-xl font-medium max-w-2xl mx-auto opacity-0 animate-in fade-in slide-in-from-bottom-2 duration-700 delay-300 fill-mode-forwards">
            From Figma frames to production-ready React code in seconds. Engineering-first AI for modern builders.
          </p>
        </div>

        {/* Hero Input Section - Spacing consistent with Landing */}
        <div className="w-full max-w-2xl animate-in fade-in slide-in-from-bottom-8 duration-700 delay-500">
          <HeroInput 
            onGenerate={handleGenerate} 
            initialValue={initialPrompt}
            placeholder="What would you like to build today?"
          />
        </div>

        {/* Example Pills - Styled like Landing */}
        <div className="mt-8 flex flex-wrap justify-center gap-2 max-w-2xl animate-in fade-in duration-1000 delay-700">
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
