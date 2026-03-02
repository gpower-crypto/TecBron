/**
 * Rate Limiting Middleware
 *
 * Protects API endpoints from abuse, spam, and brute force attacks.
 */

import rateLimit from 'express-rate-limit';

/**
 * General API rate limiter
 * 100 requests per 15 minutes per IP
 */
export const generalLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // 100 requests per window
    message: {
        error: 'Too many requests from this IP, please try again later.',
        retryAfter: '15 minutes'
    },
    standardHeaders: true, // Return rate limit info in `RateLimit-*` headers
    legacyHeaders: false, // Disable `X-RateLimit-*` headers
    // Use IP address as key
    keyGenerator: (req) => {
        return req.ip || req.socket.remoteAddress || 'unknown';
    }
});

/**
 * Authentication endpoints rate limiter
 * 10 requests per 15 minutes per IP
 *
 * Applied to: /api/auth/login, /api/auth/signup, /api/auth/reset-password
 */
export const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 10, // 10 requests per window
    message: {
        error: 'Too many authentication attempts, please try again later.',
        retryAfter: '15 minutes'
    },
    standardHeaders: true,
    legacyHeaders: false,
    skipSuccessfulRequests: false, // Count all requests
    keyGenerator: (req) => {
        return req.ip || req.socket.remoteAddress || 'unknown';
    }
});

/**
 * Generation endpoints rate limiter
 * 100 generations per hour per authenticated user
 *
 * Applied to: /api/generate, /api/generate/stream
 */
export const generateLimiter = rateLimit({
    windowMs: 60 * 60 * 1000, // 1 hour
    max: 100, // 100 requests per window
    message: {
        error: 'Generation limit exceeded. You can make 100 generations per hour.',
        retryAfter: '1 hour'
    },
    standardHeaders: true,
    legacyHeaders: false,
    // Use authenticated user ID as key (falls back to IP for unauthenticated)
    keyGenerator: (req) => {
        return req.user?.id || req.ip || req.socket.remoteAddress || 'unknown';
    },
    // Custom handler to return structured error
    handler: (req, res) => {
        res.status(429).json({
            error: 'Generation limit exceeded',
            message: 'You can make 100 generations per hour. Please try again later.',
            retryAfter: '1 hour',
            limit: 100,
            window: '1 hour'
        });
    }
});

/**
 * Strict limiter for sensitive operations
 * 5 requests per hour per IP
 *
 * Applied to: Password reset, account deletion, etc.
 */
export const strictLimiter = rateLimit({
    windowMs: 60 * 60 * 1000, // 1 hour
    max: 5, // 5 requests per window
    message: {
        error: 'Too many requests for this sensitive operation, please try again later.',
        retryAfter: '1 hour'
    },
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: (req) => {
        return req.ip || req.socket.remoteAddress || 'unknown';
    }
});
