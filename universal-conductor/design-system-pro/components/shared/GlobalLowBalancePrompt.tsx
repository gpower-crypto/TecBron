/**
 * GlobalLowBalancePrompt
 *
 * Global low balance notification that appears on ANY page when credits are low.
 * Works on: Dashboard, Home, Project Details, Settings, etc.
 * Shows appropriate action based on tier (free → subscribe, builder → buy credits)
 */

import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, DollarSign, X, CreditCard } from 'lucide-react';
import Button from '../ui/Button';

const API_URL = import.meta.env.VITE_API_URL || '';

interface CreditStatus {
  tier: string;
  balance: number;
  can_generate: boolean;
  has_subscription: boolean;
}

const GlobalLowBalancePrompt: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [showPrompt, setShowPrompt] = useState(false);
  const [creditStatus, setCreditStatus] = useState<CreditStatus | null>(null);
  const [isDismissed, setIsDismissed] = useState(false);

  // Check balance on every page load
  useEffect(() => {
    checkBalance();
  }, [location.pathname]);

  const checkBalance = async () => {
    try {
      const { supabase } = await import('../../lib/supabase');
      const { data: { session } } = await supabase.auth.getSession();

      if (!session) {
        setShowPrompt(false);
        return;
      }

      const response = await fetch(`${API_URL}/api/payment/credit-status`, {
        headers: {
          'Authorization': `Bearer ${session.access_token}`
        }
      });

      if (response.ok) {
        const data: CreditStatus = await response.json();
        setCreditStatus(data);

        // Only show on home page
        const isHomePage = location.pathname === '/home';

        // Show prompt if balance < $0.40 and not pro tier and not dismissed and on home page
        const shouldShow =
          data.tier !== 'pro' &&
          data.balance < 0.40 &&
          !isDismissed &&
          isHomePage;

        setShowPrompt(shouldShow);
      }
    } catch (error) {
      console.error('Failed to fetch credit status:', error);
    }
  };

  const handleUpgrade = async () => {
    try {
      const { supabase } = await import('../../lib/supabase');
      const { data: { session } } = await supabase.auth.getSession();

      if (!session) {
        navigate('/login');
        return;
      }

      // Route to correct checkout based on tier
      // Free tier → subscription ($12/month)
      // Builder tier → credit top-up ($5)
      const endpoint = creditStatus?.tier === 'builder'
        ? '/api/payment/checkout/credits'
        : '/api/payment/checkout';

      // Return to current page after checkout cancel
      const returnUrl = location.pathname; // e.g., /home

      const response = await fetch(`${API_URL}${endpoint}`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${session.access_token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          amount: 5,
          returnUrl // Pass current page URL for cancel_url
        })
      });

      const data = await response.json();
      if (data.url) {
        window.location.href = data.url;
      }
    } catch (err) {
      console.error('Checkout error:', err);
    }
  };

  const handleDismiss = () => {
    setIsDismissed(true);
    setShowPrompt(false);
  };

  if (!showPrompt || !creditStatus) return null;

  // Determine message and CTA based on tier
  // Free tier → Upgrade to $12/month subscription
  // Builder/Pro tier with low balance → Buy $5 credit pack
  const isFree = creditStatus.tier === 'free';
  const title = isFree ? 'Upgrade to Builder Plan' : 'Low Balance';
  const displayBalance = Math.max(0, creditStatus.balance);
  const message = isFree
    ? `You have $${displayBalance.toFixed(2)} remaining. Upgrade to Builder for $12/month with $12 monthly credits.`
    : `You have $${displayBalance.toFixed(2)} remaining. Buy a $5 credit pack to continue building.`;
  const buttonText = isFree ? 'Upgrade to Builder ($12/month)' : 'Add Credits ($5)';
  const buttonIcon = isFree ? <CreditCard className="w-4 h-4 mr-2" /> : <DollarSign className="w-4 h-4 mr-2" />;

  return (
    <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 w-full max-w-2xl px-4 animate-in slide-in-from-top-2">
      <div className="bg-gradient-to-r from-blue-600/20 to-purple-600/20 dark:from-blue-500/15 dark:to-purple-500/15 backdrop-blur-md border border-border/50 rounded-xl shadow-xl">
        <div className="px-4 py-3">
          <div className="flex items-center justify-between gap-3 md:gap-4">
            {/* Icon + Message */}
            <div className="flex items-center gap-2 md:gap-3 flex-1 min-w-0">
              <div className="w-7 h-7 md:w-8 md:h-8 rounded-full bg-blue-500/20 dark:bg-blue-400/20 flex items-center justify-center flex-shrink-0">
                <AlertCircle className="w-4 h-4 md:w-5 md:h-5 text-blue-600 dark:text-blue-400" />
              </div>
              <div className="flex-1 min-w-0">
                <h4 className="text-xs md:text-sm font-semibold text-foreground-primary mb-0.5">
                  {title}
                </h4>
                <p className="text-[10px] md:text-xs text-foreground-secondary truncate">
                  {message}
                </p>
              </div>
            </div>

            {/* CTA Button */}
            <Button
              variant="outline"
              size="sm"
              className="bg-blue-500/10 dark:bg-blue-400/10 border-blue-500/30 dark:border-blue-400/30 hover:bg-blue-500/20 dark:hover:bg-blue-400/20 text-blue-600 dark:text-blue-400 flex-shrink-0 text-xs md:text-sm"
              onClick={handleUpgrade}
            >
              {buttonIcon}
              <span className="hidden sm:inline">{buttonText}</span>
              <span className="sm:hidden">Add</span>
            </Button>

            {/* Dismiss Button */}
            <button
              onClick={handleDismiss}
              className="text-foreground-tertiary hover:text-foreground-secondary transition-colors flex-shrink-0 p-1"
              aria-label="Dismiss"
            >
              <X className="w-4 h-4 md:w-5 md:h-5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default GlobalLowBalancePrompt;
