import Stripe from 'stripe';
import { supabase } from '../auth/supabase.js';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2026-01-28.clover'
});

export async function createCheckoutSession(userId: string, returnUrl?: string) {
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

  // Determine cancel URL (return to origin page or default to settings)
  const cancelUrl = returnUrl
    ? `${process.env.FRONTEND_URL}${returnUrl}?payment=cancelled`
    : `${process.env.FRONTEND_URL}/settings?payment=cancelled`;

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
    cancel_url: cancelUrl,
    allow_promotion_codes: true, // ✅ Enable coupon codes at checkout
    metadata: { userId }
  });

  return session.url;
}

/**
 * Create one-time credit top-up checkout session
 * For existing users who want to buy additional credits
 */
export async function createCreditTopupSession(userId: string, amount: number = 5, returnUrl?: string) {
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

  // Determine cancel URL (return to origin page or default to settings)
  const cancelUrl = returnUrl
    ? `${process.env.FRONTEND_URL}${returnUrl}?payment=cancelled`
    : `${process.env.FRONTEND_URL}/settings?payment=cancelled`;

  // Create one-time payment checkout session
  const session = await stripe.checkout.sessions.create({
    customer: customerId,
    mode: 'payment', // One-time payment, not subscription
    payment_method_types: ['card'],
    line_items: [{
      price: process.env.STRIPE_CREDIT_TOPUP_PRICE_ID!, // $5 credit pack
      quantity: 1
    }],
    success_url: `${process.env.FRONTEND_URL}/settings?payment=success&type=credits`,
    cancel_url: cancelUrl,
    metadata: {
      userId,
      creditAmount: amount.toString(), // Amount of credits to add
      purchaseType: 'credit_topup'
    }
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

      console.log(`📝 checkout.session.completed - userId: ${userId}, mode: ${session.mode}`);

      if (!userId) {
        console.error('❌ No userId in session metadata');
        return;
      }

      // Check if this is a subscription or one-time payment
      if (session.mode === 'subscription') {
        // Subscription: Upgrade to Builder tier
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
            plan: 'pro', // Builder tier maps to 'pro' in subscriptions table
            status: 'active',
            current_period_end: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
          });

        if (subError) {
          console.error('❌ Error creating subscription record:', subError);
          throw subError;
        }

        console.log('✅ Subscription record created');
      } else if (session.mode === 'payment') {
        // One-time payment: Add credits to existing balance
        const creditAmount = parseFloat(session.metadata?.creditAmount || '5');

        // Get current balance first
        const { data: profile } = await supabase
          .from('profiles')
          .select('credit_balance')
          .eq('id', userId)
          .single();

        const currentBalance = profile?.credit_balance || 0;
        const newBalance = currentBalance + creditAmount;

        const { error: creditError } = await supabase
          .from('profiles')
          .update({
            credit_balance: newBalance
          })
          .eq('id', userId);

        if (creditError) {
          console.error('❌ Error adding credits:', creditError);
          throw creditError;
        }

        console.log(`✅ Added $${creditAmount} credits (${currentBalance} → ${newBalance})`);
      }
      break;
    }

    case 'customer.subscription.deleted': {
      const subscription = event.data.object as Stripe.Subscription;

      // Downgrade to free tier with $0 balance
      // Free credits ($2.50) are one-time signup bonus, not restored after cancellation
      await supabase
        .from('profiles')
        .update({
          subscription_tier: 'free',
          credit_balance: 0.00 // No free credit refill when canceling subscription
        })
        .eq('stripe_customer_id', subscription.customer as string);

      console.log(`✅ Downgraded to free tier with $0.00 balance`);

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

        // 💰 Only reset balance on ACTUAL monthly renewals (not other invoice events)
        // billing_reason can be: subscription_create, subscription_cycle, subscription_update, etc.
        const isRenewal = invoice.billing_reason === 'subscription_cycle';

        if (isRenewal) {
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
        } else {
          console.log(`ℹ️  Invoice paid but not a renewal (billing_reason: ${invoice.billing_reason}), keeping existing balance`);
        }
      }
      break;
    }
  }
}
