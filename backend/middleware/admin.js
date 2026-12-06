const User = require('../models/User');

// Use after requireAuth. Checks the database (not the token) so removing
// admin rights takes effect immediately.
module.exports = async function requireAdmin(req, res, next) {
    try {
        const user = await User.findById(req.user.id).select('isAdmin').lean();
        if (!user || !user.isAdmin) {
            return res.status(403).json({ success: false, message: 'Admins only.' });
        }
        return next();
    } catch (error) {
        return next(error);
    }
};
