
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';
import { Check, CheckCircle } from 'lucide-react';
import { supabase } from '../lib/supabase';

const API_URL = import.meta.env.VITE_API_URL ?? '';

const Pricing: React.FC = () => {
  const navigate = useNavigate();
  const [currentTier, setCurrentTier] = useState<'free' | 'builder' | 'pro' | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Fetch current subscription status
  useEffect(() => {
    const fetchTier = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) {
          setCurrentTier('free');
          setIsLoading(false);
          return;
        }

        const { data: profile } = await supabase
          .from('profiles')
          .select('subscription_tier')
          .eq('id', session.user.id)
          .single();

        setCurrentTier(profile?.subscription_tier || 'free');
      } catch (error) {
        console.error('Failed to fetch tier:', error);
        setCurrentTier('free');
      } finally {
        setIsLoading(false);
      }
    };

    fetchTier();
  }, []);

  const handleUpgrade = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      navigate('/login');
      return;
    }

    try {
      const response = await fetch(`${API_URL}/api/payment/checkout`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${session.access_token}`,
          'Content-Type': 'application/json'
        }
      });

      const data = await response.json();
      if (data.url) {
        window.location.href = data.url;
      } else {
        console.error('No checkout URL returned');
      }
    } catch (err) {
      console.error('Checkout error:', err);
    }
  };
  const plans = [
    {
      name: 'Free',
      price: '$0',
      description: 'Try it out with 2-3 free generations.',
      features: [
        '2-3 free generations',
        'Pay-as-you-go pricing',
        'Quick or Figma imports'
      ],
      cta: 'Start for Free',
      popular: false,
      badge: null
    },
    {
      name: 'Builder',
      price: '$12',
      description: 'Prepaid monthly credits for consistent building.',
      features: [
        '$12.00 monthly credits',
        'Usage-based deduction',
        '~15-30 generations/month',
        'GitHub integration'
      ],
      cta: 'Upgrade to Builder',
      popular: true,
      badge: 'MOST POPULAR'
    }
  ];

  return (
    <div className="relative min-h-screen bg-background">
      {/* Animated Mesh Gradient Background */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
        <div className="absolute top-[-10%] left-[-10%] w-[60%] h-[60%] bg-primary/10 blur-[120px] rounded-full animate-mesh opacity-60" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-blue-600/5 blur-[100px] rounded-full animate-mesh-reverse opacity-40" />
        <div className="absolute top-[20%] right-[10%] w-[30%] h-[30%] bg-purple-600/5 blur-[120px] rounded-full animate-mesh opacity-30" />
      </div>

      <div className="container mx-auto px-4 py-24 space-y-12 relative z-10">
      <div className="text-center space-y-4">
        <h1 className="text-4xl font-extrabold tracking-tight">Pricing Plan</h1>
        {/* <p className="text-xl text-foreground-secondary max-w-2xl mx-auto">
          Choose the plan that's right for you. No hidden fees, cancel anytime.
        </p> */}
      </div>

      <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">
        {plans.map((plan) => (
          <Card
            key={plan.name}
            className={`p-8 relative flex flex-col ${plan.popular ? 'border-primary shadow-xl shadow-primary/5 backdrop-blur-md bg-background-card/80' : 'backdrop-blur-md bg-background-card/80'}`}
          >
            {plan.badge && (
              <div className="absolute top-4 right-4"><Badge variant="info">MOST POPULAR</Badge></div>
            )}
            <div className="mb-8">
              <h3 className="text-xl font-bold mb-2">{plan.name}</h3>
              <div className="flex items-baseline gap-1">
                <span className="text-4xl font-black">{plan.price}</span>
                <span className="text-foreground-tertiary">/month</span>
              </div>
              <p className="text-sm text-foreground-secondary mt-4 font-medium">{plan.description}</p>
            </div>
            <ul className="space-y-4 mb-10 flex-1">
              {plan.features.map((feature) => (
                <li key={feature} className={`flex items-center gap-3 text-sm font-medium ${plan.popular ? '' : 'text-foreground-secondary'}`}>
                  <Check className={`w-4 h-4 ${plan.popular ? 'text-primary' : 'text-success'}`} /> {feature}
                </li>
              ))}
            </ul>
            {!isLoading && currentTier === 'builder' && plan.name === 'Builder' ? (
              <Button
                variant="outline"
                className="w-full py-6 font-bold border-success/30 bg-success/10 text-success hover:bg-success/20"
                disabled
              >
                <CheckCircle className="w-4 h-4 mr-2" />
                Current Plan
              </Button>
            ) : (
              <Button
                variant={plan.popular ? 'primary' : 'outline'}
                className="w-full py-6 font-bold"
                onClick={plan.name === 'Builder' ? handleUpgrade : () => navigate('/signup')}
                disabled={isLoading}
              >
                {plan.cta}
              </Button>
            )}
          </Card>
        ))}
      </div>
      </div>
    </div>
  );
};

export default Pricing;
