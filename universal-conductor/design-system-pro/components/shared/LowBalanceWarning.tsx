/**
 * LowBalanceWarning
 *
 * Inline warning banner shown above the input when user's balance < $0.40.
 * Non-blocking but highly visible to prevent frustration.
 */

import React from 'react';
import { AlertCircle, DollarSign, X } from 'lucide-react';
import Button from '../ui/Button';

interface LowBalanceWarningProps {
  balance: number;
  required: number;
  tier?: 'free' | 'builder' | 'pro';
  onAddCredits?: () => void;
  onDismiss?: () => void;
}

const LowBalanceWarning: React.FC<LowBalanceWarningProps> = ({
  balance,
  required,
  tier = 'free',
  onAddCredits,
  onDismiss
}) => {
  const shortfall = Math.max(0, required - balance);
  const isFree = tier === 'free';
  const creditAmount = isFree ? '12' : '5';
  const actionText = isFree ? 'Upgrade to Builder' : 'Add Credits';

  return (
    <div className="bg-gradient-to-r from-amber-500/10 to-orange-500/10 border border-amber-500/30 rounded-lg p-4 mb-4 animate-in fade-in slide-in-from-top-2">
      <div className="flex items-start gap-3">
        {/* Icon */}
        <div className="w-8 h-8 rounded-full bg-amber-500/20 flex items-center justify-center flex-shrink-0 mt-0.5">
          <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400" />
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <h4 className="text-sm font-semibold text-foreground-primary mb-1">
            {isFree ? 'Upgrade to Builder Plan' : 'Low Balance'}
          </h4>
          <p className="text-xs text-foreground-secondary mb-3">
            You have <span className="font-mono font-semibold text-amber-600 dark:text-amber-400">${Math.max(0, balance).toFixed(2)}</span> remaining.
            {' '}{isFree ? `Upgrade to Builder for $${creditAmount}/month with $${creditAmount} monthly credits` : `Buy a $${creditAmount} credit pack to continue building`}.
          </p>

          {/* CTA */}
          <Button
            variant="outline"
            size="sm"
            className="border-amber-500/30 hover:bg-amber-500/10 text-amber-600 dark:text-amber-400"
            onClick={onAddCredits}
          >
            <DollarSign className="w-3 h-3 mr-1.5" />
            {actionText} (${creditAmount}{isFree ? '/month' : ''})
          </Button>
        </div>

        {/* Dismiss */}
        {onDismiss && (
          <button
            onClick={onDismiss}
            className="text-foreground-tertiary hover:text-foreground-secondary transition-colors flex-shrink-0"
            aria-label="Dismiss warning"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
};

export default LowBalanceWarning;
