import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_KEY!
);

async function checkTiers() {
  const { data: profiles, error } = await supabase
    .from('profiles')
    .select('email, subscription_tier, credit_balance, stripe_customer_id, updated_at')
    .order('updated_at', { ascending: false })
    .limit(5);

  if (error) {
    console.error('Error:', error);
    return;
  }

  console.log('\n📊 Recent Users (last 5):');
  console.log('='.repeat(80));

  profiles?.forEach((p, i) => {
    console.log(`\n${i + 1}. ${p.email}`);
    console.log(`   Tier: ${p.subscription_tier}`);
    console.log(`   Balance: $${p.credit_balance}`);
    console.log(`   Stripe ID: ${p.stripe_customer_id || 'None'}`);
    console.log(`   Last Updated: ${new Date(p.updated_at).toLocaleString()}`);
  });

  console.log('\n' + '='.repeat(80));
}

checkTiers();
