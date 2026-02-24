
import React from 'react';
import { useNavigate } from 'react-router-dom';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import { Check } from 'lucide-react';
import { supabase } from '../lib/supabase';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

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
      name: 'Starter',
      price: '$0',
      description: 'Perfect for side projects and small experiments.',
      features: ['Up to 3 projects', 'Basic analytics', 'Community support', 'Public projects'],
      cta: 'Start for Free',
      popular: false
    },
    {
      name: 'Pro',
      price: '$19',
      description: 'Ideal for professionals and growing teams.',
      features: ['Unlimited projects', 'Advanced analytics', 'Priority support', 'Private teams', 'Custom domains'],
      cta: 'Go Pro',
      popular: true
    },
    {
      name: 'Enterprise',
      price: 'Custom',
      description: 'Advanced features for large scale organizations.',
      features: ['Everything in Pro', 'Custom contracts', 'Dedicated manager', 'SSO & Audit logs', '24/7 Support'],
      cta: 'Contact Sales',
      popular: false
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

      <div className="grid md:grid-cols-3 gap-8 max-w-6xl mx-auto">
        {plans.map((plan) => (
          <Card 
            key={plan.name} 
            className={`p-8 relative ${plan.popular ? 'border-primary ring-1 ring-primary' : ''}`}
          >
            {plan.popular && (
              <span className="absolute top-0 right-0 transform translate-x-[-1.5rem] translate-y-[-50%] bg-primary text-white text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider">
                Most Popular
              </span>
            )}
            <div className="mb-8">
              <h3 className="text-2xl font-bold">{plan.name}</h3>
              <div className="mt-4 flex items-baseline gap-1">
                <span className="text-4xl font-bold">{plan.price}</span>
                {plan.price !== 'Custom' && <span className="text-foreground-secondary">/mo</span>}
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
              className="w-full h-12"
              onClick={plan.name === 'Pro' ? handleUpgrade : undefined}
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
