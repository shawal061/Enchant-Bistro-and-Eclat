const express = require('express');
const router = express.Router()

const User = require('../models/User');

const { body, validationResult } = require('express-validator');

const bcrypt = require("bcryptjs")

const jwt = require('jsonwebtoken');
const { jwtSecret, jwtExpiresIn } = require('../config');

router.post("/createuser", [
    // express-validator
    body('name').trim().isLength({ min: 5 }),
    body('location').trim().notEmpty(),
    body('email').isEmail(),
    body('password', 'Minimum password length is 5.').isLength({ min: 5 })
],
    async (req, res) => {

        // express-validator
        // It will return an error if any; otherwise, it will proceed to the next statements.
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() })
        }

        try {
            // One account per email
            const existing = await User.findOne({ email: req.body.email });
            if (existing) {
                return res.status(400).json({
                    success: false,
                    message: "User with this email already exists",
                });
            }

            // Hash the password before storing it
            const salt = await bcrypt.genSalt(10);
            const secPassword = await bcrypt.hash(req.body.password, salt);

            await User.create({
                name: req.body.name,
                password: secPassword,
                email: req.body.email,
                location: req.body.location
            });
            return res.json({ success: true });
        } catch (error) {
            if (error.code === 11000) { // unique index: two signups at once
                return res.status(400).json({ success: false, message: "User with this email already exists" });
            }
            console.error(error);
            return res.status(500).json({ success: false, message: "Server Error" });
        }
    })

router.post("/loginuser", [
    body('email').isEmail(),
    body('password', 'Minimum password length is 5.').isLength({ min: 5 })
], async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
    }

    let email = req.body.email;
    try {
        let userData = await User.findOne({ email });
        if (!userData) {
            return res.status(400).json({ errors: "Try logging in with correct credentials!" });
        }

        const pwdCompare = await bcrypt.compare(req.body.password, userData.password);
        if (!pwdCompare) {
            return res.status(400).json({ errors: "Try logging in with correct credentials!" });
        }

        const data = {
            user: {
                id: userData.id,
                // Passing the username as well in the jwt payload field
                name: userData.name
            }
        };

        const authToken = jwt.sign(data, jwtSecret, { expiresIn: jwtExpiresIn });
        return res.json({ success: true, authToken: authToken });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Server Error" });
    }
});

module.exports = router;