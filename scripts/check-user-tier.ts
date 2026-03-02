import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_KEY!
);

async function checkUserTier() {
  try {
    // Get your email - replace with your actual email
    const email = process.argv[2];

    if (!email) {
      console.log('Usage: npm run check-tier <your-email>');
      process.exit(1);
    }

    const { data: profile, error } = await supabase
      .from('profiles')
      .select('id, email, subscription_tier, credit_balance, stripe_customer_id')
      .eq('email', email)
      .single();

    if (error) {
      console.error('❌ Error:', error);
      return;
    }

    console.log('\n📊 User Profile:');
    console.log('─'.repeat(50));
    console.log('Email:', profile.email);
    console.log('User ID:', profile.id);
    console.log('Subscription Tier:', profile.subscription_tier);
    console.log('Credit Balance:', `$${profile.credit_balance}`);
    console.log('Stripe Customer ID:', profile.stripe_customer_id || 'None');
    console.log('─'.repeat(50));

    if (profile.subscription_tier === 'free') {
      console.log('\n⚠️  Tier is still "free" - webhook may not have fired!');
      console.log('If you just subscribed, wait a few minutes and check again.');
    } else if (profile.subscription_tier === 'builder') {
      console.log('\n✅ Tier is correctly set to "builder"');
      console.log('The issue is likely with frontend caching. Try hard refresh (Ctrl+Shift+R)');
    }

  } catch (err) {
    console.error('Error:', err);
  }
}

checkUserTier();
