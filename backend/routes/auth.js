const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { body, validationResult } = require("express-validator");

const User = require("../models/User");
const config = require("../config");
const { COOKIE_NAME } = require("../middleware/auth");

const router = express.Router();

// Case-insensitive match, so accounts created before emails were lowercased
// still match.
const EMAIL_COLLATION = { locale: "en", strength: 2 };
const SESSION_MS = 7 * 24 * 60 * 60 * 1000;

function sendValidationErrors(req, res) {
  const errors = validationResult(req);
  if (errors.isEmpty()) return false;
  res.status(400).json({ success: false, message: errors.array()[0].msg, errors: errors.array() });
  return true;
}

function publicUser(user) {
  return {
    id: String(user._id || user.id),
    name: user.name,
    email: user.email,
    isAdmin: Boolean(user.isAdmin),
  };
}

function setSessionCookie(res, user) {
  const token = jwt.sign({ user: publicUser(user) }, config.jwtSecret, {
    expiresIn: config.jwtExpiresIn,
  });
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true, // not readable from JavaScript
    sameSite: "lax",
    secure: config.cookieSecure,
    maxAge: SESSION_MS,
  });
}

router.post(
  "/createuser",
  [
    body("name")
      .trim()
      .isLength({ min: 3, max: 60 })
      .withMessage("Name must be 3 to 60 characters."),
    body("location").trim().notEmpty().withMessage("Location is required."),
    body("email").trim().isEmail().withMessage("Enter a valid email address.").toLowerCase(),
    body("password")
      .isLength({ min: 8, max: 128 })
      .withMessage("Password must be at least 8 characters.")
      .matches(/[A-Za-z]/)
      .withMessage("Password must contain a letter.")
      .matches(/\d/)
      .withMessage("Password must contain a number."),
  ],
  async (req, res) => {
    if (sendValidationErrors(req, res)) return;
    try {
      const existing = await User.findOne({ email: req.body.email }).collation(EMAIL_COLLATION);
      if (existing) {
        return res
          .status(400)
          .json({ success: false, message: "User with this email already exists" });
      }
      const password = await bcrypt.hash(req.body.password, 10);
      const user = await User.create({
        name: req.body.name,
        email: req.body.email,
        password,
        location: req.body.location,
      });
      setSessionCookie(res, user); // signed in straight away
      return res.json({ success: true, user: publicUser(user) });
    } catch (error) {
      if (error.code === 11000) {
        return res
          .status(400)
          .json({ success: false, message: "User with this email already exists" });
      }
      console.error(error);
      return res.status(500).json({ success: false, message: "Server Error" });
    }
  },
);

router.post(
  "/loginuser",
  [
    body("email").trim().isEmail().withMessage("Enter a valid email address.").toLowerCase(),
    body("password").notEmpty().withMessage("Enter your password."),
  ],
  async (req, res) => {
    if (sendValidationErrors(req, res)) return;
    try {
      const user = await User.findOne({ email: req.body.email }).collation(EMAIL_COLLATION);
      // Same message either way, so the response doesn't reveal which emails exist
      const ok = user && (await bcrypt.compare(req.body.password, user.password));
      if (!ok) {
        return res.status(400).json({ success: false, message: "Incorrect email or password." });
      }
      setSessionCookie(res, user);
      return res.json({ success: true, user: publicUser(user) });
    } catch (error) {
      console.error(error);
      return res.status(500).json({ success: false, message: "Server Error" });
    }
  },
);

// Who is logged in (the front end can't read the httpOnly cookie itself)
// Answers { user: null } (not an error) when nobody is logged in, since every
// page load asks.
router.get("/me", async (req, res, next) => {
  let userId;
  try {
    userId = jwt.verify(req.cookies[COOKIE_NAME] || "", config.jwtSecret).user.id;
  } catch {
    return res.json({ success: true, user: null });
  }
  try {
    const user = await User.findById(userId).lean();
    res.json({ success: true, user: user ? publicUser(user) : null });
  } catch (error) {
    next(error);
  }
});

router.post("/logout", (req, res) => {
  res.clearCookie(COOKIE_NAME, { httpOnly: true, sameSite: "lax", secure: config.cookieSecure });
  res.json({ success: true });
});

module.exports = router;
