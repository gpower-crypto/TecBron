
import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import HeroInput from '../components/shared/HeroInput';
import { useToast } from '../context/ToastContext';
import { supabase } from '../lib/supabase';
import Modal from '../components/ui/Modal';
import InsufficientCreditsMessage from '../components/chat/InsufficientCreditsMessage';

const API_URL = import.meta.env.VITE_API_URL ?? '';

const Home: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { addToast } = useToast();
  const [initialPrompt, setInitialPrompt] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [showInsufficientModal, setShowInsufficientModal] = useState(false);
  const [creditStatus, setCreditStatus] = useState<{ balance: number; tier: 'free' | 'builder' | 'pro' } | null>(null);

  // ── Handle payment cancelled (when returning from checkout) ──
  useEffect(() => {
    const paymentStatus = searchParams.get('payment');
    const processedPaymentKey = 'payment_cancelled_home';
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
  }, [searchParams, setSearchParams, addToast]);

  // ── Handle Figma OAuth success (when returning from Figma connection) ──
  useEffect(() => {
    const figmaStatus = searchParams.get('figma_connected');
    const processedFigmaKey = 'figma_connected_home';
    const alreadyProcessed = sessionStorage.getItem(processedFigmaKey) === 'true';

    if (figmaStatus === 'success') {
      if (!alreadyProcessed) {
        sessionStorage.setItem(processedFigmaKey, 'true');
        addToast('success', 'Figma Connected', 'Click the Figma button to import your designs.');

        // Clear URL params and cleanup sessionStorage after a delay
        setSearchParams({});
        setTimeout(() => {
          sessionStorage.removeItem(processedFigmaKey);
        }, 1000);
      } else {
        // Already processed, just clear the params silently
        setSearchParams({});
      }
    }
  }, [searchParams, setSearchParams, addToast]);

  // ── Handle upgrade flow (same as GlobalLowBalancePrompt) ──
  const handleUpgrade = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        navigate('/login');
        return;
      }

      // Route to correct checkout based on tier
      const endpoint = creditStatus?.tier === 'builder'
        ? '/api/payment/checkout/credits'
        : '/api/payment/checkout';

      const response = await fetch(`${API_URL}${endpoint}`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${session.access_token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          amount: 5,
          returnUrl: '/' // Return to home page after cancel
        })
      });

      const data = await response.json();
      if (data.url) {
        window.location.href = data.url;
      }
    } catch (err) {
      console.error('Checkout error:', err);
      addToast('error', 'Checkout Error', 'Failed to start checkout process. Please try again.');
    }
  };

  const handleGenerate = async (prompt: string, figmaData?: { frames: string[]; fileKey: string }) => {
    if (isCreating) return;
    setIsCreating(true);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      const token = session?.access_token;

      // ✅ Pre-flight check: Verify sufficient balance before creating project
      if (token) {
        const balanceResponse = await fetch(`${API_URL}/api/payment/credit-status`, {
          headers: { Authorization: `Bearer ${token}` }
        });

        if (balanceResponse.ok) {
          const status = await balanceResponse.json();

          // If insufficient balance, show modal instead of proceeding
          if (!status.can_generate) {
            setCreditStatus({
              balance: status.balance,
              tier: status.tier
            });
            setShowInsufficientModal(true);
            setIsCreating(false);
            return; // Stop here, don't create project
          }
        }
      }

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
      <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
        <div className="absolute top-[-10%] left-[-10%] w-[60%] h-[60%] bg-primary/10 blur-[120px] rounded-full animate-mesh opacity-60" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-blue-600/5 blur-[100px] rounded-full animate-mesh-reverse opacity-40" />
        <div className="absolute top-[20%] right-[10%] w-[30%] h-[30%] bg-purple-600/5 blur-[120px] rounded-full animate-mesh opacity-30" />
      </div>

      <div className="w-full max-w-4xl px-4 relative z-10 flex flex-col items-center">
        <div className="text-center mb-12">
          <h1 className="text-4xl h-full md:text-7xl font-black tracking-tight mb-4 bg-clip-text text-transparent bg-gradient-to-b from-foreground-primary to-foreground-primary/40">
            Build Something New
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

      {/* Insufficient Credits Modal */}
      <Modal
        isOpen={showInsufficientModal}
        onClose={() => setShowInsufficientModal(false)}
        title="Insufficient Balance"
      >
        {creditStatus && (
          <InsufficientCreditsMessage
            balance={creditStatus.balance}
            required={0.40}
            tier={creditStatus.tier}
            message="Add credits to start building"
            onAddCredits={handleUpgrade}
          />
        )}
      </Modal>
    </div>
  );
};

export default Home;
