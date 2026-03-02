/**
 * Refund the $0.80 that was charged without audit trail
 */

import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(
    process.env.SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_KEY!
);

async function refund() {
    const userId = '94ae612d-e79b-410e-9004-083467618bd9';  // fsdfsdl@gmail.com

    console.log('\n💰 REFUNDING LOST CHARGE\n');

    // Get current balance
    const { data: profile } = await supabase
        .from('profiles')
        .select('email, credit_balance')
        .eq('id', userId)
        .single();

    console.log('Current balance:', profile);

    // Refund $0.80 (restore to $2.50)
    const { data: updated, error } = await supabase
        .from('profiles')
        .update({ credit_balance: 2.50 })
        .eq('id', userId)
        .select()
        .single();

    if (error) {
        console.error('❌ Refund failed:', error);
    } else {
        console.log('✅ Refund successful!');
        console.log('New balance:', updated);
    }
}

refund()
    .then(() => process.exit(0))
    .catch((err) => {
        console.error('Script failed:', err);
        process.exit(1);
    });
