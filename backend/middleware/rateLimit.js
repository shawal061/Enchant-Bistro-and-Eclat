const rateLimit = require('express-rate-limit');

const common = { standardHeaders: 'draft-7', legacyHeaders: false, windowMs: 15 * 60 * 1000 };

// Built per app so each app (and each test) gets its own counters.
function createLimiters({ authLimit = 10, apiLimit = 300 } = {}) {
    return {
        // Login and signup: slows down password guessing.
        authLimiter: rateLimit({
            ...common,
            limit: authLimit,
            message: { success: false, message: 'Too many attempts. Please try again in 15 minutes.' },
        }),
        // Everything else under /api.
        apiLimiter: rateLimit({
            ...common,
            limit: apiLimit,
            message: { success: false, message: 'Too many requests. Please slow down.' },
        }),
    };
}

module.exports = { createLimiters };
