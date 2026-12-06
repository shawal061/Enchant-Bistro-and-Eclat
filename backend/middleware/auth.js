const jwt = require('jsonwebtoken');
const { jwtSecret } = require('../config');

// Verifies the `authToken` header and puts the logged-in user on req.user.
module.exports = function requireAuth(req, res, next) {
    const token = req.header('authToken');
    if (!token) {
        return res.status(401).json({ success: false, message: 'Unauthorized access' });
    }
    try {
        const decoded = jwt.verify(token, jwtSecret);
        req.user = decoded.user;
        return next();
    } catch (error) {
        return res.status(401).json({ success: false, message: 'Invalid or expired session. Please log in again.' });
    }
};
