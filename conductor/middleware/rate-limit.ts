import rateLimit, { ipKeyGenerator } from "express-rate-limit";

/**
 * General API rate limiter
 * 100 requests per 15 minutes per IP
 */
export const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: {
    error: "Too many requests from this IP, please try again later.",
    retryAfter: "15 minutes",
  },
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => req.method === "OPTIONS",
});

/**
 * Authentication endpoints rate limiter
 * 10 requests per 15 minutes per IP
 */
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: {
    error: "Too many authentication attempts, please try again later.",
    retryAfter: "15 minutes",
  },
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => req.method === "OPTIONS",
});

/**
 * Generation endpoints rate limiter
 * 100 generations per hour per authenticated user
 */
export const generateLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => req.method === "OPTIONS",

  // SAFE v8 keyGenerator
  keyGenerator: (req) => {
    if (req.user?.id) {
      return `user-${req.user.id}`;
    }
    return ipKeyGenerator(req.ip ?? "");
  },

  handler: (req, res) => {
    res.status(429).json({
      error: "Generation limit exceeded",
      message:
        "You can make 100 generations per hour. Please try again later.",
      retryAfter: "1 hour",
      limit: 100,
      window: "1 hour",
    });
  },
});

/**
 * Strict limiter for sensitive operations
 * 5 requests per hour per IP
 */
export const strictLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 5,
  message: {
    error:
      "Too many requests for this sensitive operation, please try again later.",
    retryAfter: "1 hour",
  },
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => req.method === "OPTIONS",
});