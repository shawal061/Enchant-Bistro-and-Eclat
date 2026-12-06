const jwt = require('jsonwebtoken');
const { jwtSecret } = require('../config');

const COOKIE_NAME = 'token';

// Verifies the httpOnly session cookie and puts the logged-in user on req.user.
function requireAuth(req, res, next) {
    const token = req.cookies && req.cookies[COOKIE_NAME];
    if (!token) {
        return res.status(401).json({ success: false, message: 'Please log in.' });
    }
    try {
        req.user = jwt.verify(token, jwtSecret).user;
        return next();
    } catch (error) {
        return res.status(401).json({ success: false, message: 'Your session has expired. Please log in again.' });
    }
}

module.exports = { requireAuth, COOKIE_NAME };
