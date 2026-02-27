import Stripe from 'stripe';
import { supabase } from '../auth/supabase.js';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2026-01-28.clover'
});

export async function createCheckoutSession(userId: string) {
  // Get user profile
  const { data: profile } = await supabase
    .from('profiles')
    .select('email, id, stripe_customer_id')
    .eq('id', userId)
    .single();

  if (!profile) throw new Error('User not found');

  // Create or retrieve Stripe customer
  let customerId = profile.stripe_customer_id;

  if (!customerId) {
    const customer = await stripe.customers.create({
      email: profile.email,
      metadata: { userId: profile.id }
    });
    customerId = customer.id;

    await supabase
      .from('profiles')
      .update({ stripe_customer_id: customerId })
      .eq('id', userId);
  }

  // Create checkout session
  const session = await stripe.checkout.sessions.create({
    customer: customerId,
    mode: 'subscription',
    payment_method_types: ['card'],
    line_items: [{
      price: process.env.STRIPE_PRICE_ID!, // $20/month price ID
      quantity: 1
    }],
    success_url: `${process.env.FRONTEND_URL}/dashboard?upgrade=success`,
    cancel_url: `${process.env.FRONTEND_URL}/pricing?upgrade=cancelled`,
    metadata: { userId }
  });

  return session.url;
}

export async function handleWebhook(event: Stripe.Event) {
  switch (event.type) {
    case 'checkout.session.completed': {
      const session = event.data.object as Stripe.Checkout.Session;
      const userId = session.metadata?.userId;

      if (!userId) return;

      // Update subscription tier to pro
      await supabase
        .from('profiles')
        .update({
          subscription_tier: 'pro',
          credits_remaining: null // Unlimited for pro
        })
        .eq('id', userId);

      // Store subscription record
      await supabase
        .from('subscriptions')
        .insert({
          user_id: userId,
          stripe_customer_id: session.customer as string,
          stripe_subscription_id: session.subscription as string,
          plan: 'pro',
          status: 'active',
          current_period_end: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
        });
      break;
    }

    case 'customer.subscription.deleted': {
      const subscription = event.data.object as Stripe.Subscription;

      // Downgrade to free
      await supabase
        .from('profiles')
        .update({
          subscription_tier: 'free',
          credits_remaining: 2 // Reset to free tier credits
        })
        .eq('stripe_customer_id', subscription.customer as string);

      await supabase
        .from('subscriptions')
        .update({ status: 'canceled' })
        .eq('stripe_subscription_id', subscription.id);
      break;
    }

    case 'invoice.payment_succeeded': {
      const invoice = event.data.object as any;

      // Extend subscription period
      const subscriptionId = typeof invoice.subscription === 'string'
        ? invoice.subscription
        : invoice.subscription?.id;

      if (subscriptionId) {
        await supabase
          .from('subscriptions')
          .update({
            status: 'active',
            current_period_end: new Date(invoice.period_end * 1000)
          })
          .eq('stripe_subscription_id', subscriptionId);
      }
      break;
    }
  }
}
