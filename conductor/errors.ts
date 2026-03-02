/**
 * Execution Gate Errors
 * 
 * Typed errors for each gate in the build pipeline.
 * Each error should halt execution and provide clear feedback.
 */

export class BootstrapError extends Error {
    constructor(message: string) {
        super(`[BOOTSTRAP GATE FAILED] ${message}`);
        this.name = 'BootstrapError';
    }
}

export class FigmaAccessError extends Error {
    constructor(message: string) {
        super(`[FIGMA ACCESS GATE FAILED] ${message}`);
        this.name = 'FigmaAccessError';
    }
}

export class DeductionError extends Error {
    constructor(message: string) {
        super(`[DEDUCTION GATE FAILED] ${message}`);
        this.name = 'DeductionError';
    }
}

export class RoutingError extends Error {
    constructor(message: string) {
        super(`[ROUTING GATE FAILED] ${message}`);
        this.name = 'RoutingError';
    }
}

export class VerificationError extends Error {
    constructor(message: string) {
        super(`[VERIFICATION GATE FAILED] ${message}`);
        this.name = 'VerificationError';
    }
}
