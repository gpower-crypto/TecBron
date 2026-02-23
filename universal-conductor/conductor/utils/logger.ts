/**
 * Logger Utility
 * Provides structured logging for the Universal Conductor,
 * allowing visualization of the agent's thought process.
 */

import * as fs from "fs";
import * as path from "path";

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

    constructor(projectName: string = "conductor", sessionId?: string) {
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
    }

    log(level: LogLevel, message: string, data?: any) {
        const timestamp = new Date().toISOString();
        const logEntry = `[${timestamp}] [${level}] ${message}`;

        console.log(this.formatConsole(level, logEntry));

        fs.appendFileSync(this.logFile, logEntry + "\n");
        if (data) {
            fs.appendFileSync(this.logFile, JSON.stringify(data, null, 2) + "\n");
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
     * Log agent journey data (LLM calls, tool uses, decisions)
     * This is structured JSON for later analysis
     */
    journey(data: any) {
        const timestamp = new Date().toISOString();
        const logEntry = `[${timestamp}] [JOURNEY] ${JSON.stringify(data, null, 2)}`;

        console.log(`\x1b[35m🧠 Agent Journey:\x1b[0m`);
        console.log(JSON.stringify(data, null, 2));

        fs.appendFileSync(this.logFile, logEntry + "\n");
    }

    /**
     * Get the log file path (useful for returning to frontend/DB)
     */
    getLogPath(): string {
        return this.logFile;
    }
}

export const logger = new Logger();
