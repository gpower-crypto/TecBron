import { Request, Response, NextFunction } from 'express';
import { checkSufficientBalance } from './usage-billing.js';

/**
 * Middleware: Check if user has sufficient balance for generation
 *
 * Usage-based billing - checks $0.40 minimum balance before allowing generation.
 * Actual cost deduction happens AFTER generation completes in stream-endpoint.ts.
 */
export async function requireCredits(req: Request, res: Response, next: NextFunction) {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  // Check if user has minimum balance ($0.40) to start generation
  const balanceCheck = await checkSufficientBalance(req.user.id);

  if (!balanceCheck.sufficient) {
    return res.status(402).json({
      error: 'Insufficient balance',
      balance: balanceCheck.balance,
      required: balanceCheck.required,
      message: 'Add credits to continue building'
    });
  }

  next();
}

/**
 * Legacy function - kept for backwards compatibility
 *
 * NOTE: Actual usage-based deduction now happens in stream-endpoint.ts
 * after generation completes. This function is deprecated.
 *
 * @deprecated Use deductUsageCost from usage-billing.ts instead
 */
export async function deductCredit(userId: string, action: string = 'generation') {
  console.warn('deductCredit is deprecated - use deductUsageCost from usage-billing.ts');

  // Return mock success for backwards compatibility
  return {
    success: true,
    message: 'Deduction handled by usage-based billing system'
  };
}
