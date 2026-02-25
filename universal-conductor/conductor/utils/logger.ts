/**
 * Logger Utility
 * Provides structured logging for the Universal Conductor,
 * allowing visualization of the agent's thought process.
 *
 * Hybrid Approach:
 * - Filesystem: Fast, ephemeral logs for active sessions (logs/ directory)
 * - Database: Persistent logs for debugging and analysis (30-day retention)
 */

import * as fs from "fs";
import * as path from "path";
import { LogPersistenceService, LogEntry } from "./log-persistence.js";
import { TokenTracker, TokenUsage } from "./token-tracker.js";

export enum LogLevel {
    INFO = "INFO",
    THOUGHT = "THOUGHT",
    ACTION = "ACTION",
    ERROR = "ERROR",
    SUCCESS = "SUCCESS"
}

export class Logger {
    private logFile: string;
    private sessionId?: string;
    private projectId?: string;
    private generationId?: string;
    private persistenceService: LogPersistenceService;
    private logBuffer: LogEntry[] = [];
    private flushInterval?: NodeJS.Timeout;
    private readonly BATCH_SIZE = 50; // Flush after 50 logs
    private readonly FLUSH_INTERVAL_MS = 5000; // Or flush every 5 seconds
    private tokenTracker: TokenTracker;

    constructor(projectName: string = "conductor", sessionId?: string, projectId?: string, generationId?: string) {
        const logsDir = path.resolve(process.cwd(), "logs");
        if (!fs.existsSync(logsDir)) {
            fs.mkdirSync(logsDir);
        }

        // If sessionId provided, create session-specific log
        const filename = sessionId
            ? `session-${sessionId}.log`
            : `${projectName}-${new Date().toISOString().replace(/:/g, '-')}.log`;

        this.logFile = path.join(logsDir, filename);
        this.sessionId = sessionId;
        this.projectId = projectId;
        this.generationId = generationId;
        this.persistenceService = new LogPersistenceService();
        this.tokenTracker = new TokenTracker();

        // Set up periodic flush for database persistence
        if (projectId && sessionId) {
            this.flushInterval = setInterval(() => {
                this.flushToDatabaseSync();
            }, this.FLUSH_INTERVAL_MS);
        }
    }

    log(level: LogLevel, message: string, data?: any) {
        const timestamp = new Date().toISOString();
        const logEntry = `[${timestamp}] [${level}] ${message}`;

        // 1. Console output (real-time, color-coded)
        console.log(this.formatConsole(level, logEntry));

        // 2. Filesystem (fast, ephemeral)
        fs.appendFileSync(this.logFile, logEntry + "\n");
        if (data) {
            fs.appendFileSync(this.logFile, JSON.stringify(data, null, 2) + "\n");
        }

        // 3. Database buffer (persistent, queryable) - only if projectId provided
        if (this.projectId && this.sessionId) {
            this.logBuffer.push({
                projectId: this.projectId,
                sessionId: this.sessionId,
                generationId: this.generationId,
                level,
                message,
                data
            });

            // Flush if buffer is full
            if (this.logBuffer.length >= this.BATCH_SIZE) {
                this.flushToDatabaseSync();
            }
        }
    }

    private formatConsole(level: LogLevel, message: string): string {
        switch (level) {
            case LogLevel.THOUGHT:
                return `\x1b[35m${message}\x1b[0m`; // Magenta
            case LogLevel.ACTION:
                return `\x1b[36m${message}\x1b[0m`; // Cyan
            case LogLevel.SUCCESS:
                return `\x1b[32m${message}\x1b[0m`; // Green
            case LogLevel.ERROR:
                return `\x1b[31m${message}\x1b[0m`; // Red
            default:
                return message;
        }
    }

    thought(message: string) {
        this.log(LogLevel.THOUGHT, message);
    }

    action(message: string) {
        this.log(LogLevel.ACTION, message);
    }

    info(message: string) {
        this.log(LogLevel.INFO, message);
    }

    warn(message: string, err?: any) {
        this.log(LogLevel.ERROR, `⚠️ ${message}`, err);
    }

    error(message: string, err?: any) {
        // Serialize Error objects properly (their properties are non-enumerable)
        const data = err instanceof Error
            ? { message: err.message, stack: err.stack }
            : err;
        this.log(LogLevel.ERROR, message, data);
    }

    success(message: string) {
        this.log(LogLevel.SUCCESS, message);
    }

    /**
     * Log agent tool calls
     */
    tool(toolName: string, args?: any) {
        const argsStr = args ? `: ${JSON.stringify(args).substring(0, 100)}` : '';
        this.log(LogLevel.ACTION, `🔧 Tool: ${toolName}${argsStr}`);
    }

    /**
     * Log agent reasoning/thoughts
     */
    reasoning(message: string) {
        this.log(LogLevel.THOUGHT, `🧠 ${message}`);
    }

    /**
     * Log iteration/loop progress
     */
    iteration(step: number, total?: number) {
        const msg = total ? `Iteration ${step}/${total}` : `Iteration ${step}`;
        this.log(LogLevel.INFO, `🔄 ${msg}`);
    }

    /**
     * Log agent journey data (LLM calls, tool uses, decisions)
     * This is structured JSON for later analysis
     */
    journey(data: any) {
        const timestamp = new Date().toISOString();
        const logEntry = `[${timestamp}] [JOURNEY] ${JSON.stringify(data, null, 2)}`;

        console.log(`\x1b[35m🧠 Agent Journey:\x1b[0m`);
        console.log(JSON.stringify(data, null, 2));

        fs.appendFileSync(this.logFile, logEntry + "\n");

        if (this.projectId && this.sessionId) {
            this.logBuffer.push({
                projectId: this.projectId,
                sessionId: this.sessionId,
                generationId: this.generationId,
                level: LogLevel.THOUGHT,
                message: "JOURNEY",
                data
            });

            if (this.logBuffer.length >= this.BATCH_SIZE) {
                this.flushToDatabaseSync();
            }
        }
    }

    /**
     * Get the log file path (useful for returning to frontend/DB)
     */
    getLogPath(): string {
        return this.logFile;
    }

    /**
     * Flush buffered logs to database (synchronous wrapper for interval)
     */
    private flushToDatabaseSync() {
        if (this.logBuffer.length === 0) return;

        const logsToFlush = [...this.logBuffer];
        this.logBuffer = []; // Clear buffer immediately

        // Non-blocking database write
        this.persistenceService.saveLogs(logsToFlush).catch(err => {
            console.error('Failed to flush logs to database:', err);
        });
    }

    /**
     * Flush buffered logs to database (async - call before shutdown)
     */
    async flushToDatabase(): Promise<void> {
        if (this.logBuffer.length === 0) return;

        const logsToFlush = [...this.logBuffer];
        this.logBuffer = [];

        await this.persistenceService.saveLogs(logsToFlush);
    }

    /**
     * Log token usage from an LLM call
     */
    tokens(usage: TokenUsage) {
        this.tokenTracker.track(usage);

        const logMsg = `🪙 Tokens: ${usage.inputTokens.toLocaleString()} in / ${usage.outputTokens.toLocaleString()} out / ${usage.totalTokens.toLocaleString()} total${usage.operation ? ` (${usage.operation})` : ''}${usage.model ? ` [${usage.model}]` : ''}`;

        this.log(LogLevel.INFO, logMsg, {
            inputTokens: usage.inputTokens,
            outputTokens: usage.outputTokens,
            totalTokens: usage.totalTokens,
            model: usage.model,
            operation: usage.operation
        });
    }

    /**
     * Log session token summary
     */
    tokenSummary() {
        const summary = this.tokenTracker.formatSummary();
        const totals = this.tokenTracker.getSessionTotals();

        this.log(LogLevel.INFO, summary, {
            sessionTotals: totals,
            breakdown: this.tokenTracker.getBreakdownByOperation()
        });
    }

    /**
     * Get token tracker (for external access)
     */
    getTokenTracker(): TokenTracker {
        return this.tokenTracker;
    }

    /**
     * Clean up resources (call before process exit)
     */
    async cleanup(): Promise<void> {
        // Log final token summary
        if (this.tokenTracker.getSessionTotals().calls > 0) {
            this.tokenSummary();
        }

        // Clear interval
        if (this.flushInterval) {
            clearInterval(this.flushInterval);
        }

        // Final flush to database
        await this.flushToDatabase();
    }
}

export const logger = new Logger();
