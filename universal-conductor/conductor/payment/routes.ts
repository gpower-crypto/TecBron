import { Router } from 'express';
import { requireAuth } from '../auth/middleware.js';
import { createCheckoutSession, handleWebhook } from './stripe-service.js';
import Stripe from 'stripe';

const router = Router();
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2024-12-18.acacia'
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
