import { Router } from 'express';
import { requireAuth } from '../auth/middleware.js';
import { createCheckoutSession, createCreditTopupSession, createCustomerPortalSession, handleWebhook } from './stripe-service.js';
import { supabase } from '../auth/supabase.js';
import Stripe from 'stripe';

const router = Router();
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2026-01-28.clover'
});

// Get user's credit status (for frontend balance display)
router.get('/credit-status', requireAuth, async (req, res) => {
  try {
    const { data, error } = await supabase.rpc('get_user_credit_status', {
      user_id_param: req.user!.id
    });

    if (error) {
      console.error('Credit status error:', error);
      return res.status(500).json({ error: error.message });
    }

    // Return credit status for UI
    res.json({
      tier: data.tier,
      balance: data.balance,
      has_subscription: data.has_subscription,
      usage_this_month: data.usage_this_month,
      spent_this_month: data.spent_this_month,
      can_generate: data.can_generate
    });
  } catch (err: any) {
    console.error('Credit status error:', err);
    res.status(500).json({ error: err.message });
  }
});

// 🐛 DEBUG: Get full billing audit (profile + usage history)
router.get('/debug/billing-audit', requireAuth, async (req, res) => {
  try {
    // Get profile
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('id, email, subscription_tier, credit_balance, created_at, updated_at')
      .eq('id', req.user!.id)
      .single();

    if (profileError) {
      return res.status(500).json({ error: 'Profile fetch failed', details: profileError });
    }

    // Get all usage history
    const { data: usageHistory, error: usageError } = await supabase
      .from('usage')
      .select('*')
      .eq('user_id', req.user!.id)
      .order('created_at', { ascending: false });

    if (usageError) {
      return res.status(500).json({ error: 'Usage fetch failed', details: usageError });
    }

    // Calculate total spent
    const totalSpent = usageHistory?.reduce((sum, record) =>
      sum + (parseFloat(record.charged_amount_usd as any) || 0), 0) || 0;

    res.json({
      profile,
      usageHistory,
      summary: {
        totalGenerations: usageHistory?.length || 0,
        totalSpent: totalSpent.toFixed(4),
        currentBalance: profile?.credit_balance || 0,
        expectedBalance: (2.50 - totalSpent).toFixed(2)
      }
    });
  } catch (err: any) {
    console.error('Billing audit error:', err);
    res.status(500).json({ error: err.message });
  }
});

// Create checkout session (subscription)
router.post('/checkout', requireAuth, async (req, res) => {
  try {
    const returnUrl = req.body.returnUrl; // Optional: where to return after cancel
    const url = await createCheckoutSession(req.user!.id, returnUrl);
    res.json({ url });
  } catch (err: any) {
    console.error('Checkout error:', err);
    res.status(500).json({ error: err.message });
  }
});

// Create one-time credit top-up checkout
router.post('/checkout/credits', requireAuth, async (req, res) => {
  try {
    const amount = req.body.amount || 5; // Default $5
    const returnUrl = req.body.returnUrl; // Optional: where to return after cancel
    const url = await createCreditTopupSession(req.user!.id, amount, returnUrl);
    res.json({ url });
  } catch (err: any) {
    console.error('Credit checkout error:', err);
    res.status(500).json({ error: err.message });
  }
});

// Create customer portal session (manage subscription, cancel, update payment method)
router.post('/portal', requireAuth, async (req, res) => {
  try {
    const url = await createCustomerPortalSession(req.user!.id);
    res.json({ url });
  } catch (err: any) {
    console.error('Customer portal error:', err);
    res.status(500).json({ error: err.message });
  }
});

// Stripe webhook
router.post('/webhook', async (req, res) => {
  const sig = req.headers['stripe-signature']!;

  try {
    const event = stripe.webhooks.constructEvent(
      req.body,
      sig,
      process.env.STRIPE_WEBHOOK_SECRET!
    );

    await handleWebhook(event);
    res.json({ received: true });
  } catch (err: any) {
    console.error('Webhook error:', err);
    res.status(400).json({ error: err.message });
  }
});

export default router;
