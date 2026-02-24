import { Request, Response, NextFunction } from 'express';
import { supabase } from '../auth/supabase.js';

export async function requireCredits(req: Request, res: Response, next: NextFunction) {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  // Get user's subscription tier
  const { data: profile } = await supabase
    .from('profiles')
    .select('subscription_tier, credits_remaining')
    .eq('id', req.user.id)
    .single();

  if (!profile) {
    return res.status(404).json({ error: 'Profile not found' });
  }

  // Pro users have unlimited generations
  if (profile.subscription_tier === 'pro') {
    return next();
  }

  // Free users check credits
  if (profile.credits_remaining === null || profile.credits_remaining <= 0) {
    return res.status(402).json({
      error: 'No credits remaining',
      message: 'Upgrade to Pro for unlimited generations'
    });
  }

  next();
}

export async function deductCredit(userId: string, action: string) {
  // Check if user is pro (skip deduction)
  const { data: profile } = await supabase
    .from('profiles')
    .select('subscription_tier')
    .eq('id', userId)
    .single();

  if (profile?.subscription_tier === 'pro') {
    return; // Pro users unlimited
  }

  // Deduct 1 credit for free users
  await supabase.rpc('deduct_credit', { user_id: userId });

  // Log usage
  await supabase
    .from('usage')
    .insert({
      user_id: userId,
      action_type: action,
      credits_used: 1
    });
}
