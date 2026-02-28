import Stripe from 'stripe';
import { supabase } from '../auth/supabase.js';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2026-01-28.clover'
});

export async function createCheckoutSession(userId: string) {
  // Check for existing active subscription (prevent duplicates)
  const { data: existingSubscription } = await supabase
    .from('subscriptions')
    .select('id, status')
    .eq('user_id', userId)
    .eq('status', 'active')
    .maybeSingle();

  if (existingSubscription) {
    throw new Error('You already have an active subscription');
  }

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
      price: process.env.STRIPE_BUILDER_PRICE_ID!, // $12/month Builder tier
      quantity: 1
    }],
    success_url: `${process.env.FRONTEND_URL}/settings?payment=success`,
    cancel_url: `${process.env.FRONTEND_URL}/pricing?payment=cancelled`,
    allow_promotion_codes: true, // ✅ Enable coupon codes at checkout
    metadata: { userId }
  });

  return session.url;
}

export async function createCustomerPortalSession(userId: string) {
  // Get user profile with stripe_customer_id
  const { data: profile } = await supabase
    .from('profiles')
    .select('stripe_customer_id')
    .eq('id', userId)
    .single();

  if (!profile?.stripe_customer_id) {
    throw new Error('No Stripe customer found');
  }

  // Create billing portal session
  const session = await stripe.billingPortal.sessions.create({
    customer: profile.stripe_customer_id,
    return_url: `${process.env.FRONTEND_URL}/settings`
  });

  return session.url;
}

export async function handleWebhook(event: Stripe.Event) {
  console.log(`🔔 Webhook received: ${event.type}`);

  switch (event.type) {
    case 'checkout.session.completed': {
      const session = event.data.object as Stripe.Checkout.Session;
      const userId = session.metadata?.userId;

      console.log(`📝 checkout.session.completed - userId: ${userId}`);

      if (!userId) {
        console.error('❌ No userId in session metadata');
        return;
      }

      // Upgrade: Free credits disappear, paid tier starts fresh with $12
      const { data: profileData, error: profileError } = await supabase
        .from('profiles')
        .update({
          subscription_tier: 'builder',
          credit_balance: 12.00 // Reset to $12/month (free credits are lost)
        })
        .eq('id', userId);

      if (profileError) {
        console.error('❌ Error updating profile:', profileError);
        throw profileError;
      }

      console.log('✅ Profile updated to builder tier with $12 credit balance');

      // Store subscription record
      const { data: subData, error: subError } = await supabase
        .from('subscriptions')
        .insert({
          user_id: userId,
          stripe_customer_id: session.customer as string,
          stripe_subscription_id: session.subscription as string,
          plan: 'builder',
          status: 'active',
          current_period_end: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
        });

      if (subError) {
        console.error('❌ Error creating subscription record:', subError);
        throw subError;
      }

      console.log('✅ Subscription record created');
      break;
    }

    case 'customer.subscription.deleted': {
      const subscription = event.data.object as Stripe.Subscription;

      // Downgrade to free tier with $2.50 starting balance
      await supabase
        .from('profiles')
        .update({
          subscription_tier: 'free',
          credit_balance: 2.50 // Free tier starts with $2.50 (2-3 generations)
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

      if (invoice.subscription) {
        // Update subscription record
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

        // 💰 Reset to $12.00 on monthly renewal (no rollover - use it or lose it)
        const customerId = typeof invoice.customer === 'string'
          ? invoice.customer
          : invoice.customer?.id;

        if (customerId) {
          // Reset balance to $12.00 (unused credits from previous month are lost)
          await supabase
            .from('profiles')
            .update({
              credit_balance: 12.00, // Fresh $12 each month, no rollover
              subscription_tier: 'builder',
              updated_at: new Date().toISOString()
            })
            .eq('stripe_customer_id', customerId);

          console.log(`✅ Reset credit balance to $12.00 for monthly renewal (customer: ${customerId})`);
        }
      }
      break;
    }
  }
}
