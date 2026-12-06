const rateLimit = require('express-rate-limit');

const common = { standardHeaders: 'draft-7', legacyHeaders: false };

// Login and signup: slows down password guessing.
const authLimiter = rateLimit({
    ...common,
    windowMs: 15 * 60 * 1000,
    limit: 10,
    message: { success: false, message: 'Too many attempts. Please try again in 15 minutes.' },
});

// Everything else under /api.
const apiLimiter = rateLimit({
    ...common,
    windowMs: 15 * 60 * 1000,
    limit: 300,
    message: { success: false, message: 'Too many requests. Please slow down.' },
});

module.exports = { authLimiter, apiLimiter };
