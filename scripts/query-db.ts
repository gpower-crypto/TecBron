/**
 * Quick database query script using Supabase client
 * Usage: tsx scripts/query-db.ts
 */

import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(
    process.env.SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_KEY!
);

async function runQueries() {
    console.log('\n📊 DATABASE INVESTIGATION\n');

    // 1. Check all profiles (looking for the test user)
    console.log('1️⃣ All user profiles:');
    const { data: profiles, error: profileError } = await supabase
        .from('profiles')
        .select('id, email, subscription_tier, credit_balance, created_at, updated_at')
        .order('created_at', { ascending: false })
        .limit(5);

    if (profileError) {
        console.error('❌ Error fetching profiles:', profileError);
    } else {
        console.table(profiles);
    }

    // 2. Check all usage records (should be empty based on API response)
    console.log('\n2️⃣ All usage records:');
    const { data: usage, error: usageError } = await supabase
        .from('usage')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(10);

    if (usageError) {
        console.error('❌ Error fetching usage:', usageError);
    } else {
        console.log(`Found ${usage?.length || 0} usage records`);
        if (usage && usage.length > 0) {
            console.table(usage);
        }
    }

    // 3. Test inserting a usage record to see if RLS is blocking
    console.log('\n3️⃣ Testing usage insert (will rollback):');
    const testUserId = profiles?.[0]?.id;

    if (testUserId) {
        const { error: insertError } = await supabase
            .from('usage')
            .insert({
                user_id: testUserId,
                action: 'test',
                generation_type: 'quick',
                frames_processed: 1,
                api_cost_usd: 0.01,
                charged_amount_usd: 0.40,
                markup_multiplier: 1.7,
                cost_breakdown: { test: true }
            });

        if (insertError) {
            console.error('❌ INSERT FAILED:', insertError);
            console.log('\n🔍 This is why usage logging is broken!');
        } else {
            console.log('✅ Insert succeeded - deleting test record...');
            // Clean up test record
            await supabase
                .from('usage')
                .delete()
                .eq('action', 'test')
                .eq('user_id', testUserId);
        }
    }

    // 4. Check table constraints
    console.log('\n4️⃣ Checking usage table constraints:');
    const { data: constraints, error: constraintError } = await supabase
        .rpc('pg_get_constraintdef', { constraint_oid: 'usage_action_check' });

    if (constraintError) {
        console.log('⚠️  Could not fetch constraint details');
        console.log('Let me try a different approach...');

        // Try to see what values actually work
        console.log('\n5️⃣ Testing different action values:');
        const testValues = ['generation', 'quick', 'figma', 'build'];

        for (const testAction of testValues) {
            const { error } = await supabase
                .from('usage')
                .insert({
                    user_id: testUserId!,
                    action: testAction,
                    generation_type: 'quick',
                    frames_processed: 1,
                    api_cost_usd: 0.01,
                    charged_amount_usd: 0.40,
                    markup_multiplier: 1.7,
                    cost_breakdown: { test: true }
                });

            if (error) {
                console.log(`❌ "${testAction}" FAILED:`, error.message);
            } else {
                console.log(`✅ "${testAction}" WORKED! Deleting...`);
                await supabase.from('usage').delete().eq('action', testAction).eq('user_id', testUserId!);
            }
        }
    } else {
        console.table(constraints);
    }
}

runQueries()
    .then(() => {
        console.log('\n✅ Investigation complete');
        process.exit(0);
    })
    .catch((err) => {
        console.error('\n❌ Script failed:', err);
        process.exit(1);
    });
