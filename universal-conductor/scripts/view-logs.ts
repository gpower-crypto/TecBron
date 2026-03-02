/**
 * View Generation Logs
 *
 * Query and display logs from the database for debugging.
 *
 * Usage:
 *   npm run view-logs <sessionId>
 *   npm run view-logs <sessionId> --level ERROR
 *   npm run view-logs <projectId> --project
 */

import dotenv from 'dotenv';
dotenv.config();

import { supabase } from '../conductor/auth/supabase.js';

async function viewLogs() {
    const args = process.argv.slice(2);

    if (args.length === 0) {
        console.log('Usage:');
        console.log('  npm run view-logs <sessionId>');
        console.log('  npm run view-logs <sessionId> --level ERROR');
        console.log('  npm run view-logs <projectId> --project');
        console.log('\nAvailable log levels: INFO, THOUGHT, ACTION, ERROR, SUCCESS');
        process.exit(1);
    }

    const identifier = args[0];
    const isProject = args.includes('--project');
    const levelIndex = args.indexOf('--level');
    const level = levelIndex !== -1 ? args[levelIndex + 1] : undefined;

    console.log(`\n🔍 Fetching logs for ${isProject ? 'project' : 'session'}: ${identifier}\n`);

    try {
        let query = supabase
            .from('generation_logs')
            .select('*')
            .order('created_at', { ascending: true });

        if (isProject) {
            query = query.eq('project_id', identifier);
        } else {
            query = query.eq('session_id', identifier);
        }

        if (level) {
            query = query.eq('level', level.toUpperCase());
        }

        const { data: logs, error } = await query;

        if (error) {
            console.error('❌ Error fetching logs:', error);
            process.exit(1);
        }

        if (!logs || logs.length === 0) {
            console.log('No logs found for this session/project.');
            process.exit(0);
        }

        console.log(`📊 Found ${logs.length} log entries:\n`);
        console.log('─'.repeat(100));

        logs.forEach((log: any) => {
            const timestamp = new Date(log.created_at).toLocaleString();
            const levelColor = getLevelColor(log.level);

            console.log(`${levelColor}[${timestamp}] [${log.level}]\x1b[0m ${log.message}`);

            if (log.data) {
                console.log(`   Data: ${JSON.stringify(log.data, null, 2)}`);
            }
            console.log('─'.repeat(100));
        });

        console.log(`\n✅ Total: ${logs.length} logs\n`);

    } catch (err: any) {
        console.error('❌ Error:', err.message);
        process.exit(1);
    }
}

function getLevelColor(level: string): string {
    switch (level) {
        case 'THOUGHT':
            return '\x1b[35m'; // Magenta
        case 'ACTION':
            return '\x1b[36m'; // Cyan
        case 'SUCCESS':
            return '\x1b[32m'; // Green
        case 'ERROR':
            return '\x1b[31m'; // Red
        default:
            return '\x1b[0m'; // Default
    }
}

viewLogs()
    .then(() => process.exit(0))
    .catch((err) => {
        console.error('Fatal error:', err);
        process.exit(1);
    });
