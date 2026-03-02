/**
 * InsufficientCreditsMessage
 *
 * Displayed in chat when user doesn't have enough credits to generate.
 * Shows current balance, required amount, and upgrade CTA.
 */

import React from 'react';
import { DollarSign, ArrowRight } from 'lucide-react';
import Button from '../ui/Button';

interface InsufficientCreditsMessageProps {
  balance: number;
  required: number;
  tier?: 'free' | 'builder' | 'pro';
  message?: string;
  onAddCredits?: () => void;
}

const InsufficientCreditsMessage: React.FC<InsufficientCreditsMessageProps> = ({
  balance,
  required,
  tier = 'free',
  message = 'Add credits to continue building',
  onAddCredits
}) => {
  const shortfall = required - balance;
  const isFree = tier === 'free';
  const creditAmount = isFree ? '12' : '5';
  const actionText = isFree ? 'Upgrade to Builder' : 'Buy Credit Pack';

  return (
    <div className="bg-gradient-to-br from-amber-500/10 to-orange-500/10 border border-amber-500/30 rounded-xl p-6 space-y-4">
      {/* Icon & Title */}
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-full bg-amber-500/20 flex items-center justify-center">
          <DollarSign className="w-5 h-5 text-amber-600 dark:text-amber-400" />
        </div>
        <div>
          <h3 className="text-lg font-semibold text-foreground-primary">
            Insufficient Balance
          </h3>
          <p className="text-sm text-foreground-secondary">
            {message}
          </p>
        </div>
      </div>

      {/* Balance Info */}
      <div className="bg-background-primary/50 rounded-lg p-4 space-y-2">
        <div className="flex justify-between items-center text-sm">
          <span className="text-foreground-secondary">Current Balance:</span>
          <span className="font-mono font-semibold text-foreground-primary">
            ${Math.max(0, balance).toFixed(2)}
          </span>
        </div>
        <div className="flex justify-between items-center text-sm">
          <span className="text-foreground-secondary">Required per Generation:</span>
          <span className="font-mono font-semibold text-foreground-primary">
            ${required.toFixed(2)}
          </span>
        </div>
        <div className="border-t border-border pt-2 mt-2">
          <div className="flex justify-between items-center text-sm">
            <span className="text-foreground-secondary">{isFree ? 'Monthly Subscription:' : 'Credit Pack:'}</span>
            <span className="font-mono font-bold text-amber-600 dark:text-amber-400">
              ${creditAmount}.00{isFree ? '/month' : ''}
            </span>
          </div>
        </div>
      </div>

      {/* CTA Button */}
      <Button
        variant="primary"
        className="w-full bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600"
        onClick={onAddCredits}
      >
        <DollarSign className="w-4 h-4 mr-2" />
        {actionText} (${creditAmount}{isFree ? '/month' : ''})
        <ArrowRight className="w-4 h-4 ml-2" />
      </Button>

      {/* Help Text */}
      <p className="text-xs text-foreground-tertiary text-center">
        💡 {isFree ? `Upgrade to Builder for $${creditAmount}/month with $${creditAmount} monthly credits` : `Buy a $${creditAmount} credit pack to continue building`}.
        {' '}
        <a href="/settings" className="text-primary hover:underline">
          View billing →
        </a>
      </p>
    </div>
  );
};

export default InsufficientCreditsMessage;
