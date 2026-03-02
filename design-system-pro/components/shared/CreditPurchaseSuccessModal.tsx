/**
 * CreditPurchaseSuccessModal
 *
 * Shows a celebratory success message after user purchases credits.
 * Displays amount added and animates the balance update.
 */

import React, { useEffect, useState } from 'react';
import { CheckCircle, DollarSign, X, Sparkles } from 'lucide-react';
import Button from '../ui/Button';

interface CreditPurchaseSuccessModalProps {
  amount: number; // Amount purchased (e.g., 5)
  previousBalance: number;
  newBalance: number;
  onClose: () => void;
}

const CreditPurchaseSuccessModal: React.FC<CreditPurchaseSuccessModalProps> = ({
  amount,
  previousBalance,
  newBalance,
  onClose
}) => {
  const [animatedBalance, setAnimatedBalance] = useState(previousBalance);
  const [showConfetti, setShowConfetti] = useState(true);

  // Animate balance counting up
  useEffect(() => {
    const duration = 1500; // 1.5 seconds
    const steps = 30;
    const increment = (newBalance - previousBalance) / steps;
    let currentStep = 0;

    const timer = setInterval(() => {
      currentStep++;
      if (currentStep >= steps) {
        setAnimatedBalance(newBalance);
        clearInterval(timer);
      } else {
        setAnimatedBalance(prev => prev + increment);
      }
    }, duration / steps);

    return () => clearInterval(timer);
  }, [previousBalance, newBalance]);

  // Hide confetti after 3 seconds
  useEffect(() => {
    const timer = setTimeout(() => setShowConfetti(false), 3000);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in">
      <div className="bg-background-primary border border-border rounded-2xl shadow-2xl max-w-md w-full overflow-hidden animate-in zoom-in-95 slide-in-from-bottom-4">
        {/* Success Header with Gradient */}
        <div className="bg-gradient-to-br from-green-500 to-emerald-600 p-8 relative overflow-hidden">
          {/* Confetti Effect */}
          {showConfetti && (
            <div className="absolute inset-0 pointer-events-none">
              {[...Array(20)].map((_, i) => (
                <Sparkles
                  key={i}
                  className="absolute text-white/30 animate-ping"
                  style={{
                    left: `${Math.random() * 100}%`,
                    top: `${Math.random() * 100}%`,
                    animationDelay: `${Math.random() * 1000}ms`,
                    animationDuration: `${1000 + Math.random() * 1000}ms`
                  }}
                />
              ))}
            </div>
          )}

          {/* Success Icon */}
          <div className="flex justify-center mb-4">
            <div className="w-16 h-16 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center animate-in zoom-in">
              <CheckCircle className="w-10 h-10 text-white" strokeWidth={2.5} />
            </div>
          </div>

          {/* Title */}
          <h2 className="text-2xl font-bold text-white text-center mb-2">
            Payment Successful!
          </h2>
          <p className="text-white/90 text-center text-sm">
            Credits added to your account
          </p>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {/* Amount Added */}
          <div className="bg-gradient-to-br from-green-500/10 to-emerald-500/10 border border-green-500/30 rounded-xl p-6 text-center">
            <div className="flex items-center justify-center gap-2 mb-2">
              <DollarSign className="w-6 h-6 text-green-600 dark:text-green-400" />
              <span className="text-4xl font-bold text-green-600 dark:text-green-400">
                ${amount.toFixed(2)}
              </span>
            </div>
            <p className="text-sm text-foreground-secondary">
              Credits Added
            </p>
          </div>

          {/* Balance Update */}
          <div className="bg-background-elevated rounded-lg p-4 space-y-3">
            <div className="flex justify-between items-center text-sm">
              <span className="text-foreground-secondary">Previous Balance:</span>
              <span className="font-mono text-foreground-tertiary line-through">
                ${previousBalance.toFixed(2)}
              </span>
            </div>
            <div className="border-t border-border"></div>
            <div className="flex justify-between items-center">
              <span className="text-sm font-semibold text-foreground-primary">New Balance:</span>
              <span className="text-2xl font-bold font-mono text-green-600 dark:text-green-400">
                ${animatedBalance.toFixed(2)}
              </span>
            </div>
          </div>

          {/* Info Text */}
          <p className="text-xs text-center text-foreground-tertiary">
            💡 Your credits are ready to use. Each generation costs $0.40 minimum.
          </p>

          {/* Close Button */}
          <Button
            variant="primary"
            className="w-full bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700"
            onClick={onClose}
          >
            Continue Building
          </Button>
        </div>

        {/* Close X Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-white/80 hover:text-white transition-colors"
          aria-label="Close"
        >
          <X className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
};

export default CreditPurchaseSuccessModal;
