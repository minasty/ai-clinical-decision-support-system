const { rateLimit } = require("express-rate-limit");

// General limit for API traffic: 100 requests per IP every 15 minutes.
const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 100,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
        message: "Too many requests. Please try again later."
    }
});

// Extra protection for credential endpoints: 10 requests per IP every 15 minutes.
const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
        message: "Too many authentication attempts. Please try again later."
    }
});

module.exports = { apiLimiter, authLimiter };
