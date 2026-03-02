/**
 * Logger Utility
 * Provides structured logging for the Universal Conductor.
 *
 * - Server logs: Console only (no files)
 * - Session logs: Console + file (deleted after generation via cleanup())
 * - Railway/Vercel capture stdout/stderr automatically in production
 * - Journey data saved to generations.journey column via JourneyTracker
 */

import * as fs from "fs";
import * as path from "path";
import { TokenTracker, TokenUsage } from "./token-tracker.js";
import { LogPersistenceService, LogEntry } from "./log-persistence.js";

export enum LogLevel {
    INFO = "INFO",
    THOUGHT = "THOUGHT",
    ACTION = "ACTION",
    ERROR = "ERROR",
    SUCCESS = "SUCCESS"
}

export class Logger {
    private logFile?: string;
    private tokenTracker: TokenTracker;
    private sessionId?: string;
    private projectId?: string;
    private logBuffer: LogEntry[] = [];
    private persistenceService: LogPersistenceService;

    constructor(projectName?: string, sessionId?: string, projectId?: string) {
        this.sessionId = sessionId;
        this.projectId = projectId;
        this.persistenceService = new LogPersistenceService();

        // Only create log files for session-specific loggers (generation)
        // Server startup logger (no sessionId) = console only, no files
        if (sessionId) {
            const logsDir = path.resolve(process.cwd(), "logs");
            if (!fs.existsSync(logsDir)) {
                fs.mkdirSync(logsDir);
            }
            this.logFile = path.join(logsDir, `session-${sessionId}.log`);
        }

        this.tokenTracker = new TokenTracker();
    }

    log(level: LogLevel, message: string, data?: any) {
        const timestamp = new Date().toISOString();
        const logEntry = `[${timestamp}] [${level}] ${message}`;

        // Console output - production-aware
        // In production: Only log ERRORS and SUCCESS (critical info)
        // In development: Log everything (helpful for debugging)
        const isProduction = process.env.NODE_ENV === 'production';
        const shouldLogToConsole = !isProduction || level === LogLevel.ERROR || level === LogLevel.SUCCESS;

        if (shouldLogToConsole) {
            console.log(this.formatConsole(level, logEntry));
        }

        // File logging (only for session-specific loggers in development)
        if (this.logFile && !isProduction) {
            fs.appendFileSync(this.logFile, logEntry + "\n");
            if (data) {
                fs.appendFileSync(this.logFile, JSON.stringify(data, null, 2) + "\n");
            }
        }

        // Buffer for database persistence (only if we have projectId and sessionId)
        if (this.projectId && this.sessionId) {
            this.logBuffer.push({
                projectId: this.projectId,
                sessionId: this.sessionId,
                level,
                message,
                data
            });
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
     * This is for debug logging only - structured journey is now in JourneyTracker
     *
     * In production: Skipped (saved to DB via JourneyTracker instead)
     * In development: Logged to console + file for debugging
     */
    journey(data: any) {
        // Skip console logging in production - journey is saved to database
        if (process.env.NODE_ENV === 'production') {
            return;
        }

        const timestamp = new Date().toISOString();
        const logEntry = `[${timestamp}] [JOURNEY] ${JSON.stringify(data, null, 2)}`;

        console.log(`\x1b[35m🧠 Agent Journey:\x1b[0m`);
        console.log(JSON.stringify(data, null, 2));

        // File logging (only in development)
        if (this.logFile) {
            fs.appendFileSync(this.logFile, logEntry + "\n");
        }
    }

    /**
     * Get the log file path (useful for returning to frontend/DB)
     * Returns undefined for server logger (no file created)
     */
    getLogPath(): string | undefined {
        return this.logFile;
    }

    // Database flush methods removed - using JourneyTracker instead

    /**
     * Log token usage from an LLM call
     *
     * In production: Only track (no console output) - summary logged at end
     * In development: Log every call for debugging
     */
    tokens(usage: TokenUsage) {
        this.tokenTracker.track(usage);

        // Skip individual token logs in production - only log summary at end
        if (process.env.NODE_ENV === 'production') {
            return;
        }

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
     * Clean up resources (call after generation completes)
     * Saves buffered logs to database, logs final summary, and deletes the session log file
     */
    async cleanup(): Promise<void> {
        // Log final token summary
        if (this.tokenTracker.getSessionTotals().calls > 0) {
            this.tokenSummary();
        }

        // Save buffered logs to database BEFORE deleting local file
        if (this.logBuffer.length > 0) {
            try {
                await this.persistenceService.saveLogs(this.logBuffer);
                // Only log in development (production skips verbose logging)
                if (process.env.NODE_ENV !== 'production') {
                    console.log(`💾 Saved ${this.logBuffer.length} logs to database`);
                }
            } catch (err) {
                console.error(`Failed to save logs to database:`, err);
            }
        }

        // Delete session log file (data is now in database)
        if (this.logFile && fs.existsSync(this.logFile)) {
            try {
                fs.unlinkSync(this.logFile);
                // Only log in development (production skips verbose logging)
                if (process.env.NODE_ENV !== 'production') {
                    console.log(`🗑️  Deleted session log: ${this.logFile}`);
                }
            } catch (err) {
                console.error(`Failed to delete log file ${this.logFile}:`, err);
            }
        }
    }
}

export const logger = new Logger();
