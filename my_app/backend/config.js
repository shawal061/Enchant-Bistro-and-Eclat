// Central place for configuration. Values come from environment variables
// (loaded from backend/.env in development). Never hard-code secrets here.
require('dotenv').config({ path: require('path').join(__dirname, '.env') });

function required(name) {
    const value = process.env[name];
    if (!value) {
        throw new Error(`Missing required environment variable: ${name}. See backend/.env.example.`);
    }
    return value;
}

module.exports = {
    mongoURI: required('MONGO_URI'),
    jwtSecret: required('JWT_SECRET'),
    jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
};
