
import React from 'react';
import { useNavigate } from 'react-router-dom';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import { Check } from 'lucide-react';
import { supabase } from '../lib/supabase';

const API_URL = import.meta.env.VITE_API_URL ?? '';

const Pricing: React.FC = () => {
  const navigate = useNavigate();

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
        'Quick or Figma imports',
        'Community support',
        'Public exports'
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
        'Priority support',
        'Private exports',
        'GitHub integration'
      ],
      cta: 'Upgrade to Builder',
      popular: true,
      badge: 'MOST POPULAR'
    }
  ];

  return (
    <div className="container mx-auto px-4 py-24 space-y-12">
      <div className="text-center space-y-4">
        <h1 className="text-4xl font-extrabold tracking-tight">Simple, Transparent Pricing</h1>
        <p className="text-xl text-foreground-secondary max-w-2xl mx-auto">
          Choose the plan that's right for you. No hidden fees, cancel anytime.
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">
        {plans.map((plan) => (
          <Card
            key={plan.name}
            className={`p-8 relative ${plan.popular ? 'border-primary ring-1 ring-primary' : ''}`}
          >
            {plan.badge && (
              <span className="absolute top-0 right-0 transform translate-x-[-1.5rem] translate-y-[-50%] bg-primary text-white text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider">
                {plan.badge}
              </span>
            )}
            <div className="mb-8">
              <h3 className="text-2xl font-bold">{plan.name}</h3>
              <div className="mt-4 flex items-baseline gap-1">
                <span className="text-4xl font-bold">{plan.price}</span>
                <span className="text-foreground-secondary">/mo</span>
              </div>
              <p className="mt-4 text-foreground-secondary text-sm">
                {plan.description}
              </p>
            </div>
            <ul className="space-y-4 mb-10">
              {plan.features.map((feature) => (
                <li key={feature} className="flex items-start gap-3 text-sm">
                  <div className="mt-0.5 rounded-full bg-success/10 p-0.5">
                    <Check className="w-4 h-4 text-success" />
                  </div>
                  <span>{feature}</span>
                </li>
              ))}
            </ul>
            <Button
              variant={plan.popular ? 'primary' : 'outline'}
              className="w-full h-12 font-bold"
              onClick={plan.name === 'Builder' ? handleUpgrade : () => navigate('/signup')}
            >
              {plan.cta}
            </Button>
          </Card>
        ))}
      </div>
    </div>
  );
};

export default Pricing;
