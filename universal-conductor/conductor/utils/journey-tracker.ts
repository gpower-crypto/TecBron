/**
 * Journey Tracker
 *
 * Builds a structured timeline of agent execution for storage in generations.journey column.
 * Captures turn-by-turn progression with tokens, cost, tool calls, and errors.
 */

export interface JourneyTurn {
    n: number;                  // Turn number
    tokens: {
        input: number;
        output: number;
        total: number;
        cached?: number;        // Cache hits
    };
    cost: number;               // Cost for this turn
    costSaved?: number;         // Savings from cache
    tool?: string;              // Tool name (if tool call)
    args?: any;                 // Tool arguments (compact)
    result?: 'success' | 'error';
    error?: string;             // Error message if failed
    duration?: number;          // Turn duration in ms
}

export interface JourneySummary {
    totalTurns: number;
    totalTokens: number;
    totalCost: number;
    cached: {
        hits: number;
        tokensSaved: number;
        costSaved: number;
    };
    files: string[];            // Files created/modified
    errors: number;
    duration: number;           // Total generation duration
}

export interface Journey {
    turns: JourneyTurn[];
    summary: JourneySummary;
}

export class JourneyTracker {
    private turns: JourneyTurn[] = [];
    private filesModified: Set<string> = new Set();
    private errorCount: number = 0;
    private startTime: number;
    private totalCost: number = 0;
    private totalCostSaved: number = 0;
    private cacheHitCount: number = 0;
    private totalCachedTokens: number = 0;

    constructor() {
        this.startTime = Date.now();
    }

    /**
     * Track a single turn (LLM call + optional tool use)
     */
    trackTurn(data: {
        turnNumber: number;
        inputTokens: number;
        outputTokens: number;
        cachedTokens?: number;
        cost: number;
        costSaved?: number;
        toolName?: string;
        toolArgs?: any;
        toolResult?: 'success' | 'error';
        errorMessage?: string;
        duration?: number;
    }): void {
        const turn: JourneyTurn = {
            n: data.turnNumber,
            tokens: {
                input: data.inputTokens,
                output: data.outputTokens,
                total: data.inputTokens + data.outputTokens
            },
            cost: data.cost,
            duration: data.duration
        };

        // Cache data
        if (data.cachedTokens && data.cachedTokens > 0) {
            turn.tokens.cached = data.cachedTokens;
            turn.costSaved = data.costSaved;
            this.cacheHitCount++;
            this.totalCachedTokens += data.cachedTokens;
            this.totalCostSaved += data.costSaved || 0;
        }

        // Tool call data
        if (data.toolName) {
            turn.tool = data.toolName;

            // Compact args (only keep essential fields)
            if (data.toolArgs) {
                turn.args = this.compactArgs(data.toolName, data.toolArgs);
            }

            turn.result = data.toolResult || 'success';

            if (data.errorMessage) {
                turn.error = data.errorMessage;
                this.errorCount++;
            }

            // Track file modifications
            if (data.toolArgs?.filePath) {
                this.filesModified.add(data.toolArgs.filePath);
            } else if (data.toolArgs?.path) {
                this.filesModified.add(data.toolArgs.path);
            }
        }

        this.turns.push(turn);
        this.totalCost += data.cost;
    }

    /**
     * Compact tool arguments to only essential fields
     */
    private compactArgs(toolName: string, args: any): any {
        switch (toolName) {
            case 'write_file':
            case 'create_file':
                return { path: args.filePath || args.path };

            case 'edit_file':
                return { path: args.filePath || args.path };

            case 'read_file':
                return { path: args.filePath || args.path };

            case 'list_files':
                return { dir: args.dirPath || args.path || 'src' };

            case 'install_shadcn':
                return { components: args.components };

            default:
                // For unknown tools, try to extract common fields
                return {
                    path: args.filePath || args.path,
                    dir: args.dirPath,
                    name: args.name
                };
        }
    }

    /**
     * Get the complete journey object for database storage
     */
    getJourney(): Journey {
        const totalTokens = this.turns.reduce((sum, turn) => sum + turn.tokens.total, 0);
        const duration = Date.now() - this.startTime;

        return {
            turns: this.turns,
            summary: {
                totalTurns: this.turns.length,
                totalTokens,
                totalCost: this.totalCost,
                cached: {
                    hits: this.cacheHitCount,
                    tokensSaved: this.totalCachedTokens,
                    costSaved: this.totalCostSaved
                },
                files: Array.from(this.filesModified),
                errors: this.errorCount,
                duration
            }
        };
    }

    /**
     * Get current turn count
     */
    getTurnCount(): number {
        return this.turns.length;
    }

    /**
     * Get total cost so far
     */
    getTotalCost(): number {
        return this.totalCost;
    }

    /**
     * Get cache statistics
     */
    getCacheStats(): { hits: number; tokensSaved: number; costSaved: number } {
        return {
            hits: this.cacheHitCount,
            tokensSaved: this.totalCachedTokens,
            costSaved: this.totalCostSaved
        };
    }
}
