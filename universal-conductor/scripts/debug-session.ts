/**
 * Debug Session Analysis
 *
 * Queries database for session logs, journey data, and generation details
 * to analyze agent behavior and identify inefficiencies.
 */

import { createClient } from '@supabase/supabase-js';

// Create Supabase client directly to avoid ESM import issues with env vars
const supabaseUrl = 'https://clmvsgraqarfyjfgzybe.supabase.co';
const supabaseServiceKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNsbXZzZ3JhcWFyZnlqZmd6eWJlIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3MTE5MTc5OCwiZXhwIjoyMDg2NzY3Nzk4fQ.sAoR9GJwEKKRuxsAOY2VNPGkhP_1ga22SQqg-BXUlBs';

const supabase = createClient(supabaseUrl, supabaseServiceKey, {
    auth: {
        autoRefreshToken: false,
        persistSession: false
    }
});

const SESSION_ID = '2ebd78dd-13c7-480f-9e72-b660c18b746e';

async function analyzeSession() {
    console.log(`\n🔍 Analyzing session: ${SESSION_ID}\n`);

    try {
        // 1. Get generation record
        console.log('1️⃣ Fetching generation record...');
        const { data: generations, error: genError } = await supabase
            .from('generations')
            .select('*')
            .eq('project_id', SESSION_ID)
            .order('created_at', { ascending: false })
            .limit(5);

        if (genError) {
            console.error('❌ Error fetching generations:', genError);
        } else if (generations && generations.length > 0) {
            console.log(`✅ Found ${generations.length} generation(s):\n`);
            generations.forEach((gen: any, idx: number) => {
                console.log(`   Generation ${idx + 1}:`);
                console.log(`   - ID: ${gen.id}`);
                console.log(`   - Pipeline: ${gen.pipeline}`);
                console.log(`   - Status: ${gen.status}`);
                console.log(`   - Duration: ${gen.duration_ms ? (gen.duration_ms / 1000).toFixed(1) + 's' : 'N/A'}`);
                console.log(`   - Prompt: ${gen.prompt?.substring(0, 100)}...`);
                console.log(`   - Files Created: ${gen.files_created ? JSON.stringify(gen.files_created) : 'N/A'}`);
                console.log(`   - Journey: ${gen.journey ? 'YES (' + Object.keys(gen.journey).length + ' keys)' : 'NO'}`);
                console.log(`   - Created: ${new Date(gen.created_at).toLocaleString()}`);
                console.log('');

                // Show journey data if exists
                if (gen.journey) {
                    console.log('   📊 Journey Data:');
                    console.log(JSON.stringify(gen.journey, null, 2));
                    console.log('');
                }
            });
        } else {
            console.log('⚠️  No generations found for this session');
        }

        // 2. Get session logs
        console.log('\n2️⃣ Fetching session logs...');
        const { data: logs, error: logsError } = await supabase
            .from('generation_logs')
            .select('*')
            .eq('session_id', SESSION_ID)
            .order('created_at', { ascending: true });

        if (logsError) {
            console.error('❌ Error fetching logs:', logsError);
        } else if (logs && logs.length > 0) {
            console.log(`✅ Found ${logs.length} log entries:\n`);
            console.log('─'.repeat(120));

            let actionCount = 0;
            let toolCalls: string[] = [];
            let errors: any[] = [];

            logs.forEach((log: any) => {
                const timestamp = new Date(log.created_at).toLocaleString();
                const color = getLogColor(log.level);

                console.log(`${color}[${timestamp}] [${log.level}]\x1b[0m ${log.message}`);

                if (log.data) {
                    console.log(`   Data: ${JSON.stringify(log.data, null, 2)}`);
                }

                // Track metrics
                if (log.level === 'ACTION') actionCount++;
                if (log.message.includes('Tool:') || log.message.includes('🔧')) {
                    toolCalls.push(log.message);
                }
                if (log.level === 'ERROR') {
                    errors.push({ time: timestamp, message: log.message, data: log.data });
                }

                console.log('─'.repeat(120));
            });

            // Summary
            console.log('\n📊 Log Summary:');
            console.log(`   Total Logs: ${logs.length}`);
            console.log(`   Actions: ${actionCount}`);
            console.log(`   Tool Calls: ${toolCalls.length}`);
            console.log(`   Errors: ${errors.length}`);

            if (toolCalls.length > 0) {
                console.log('\n   🔧 Tool Calls Made:');
                toolCalls.forEach((call, i) => console.log(`      ${i + 1}. ${call}`));
            }

            if (errors.length > 0) {
                console.log('\n   ❌ Errors Encountered:');
                errors.forEach((err, i) => {
                    console.log(`      ${i + 1}. [${err.time}] ${err.message}`);
                    if (err.data) console.log(`         ${JSON.stringify(err.data)}`);
                });
            }
        } else {
            console.log('⚠️  No logs found for this session');
        }

        // 3. Get project details
        console.log('\n3️⃣ Fetching project details...');
        const { data: project, error: projError } = await supabase
            .from('projects')
            .select('*')
            .eq('id', SESSION_ID)
            .single();

        if (projError) {
            console.error('❌ Error fetching project:', projError);
        } else if (project) {
            console.log('✅ Project Info:');
            console.log(`   Name: ${project.name}`);
            console.log(`   Status: ${project.status}`);
            console.log(`   Figma File: ${project.figma_file_key || 'N/A'}`);
            console.log(`   Output Dir: ${project.output_dir || 'N/A'}`);
            console.log(`   Created: ${new Date(project.created_at).toLocaleString()}`);
        }

    } catch (err: any) {
        console.error('\n❌ Fatal error:', err.message);
        console.error(err);
    }

    console.log('\n✅ Analysis complete\n');
}

function getLogColor(level: string): string {
    switch (level) {
        case 'THOUGHT': return '\x1b[35m'; // Magenta
        case 'ACTION': return '\x1b[36m';  // Cyan
        case 'SUCCESS': return '\x1b[32m'; // Green
        case 'ERROR': return '\x1b[31m';   // Red
        default: return '\x1b[0m';         // Default
    }
}

analyzeSession()
    .then(() => process.exit(0))
    .catch((err) => {
        console.error('Fatal error:', err);
        process.exit(1);
    });
