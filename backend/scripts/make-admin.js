// Gives (or with --remove, takes away) admin rights for an existing account.
// Usage: npm run make-admin -- someone@example.com [--remove]
const mongoose = require('mongoose');
const connectToMongo = require('../db');
const User = require('../models/User');

const email = (process.argv[2] || '').trim().toLowerCase();
const isAdmin = !process.argv.includes('--remove');

if (!email || email.startsWith('--')) {
    console.error('Usage: npm run make-admin -- someone@example.com [--remove]');
    process.exit(1);
}

connectToMongo()
    .then(async () => {
        const user = await User.findOneAndUpdate(
            { email },
            { isAdmin },
            { new: true, collation: { locale: 'en', strength: 2 } },
        );
        if (!user) throw new Error(`No account with email ${email}. Sign up first.`);
        console.log(`${user.email} is ${isAdmin ? 'now an admin' : 'no longer an admin'}.`);
    })
    .then(() => mongoose.disconnect())
    .catch((error) => {
        console.error(error.message);
        process.exit(1);
    });
