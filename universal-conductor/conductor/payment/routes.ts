import { Router } from 'express';
import { requireAuth } from '../auth/middleware.js';
import { createCheckoutSession, createCustomerPortalSession, handleWebhook } from './stripe-service.js';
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

// Create checkout session
router.post('/checkout', requireAuth, async (req, res) => {
  try {
    const url = await createCheckoutSession(req.user!.id);
    res.json({ url });
  } catch (err: any) {
    console.error('Checkout error:', err);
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
